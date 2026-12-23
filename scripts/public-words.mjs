#!/usr/bin/env node
// This repo is public. This check stops internal detail before it gets there.
//
//   node scripts/public-words.mjs                          the API pages, the online shop pages, the API file and samples
//   node scripts/public-words.mjs --range origin/main..HEAD   everything a push of these commits would publish
//
// The patterns are put together from parts, so that this file passes its own check.
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

// Names that are not public anywhere else are kept as SHA-256 of the lower-case word, never as text.
const HIDDEN_WORDS = [
  '48a7ed17b2d22f2d0733b3c41935d3b02d6927353b7f2f7d342f7f2435264310',
  '9366d1e7528d97ae2eb30d1aa76447d88c35725117be00f4245bbf77e1155e30',
  '47ae14e26d2159c00e27aad5f1c6a4d91f9ded721db1de056d7e04102a904899',
  '8962ccba34b0fbc5f770d500e47ee72b0b554fb7b873d2ebf92dd0a1e699e02c',
]

// Made-up values that may look like the real thing. Each is one whole value, never a pattern.
export const ALLOWED = [
  '+992900000000',
  // The trailer of a commit message written with an assistant.
  ['noreply', 'anthropic.com'].join('@'),
  // The two made-up secrets of the published signature vector (scripts/samples/webhook-signature.json).
  'whsec_ZXhhbXBsZS1zZWNyZXQtb25lLW5vdC1mb3ItdXNlISE=',
  'whsec_ZXhhbXBsZS1zZWNyZXQtdHdvLW5vdC1mb3ItdXNlISE=',
]
const MADE_UP_EMAIL = /@example\.(com|org|net)$/i

// One entry per hit that is right to publish: { file, match, reason }.
export const EXCEPTIONS = ['en', 'ru', 'tg'].map(lang => ({
  file: `content/${lang}/8.online-shop/20.customer-emails.md`,
  match: ['orders', 'partha.co'].join('@'),
  reason: 'the sender address of order emails, which every customer sees',
}))

const re = (parts, flags = 'g') => new RegExp(parts.join(''), flags)
const END = '(?=[/\\s`"\'?#).,:;\\]}]|$)'

const RULES = [
  ['internal client package', [re(['/cli', 'ent(?![\\w-])'])]],
  ['internal source path', [re(['\\bsrc/(?:inter', 'nal|pk', 'g)/']), re(['[a-z0-9]_?\\.g', 'o\\b(?![.-])'])]],
  ['decision or requirement code', [re(['\\b(?:D|PD|DE', 'C|SHO', 'P|S', 'A)-\\d+\\b']), re(['\\bT-\\d+-\\d+\\b'])]],
  ['route that is not public', [
    re(['/shop/st', 'aff']),
    re(['/v\\d+/(?:st', 'aff|adm', 'in|ti', 'll)', END]),
    re(['(?<![\\w.-])/(?:st', 'aff/v\\d|adm', 'in(?:-api)?', END, '|ti', 'll(?:-pairings)?', END, ')']),
  ]],
  ['name of a setting or secret', [
    re(['\\b[A-Z0-9_]*(?:_KE', 'YS|_KE', 'Y_ID|_KI', 'DS?|_D', 'SN|_AUDIEN', 'CES|_API_U', 'RL)\\b']),
    re(['\\b(?:[A-Z0-9]+_)*D', 'B_[A-Z_]+\\b']),
    re(['\\b(?:JW', 'T|NUX', 'T|SLA', 'CK|SENT', 'RY|MA', 'IL|ADM', 'IN|TIL', 'L|GC', 'P|TF_VA', 'R|GOOGLE_CLI', 'ENT)_[A-Z0-9_]+']),
  ]],
  ['private repository', [re(['part', 'ha-(?:js|global', '-ops)\\b']), re(['point', 'ltd/part', 'ha(?![\\w-])'])]],
  ['local address', [re(['local', 'host']), re(['part', 'ha\\.local'])]],
  ['link to internal notes', [re(['noti', 'on\\.(?:so|site|com)'], 'gi')]],
  ['key or secret', [
    re(['(?:sk|pk)_li', 've_[A-Za-z0-9]+']),
    re(['wh', 'sec_[A-Za-z0-9+/=_-]+']),
    re(['BEGIN [A-Z ]*PRIV', 'ATE KEY']),
    re(['AI', 'za[0-9A-Za-z_-]{20,}']),
    re(['gh[pousr]', '_[A-Za-z0-9]{20,}']),
    re(['hooks\\.sla', 'ck\\.com/services']),
  ]],
  ['private network address', [re(['(?<![\\d.])(?:1[0]|12', '7)(?:\\.\\d{1,3}){3}(?![\\d.])']), re(['(?<![\\d.])(?:19', '2\\.168|169\\.25', '4|172\\.(?:1[6-9]|2\\d|3[01]))(?:\\.\\d{1,3}){2}(?![\\d.])'])]],
  ['email that is not made up', [re(['[A-Za-z0-9._%+-]+@(?:[A-Za-z0-9-]+\\.)+(?!(?:png|jpe?g|webp|svg|gif)\\b)[A-Za-z]{2,}'])], value => MADE_UP_EMAIL.test(value)],
  ['phone number that is not made up', [re(['(?<![\\w+/])\\+\\d[\\d ()-]{7,}\\d(?![\\w+/=])']), re(['(?<![+\\w])99', '2\\d{9}\\b'])]],
]

const hash = word => createHash('sha256').update(word).digest('hex')

