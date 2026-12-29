#!/usr/bin/env node
// Writes .output/public/docs-index.json: every page of content/ as plain text, for search outside the site.
// Runs after `nuxt generate` (see the "generate" script in package.json).
//
// Shape: { version: 1, pages: [{ lang, path, title, description, headings, text }] }. `path` has no language and no
// leading slash; the front page is "". A change of the shape needs a new `version`.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join, relative, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { frontMatter, LANGS, routeOf, walk } from './content-pages.mjs'

const ROOT = fileURLToPath(new URL('..', import.meta.url))
const CONTENT = join(ROOT, 'content')
const OUTPUT = join(ROOT, '.output/public/docs-index.json')
const VERSION = 1
export const MAX_BYTES = 8 * 1024 * 1024

// The next thing in a line that is not plain text. Code spans come first in the list so that nothing is read inside one.
const INLINE = /(`+)[\s\S]*?(?<!`)\1(?!`)|<!--|\[\]\{#[^}]*\}|[ \t]*\{#[\w-]+\}|(?<![\w:/]):[a-z][a-z0-9-]*(?:\[((?:[^[\]]|\[[^\]]*\])*)\](?:\{[^}]*\})?|\{([^}]*)\})/
const FENCE = /^\s*(`{3,}(?=[^`]*$)|~{3,})/
const OPENER = /^(\s*):{2,}[A-Za-z][\w-]*(?:\[(.*?)\])?\s*(?:\{(.*)\})?\s*$/
const CLOSER = /^\s*:{2,}\s*$/
const SLOT = /^\s*#[a-z][\w-]*\s*$/
// Component properties a reader sees. The others (icons, links, colours) are page markup.
const SHOWN = ['label', 'title', 'description', 'alt']

function unquote(value) {
  const text = value.trim()
  if (/^".*"$/.test(text)) return text.slice(1, -1).replace(/\\(["\\])/g, '$1')
  if (/^'.*'$/.test(text)) return text.slice(1, -1).replaceAll('\'\'', '\'')
  return text
}

function attributes(source = '') {
  return Object.fromEntries([...source.matchAll(/([\w-]+)="((?:[^"\\]|\\.)*)"/g)].map(m => [m[1], m[2].replace(/\\(["\\])/g, '$1')]))
}

export function plainText(markdown) {
  const source = markdown.replace(/^\uFEFF/, '').split(/\r?\n/)
  const out = []
  const open = [] // indent of each component we are inside
  let fence = null
  let comment = false

  const dedent = line => line.slice(Math.min(open.at(-1) ?? 0, line.length - line.trimStart().length))
  const blank = () => {
    if (out.length && out.at(-1) !== '') out.push('')
  }
  const inline = (line) => {
    let rest = line
    let done = ''
    while (rest) {
      if (comment) {
        const end = rest.indexOf('-->')
        if (end === -1) break
        comment = false
        rest = rest.slice(end + 3)
        continue
      }
      const m = INLINE.exec(rest)
      if (!m) return done + rest
      done += rest.slice(0, m.index)
      rest = rest.slice(m.index + m[0].length)
      if (m[0] === '<!--') comment = true
      else if (m[1]) done += m[0]
      else if (m[2] !== undefined) done += inline(m[2])
      else if (m[3] !== undefined) done += attributes(m[3]).value ?? attributes(m[3]).label ?? ''
    }
    return done
  }
  const emit = (line) => {
    const text = inline(line).trimEnd()
    if (text.trim()) out.push(dedent(text))
    else blank()
  }
  const shown = (properties) => {
    for (const key of SHOWN) {
      if (properties[key]?.trim()) emit(properties[key])
    }
  }

  for (let i = 0; i < source.length; i++) {
    const line = source[i]
    if (fence) {
      out.push(dedent(line))
      const end = line.trim()
      if (end.startsWith(fence) && [...end].every(c => c === fence[0])) fence = null
      continue
    }
    if (comment) {
      emit(line)
      continue
    }
    const code = line.match(FENCE)
    if (code) {
      fence = code[1]
      out.push(dedent(line))
      continue
    }
    const component = line.match(OPENER)
    if (component) {
      blank()
      open.push(component[1].length)
      if (component[2]) emit(component[2])
      shown(attributes(component[3]))
      // A block of properties between two "---" lines may follow.
      if (source[i + 1]?.trim() === '---') {
        const properties = {}
        for (i += 2; i < source.length && source[i].trim() !== '---'; i++) {
          const m = source[i].match(/^\s*([\w-]+):\s*(.*)$/)
          if (m) properties[m[1]] = unquote(m[2])
        }
        shown(properties)
      }
      blank()
      continue
    }
    if (CLOSER.test(line)) {
      open.pop()
      blank()
      continue
    }
    if (open.length && SLOT.test(line)) {
      blank()
      continue
    }
    emit(line)
  }
  while (out.at(-1) === '') out.pop()
  return out.join('\n')
}

// Headings of levels 2 to 4, without their markup. Lines inside fenced code are not headings.
function headingsOf(text) {
  const headings = []
  let fence = null
  for (const line of text.split('\n')) {
    const code = line.match(FENCE)
    if (fence) {
      if (code && code[1].startsWith(fence)) fence = null
    } else if (code) {
      fence = code[1]
    } else {
      const m = line.match(/^#{2,4}\s+(.*)$/)
      if (m) headings.push(m[1].replace(/\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/\*\*|`/g, '').trim())
    }
  }
  return headings
}

