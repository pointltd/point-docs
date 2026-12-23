#!/usr/bin/env node
// Keeps the code on the signature pages equal to the tested files in scripts/samples.
//
//   node scripts/samples.mjs --write    put the files into the pages, between their markers
//   node scripts/samples.mjs --check    fail when a page shows other code than its file
import { readFileSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const LANGS = ['en', 'ru', 'tg']
const PAGE = '11.developers/3.check-signatures.md'
export const SAMPLES = [['verify.mjs', 'js'], ['verify.php', 'php'], ['verify.py', 'python']]

const lf = text => text.replace(/\r\n/g, '\n')

// The page with every block between "<!-- sample:name -->" and "<!-- /sample -->" made from its file.
export function fill(root, text, where = 'page') {
  let page = lf(text)
  for (const [name, language] of SAMPLES) {
    const open = `<!-- sample:${name} -->\n`
    const start = page.indexOf(open)
    const end = page.indexOf('<!-- /sample -->', start)
    if (start === -1 || end === -1 || page.indexOf(open, start + 1) !== -1) throw new Error(`${where}: needs exactly one marked block for ${name}`)
    const code = lf(readFileSync(join(root, 'scripts/samples', name), 'utf8')).trimEnd()
    page = `${page.slice(0, start + open.length)}\`\`\`${language} [${name}]\n${code}\n\`\`\`\n${page.slice(end)}`
  }
  return page
}

// The pages that do not show the files; with write they are corrected.
export function samples(root, { write = false } = {}) {
  const stale = []
  for (const lang of LANGS) {
    const path = `content/${lang}/${PAGE}`
    const text = readFileSync(join(root, path), 'utf8')
    const filled = fill(root, text, path)
    if (filled === lf(text)) continue
    stale.push(path)
    if (write) writeFileSync(join(root, path), filled)
  }
  return stale
}

function main(argv) {
  const write = argv.includes('--write')
  if (write === argv.includes('--check')) throw new Error('use --write or --check')
  const stale = samples(fileURLToPath(new URL('..', import.meta.url)), { write })
  if (write) console.log(`updated ${stale.length} page(s)`)
  else if (stale.length) throw new Error(`the code differs from scripts/samples, run "node scripts/samples.mjs --write":\n  ${stale.join('\n  ')}`)
  else console.log('the sample code on the pages is current')
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    main(process.argv.slice(2))
  } catch (error) {
    console.error(error.message)
    process.exit(1)
  }
}
