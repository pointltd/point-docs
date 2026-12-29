// How the files under content/ become pages. Shared by the content checks and the search index.
import { readdirSync, statSync } from 'node:fs'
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