// `file` is relative to `contentDir`, with "/" between its parts: "ru/3.warehouse/2.receive-goods.md".
export function pageOf(file, contentDir = CONTENT) {
  const [lang, ...rest] = file.split('/')
  const fm = frontMatter(readFileSync(join(contentDir, file), 'utf8'))
  // The front page keeps its title and description under `seo`.
  const value = (key) => {
    const found = [fm?.data[key], fm?.data.seo?.[key]].find(v => typeof v === 'string')
    return found ? unquote(found) : ''
  }
  const title = value('title')
  if (!title) throw new Error(`content/${file}: front matter has no title`)
  const body = plainText(fm.body)
  const first = body.split('\n', 1)[0]
  // The site shows the title as the first heading of the page; the text does the same.
  const text = first === title ? `# ${body}` : [`# ${title}`, body].filter(Boolean).join('\n\n')
  return { lang, path: routeOf(rest.join('/')), title, description: value('description'), headings: headingsOf(body), text }
}

const order = (a, b) => (a < b ? -1 : a > b ? 1 : 0)

export function buildIndex(contentDir = CONTENT) {
  const pages = LANGS.filter(lang => existsSync(join(contentDir, lang))).flatMap(lang =>
    walk(join(contentDir, lang))
      .filter(path => path.endsWith('.md'))
      .map(path => relative(contentDir, path).split(sep).join('/'))
      .sort(order)
      .map(file => pageOf(file, contentDir)))
  pages.sort((a, b) => order(a.lang, b.lang) || order(a.path, b.path))
  return { version: VERSION, pages }
}

export function serialize(index) {
  const json = JSON.stringify(index)
  const size = Buffer.byteLength(json)
  if (size > MAX_BYTES) throw new Error(`docs-index.json is ${size} bytes, over the limit of 8 MB`)
  return json
}

// What is wrong with a built index. `routes` maps each language to the paths of its pages.
export function indexProblems(index, routes) {
  if (index?.version !== VERSION) return [`docs-index.json has version ${index?.version}, not ${VERSION}`]
  const found = new Set(index.pages.map(p => `${p.lang}/${p.path}`))
  return Object.entries(routes).flatMap(([lang, paths]) =>
    [...paths].filter(path => !found.has(`${lang}/${path}`)).map(path => `/${lang}/${path} is not in docs-index.json`))
}

function main() {
  const index = buildIndex()
  const json = serialize(index)
  mkdirSync(dirname(OUTPUT), { recursive: true })
  writeFileSync(OUTPUT, json)
  const counts = LANGS.map(lang => `${lang}: ${index.pages.filter(p => p.lang === lang).length} pages`)
  console.log(`docs-index.json: ${counts.join(', ')}; ${Math.ceil(Buffer.byteLength(json) / 1024)} KB`)
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main()
