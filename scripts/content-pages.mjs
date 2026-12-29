// How the files under content/ become pages and how links point into them. Shared by the content checks and the search index.
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'

export const LANGS = ['en', 'ru', 'tg']

export function walk(dir) {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name)
    return statSync(path).isDirectory() ? walk(path) : [path]
  })
}

// "3.warehouse/1.add-items.md" -> "warehouse/add-items"; "x/index.md" -> "x"; "index.md" -> ""
export const stripOrder = segment => segment.replace(/^\d+\./, '')
export function routeOf(relPath) {
  const parts = relPath.replace(/\.md$/, '').split('/').map(stripOrder)
  if (parts.at(-1) === 'index') parts.pop()
  return parts.join('/')
}

export function frontMatter(text) {
  const m = text.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?/)
  if (!m) return null
  const data = {}
  let parent = null
  for (const line of m[1].split(/\r?\n/)) {
    const top = line.match(/^([A-Za-z_][\w-]*):\s*(.*)$/)
    const nested = line.match(/^\s+([A-Za-z_][\w-]*):\s*(.*)$/)
    if (top) {
      parent = top[1]
      data[parent] = top[2] === '' ? {} : top[2]
    } else if (nested && parent && typeof data[parent] === 'object') {
      data[parent][nested[1]] = nested[2]
    }
  }
  return { data, body: text.slice(m[0].length) }
}

function slug(heading) {
  return heading.toLowerCase().replace(/[^\p{L}\p{N}\s-]/gu, '').trim().replace(/\s+/g, '-')
}

// The anchors a page offers: "[]{#id}" spans, explicit {#id} marks and its headings.
export function anchorsOf(text) {
  const anchors = new Set([...text.matchAll(/\{#([\w-]+)\}/g)].map(m => m[1]))
  for (const m of text.matchAll(/^#{1,6}\s+(.+?)\s*$/gm)) anchors.add(slug(m[1].replace(/[`*_]|\{#[\w-]+\}/g, '')))
  return anchors
}

// A list of docs paths that something outside the docs opens: a JSON list, or a map of names to paths.
function readLinks(file) {
  let list
  try {
    list = JSON.parse(readFileSync(file, 'utf8'))
  } catch (e) {
    throw new Error(`cannot read ${file}: ${e.message}`)
  }
  if (list && typeof list === 'object' && !Array.isArray(list)) list = Object.values(list)
  if (!Array.isArray(list) || list.some(p => typeof p !== 'string')) throw new Error(`${file} must be a JSON list or map of paths`)
  return list
}

// Every linked page and anchor that is not there, as [where, message]. pages is { lang: Map route -> { text } }.
// A list that cannot be read throws: a check that did not run must not pass.
export function appLinkProblems(files, pages) {
  const problems = []
  for (const file of files) {
    for (const entry of readLinks(file)) {
      const [pathPart, hash] = entry.split('#')
      const route = pathPart.replace(/^\/+|\/+$/g, '')
      for (const lang of LANGS) {
        const page = pages[lang].get(route)
        const where = `app link "${entry}" in ${file}`
        if (!page) problems.push([where, `no page in ${lang}`])
        else if (hash && !anchorsOf(page.text).has(hash)) problems.push([where, `no anchor #${hash} in ${lang}`])
      }
    }
  }
  return problems
}