// The rules one piece of text breaks, as [{ rule, match }].
export function inspect(text, hidden = HIDDEN_WORDS) {
  const found = []
  for (const [rule, patterns, fine] of RULES) {
    for (const pattern of patterns) {
      for (const [match] of text.matchAll(pattern)) {
        if (!ALLOWED.includes(match) && !fine?.(match)) found.push({ rule, match })
      }
    }
  }
  // Split at anything that is not a letter or digit, and where camel case starts a new word.
  const words = [text, text.replace(/([a-z0-9])([A-Z])/g, '$1 $2')].flatMap(t => t.toLowerCase().match(/[a-z0-9]+/g) ?? [])
  for (const word of new Set(words)) {
    if (hidden.includes(hash(word))) found.push({ rule: 'internal name', match: word })
  }
  return found
}

const IMAGE = /\.(png|jpe?g|webp|gif|ico|avif|woff2?)$/i
const excused = (file, match) => EXCEPTIONS.some(e => e.file === file && e.match === match)

function walk(path) {
  if (!existsSync(path)) return []
  if (!statSync(path).isDirectory()) return [path]
  return readdirSync(path).flatMap(name => walk(join(path, name)))
}

export function scanFiles(root, hidden) {
  const content = join(root, 'content')
  const languages = existsSync(content) ? readdirSync(content) : []
  const places = [
    ...languages.flatMap(lang => ['11.developers', '8.online-shop', '10.help/4.whats-new.md'].map(p => `content/${lang}/${p}`)),
    'public/shop-api',
    'scripts/samples',
  ]
  const problems = []
  for (const path of places.flatMap(p => walk(join(root, p)))) {
    const file = path.slice(join(root, '/').length).replace(/\\/g, '/')
    const report = (where, text) => {
      for (const { rule, match } of inspect(text, hidden)) if (!excused(file, match)) problems.push(`${where}: ${rule}`)
    }
    report(`${file} (file name)`, file)
    if (IMAGE.test(file)) continue
    readFileSync(path, 'utf8').split(/\r?\n/).forEach((text, i) => report(`${file}:${i + 1}`, text))
  }
  return problems
}

// The lines one commit adds against one parent, by file: Map of file to Map of line number to text.
function added(git, from, to) {
  const files = new Map()
  const patch = git('diff', '--unified=0', '--no-renames', '--no-color', '--no-ext-diff', '--no-textconv', '--src-prefix=a/', '--dst-prefix=b/', from, to)
  let file
  let number = 0
  let inHunk = false
  for (const line of patch.split('\n')) {
    if (line.startsWith('diff --git ')) {
      inHunk = false
      file = undefined
    } else if (!inHunk && line.startsWith('+++ ')) {
      file = line === '+++ /dev/null' ? undefined : line.slice(6).replace(/\t$/, '')
    } else if (line.startsWith('@@')) {
      inHunk = true
      number = Number(line.match(/\+(\d+)/)[1])
    } else if (inHunk && file && line.startsWith('+')) {
      if (!files.has(file)) files.set(file, new Map())
      files.get(file).set(number++, line.slice(1).replace(/\r$/, ''))
    }
  }
  return files
}

export function scanRange(root, range, hidden) {
  const git = (...args) => execFileSync('git', ['-C', root, '-c', 'core.quotepath=false', ...args], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 1 << 28 })
  const problems = []
  const emptyTree = () => git('hash-object', '-t', 'tree', '--stdin').trim()
  for (const row of git('rev-list', '--reverse', '--parents', range, '--').split('\n').filter(Boolean)) {
    const [commit, ...parents] = row.split(' ')
    const at = `commit ${commit.slice(0, 7)}`
    const report = (where, file, text) => {
      for (const { rule, match } of inspect(text, hidden)) if (!excused(file, match)) problems.push(`${where}: ${rule}`)
    }
    git('log', '-1', '--format=%B', commit).split('\n').forEach((text, i) => report(`${at} message:${i + 1}`, undefined, text))

    // A merge publishes only what none of its parents has.
    const bases = parents.length ? parents : [emptyTree()]
    const names = bases.map(base => git('diff', '--name-only', '--no-renames', '--diff-filter=d', '-z', base, commit).split('\0').filter(Boolean))
    const own = names[0].filter(name => names.every(list => list.includes(name)))
    const patches = bases.map(base => added(git, base, commit))
    const binary = new Set(git('diff', '--numstat', '--no-renames', '-z', bases[0], commit).split('\0').filter(l => l.startsWith('-\t-\t')).map(l => l.slice(4)))
    for (const file of own) {
      report(`${at} ${file} (file name)`, file, file)
      if (binary.has(file) && !IMAGE.test(file)) problems.push(`${at} ${file}: a binary file cannot be checked`)
      const others = patches.slice(1).map(p => new Set(p.get(file)?.values()))
      for (const [number, text] of patches[0].get(file) ?? []) {
        if (others.every(set => set.has(text))) report(`${at} ${file}:${number}`, file, text)
      }
    }
  }
  return problems
}

function main(argv) {
  const option = name => (argv.includes(name) ? argv[argv.indexOf(name) + 1] : undefined)
  const root = option('--root') ?? fileURLToPath(new URL('..', import.meta.url))
  if (argv.includes('--range') && !option('--range')) throw new Error('--range needs a value, like origin/main..HEAD')
  const range = option('--range')
  const problems = range ? scanRange(root, range) : scanFiles(root)
  if (problems.length) {
    console.error(`${problems.length} place(s) must not be published:\n  ${[...new Set(problems)].join('\n  ')}`)
    process.exit(1)
  }
  console.log(`nothing internal found${range ? ` in ${range}` : ''}`)
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    main(process.argv.slice(2))
  } catch (error) {
    console.error(error.message)
    process.exit(1)
  }
}
