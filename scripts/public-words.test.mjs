import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { after, describe, it } from 'node:test'
import { fileURLToPath } from 'node:url'
import { inspect, scanFiles, scanRange } from './public-words.mjs'

const script = join(dirname(fileURLToPath(import.meta.url)), 'public-words.mjs')
// Every string that must be caught is joined here, so that this file passes the check itself.
const j = (...parts) => parts.join('')

const temps = []
const temp = () => {
  const dir = mkdtempSync(join(tmpdir(), 'public-words-'))
  temps.push(dir)
  return dir
}
after(() => temps.forEach(dir => rmSync(dir, { recursive: true, force: true })))
const put = (root, path, text) => {
  mkdirSync(dirname(join(root, path)), { recursive: true })
  writeFileSync(join(root, path), text)
}

const CAUGHT = {
  'internal client package': [j('order', '/cli', 'ent')],
  'internal source path': [j('src/inter', 'nal/shop'), j('routes', '.g', 'o')],
  'decision or requirement code': [j('see D', '-17'), j('SHO', 'P-08'), j('PD', '-44'), j('T-1', '0-62')],
  'route that is not public': [j('GET /shop/st', 'aff/v1/x'), j('/adm', 'in/overview'), j('/adm', 'in-api/users'), j('/cashier/v1/ti', 'll/sync'), j('POST `/ti', 'll-pairings`'), j('/adm', 'in')],
  'name of a setting or secret': [j('TI', 'LL_BUNDLE_KE', 'YS'), j('ORDER_D', 'B_PASSWORD'), j('D', 'B_HOST'), j('JW', 'T_SECRET'), j('SEN', 'TRY_D', 'SN'), j('NUX', 'T_PUBLIC_X')],
  'private repository': [j('part', 'ha-js'), j('part', 'ha-global', '-ops'), j('point', 'ltd/part', 'ha')],
  'local address': [j('http://local', 'host:8080'), j('api.part', 'ha.local')],
  'link to internal notes': [j('https://app.noti', 'on.com/p/1')],
  'key or secret': [j('sk_li', 've_abc123456789'), j('pk_li', 've_Z9'), j('wh', 'sec_c2VjcmV0'), j('-----BEGIN PRIV', 'ATE KEY-----')],
  'private network address': [j('1', '0.1.2.3'), j('19', '2.168.0.1'), j('17', '2.20.0.5'), j('12', '7.0.0.1')],
  'email that is not made up': [j('owner@', 'real-shop.tj')],
  'phone number that is not made up': [j('+992 93 ', '123 45 67'), j('99', '2931234567')],
}

const CLEAN = [
  'Make a key, then send `POST /shop/v1/orders`. See [Orders](/en/online-shop/orders).',
  'See [Till sign-in](/en/team/till-sign-in) and /en/team/invite-staff.',
  'The key starts with `sk_test_ab12` or `sk_live_` and the secret with `whsec_`.',
  'Call +992900000000 or write to test@example.com. Version 10.28.3, image icon@2x.png.',
  '| `X-Customer-Token` | CUSTOMER_TOKEN | ORDER_ID | idempotency_key_required |',
  'The links use `/shop/link/v1`. A D-shaped door. ["sha512-abc+123456789012/x=="]',
]

describe('words', () => {
  for (const [rule, samples] of Object.entries(CAUGHT)) {
    it(`catches: ${rule}`, () => {
      for (const sample of samples) assert.ok(inspect(sample).some(f => f.rule === rule), `not caught: ${sample}`)
    })
  }

  it('passes clean text', () => {
    for (const text of CLEAN) assert.deepEqual(inspect(text), [], text)
  })

  it('passes the two secrets of the signature vector and no other', () => {
    const { secrets } = JSON.parse(readFileSync(join(dirname(script), 'samples/webhook-signature.json'), 'utf8'))
    for (const secret of secrets) {
      assert.deepEqual(inspect(`use ${secret} here`), [])
      for (const other of [secret.slice(0, -2), `${secret}x`, secret.replace('Z', 'Y')]) {
        assert.ok(inspect(other).some(f => f.rule === 'key or secret'), other)
      }
    }
  })

  it('finds a hidden name by its hash, also inside a path, a setting or camel case', () => {
    const word = j('zebra', 'fish')
    const hidden = [createHash('sha256').update(word).digest('hex')]
    for (const text of [word, `a ${word}/x`, `${word.toUpperCase()}_USER`, 'newZebrafish'.replace('Zebrafish', ` ${word}`), `get${word[0].toUpperCase()}${word.slice(1)}`]) {
      assert.ok(inspect(text, hidden).some(f => f.rule === 'internal name'), text)
    }
    assert.deepEqual(inspect('zebra and fish', hidden), [])
  })
})

describe('files', () => {
  const bad = j('see D', '-17')

  it('reads the API pages, the online shop pages, what is new, the API file and the samples, with file and line', () => {
    const root = temp()
    const files = ['content/en/11.developers/a.md', 'content/ru/8.online-shop/b.md', 'content/tg/10.help/4.whats-new.md', 'public/shop-api/openapi.json', 'scripts/samples/verify.py']
    for (const file of files) put(root, file, `fine\r\n${bad}\r\n`)
    put(root, 'content/en/10.help/1.faq.md', bad)
    assert.deepEqual(scanFiles(root).sort(), files.map(f => `${f}:2: decision or requirement code`).sort())
  })

  it('reads file names', () => {
    const root = temp()
    put(root, j('content/en/8.online-shop/SHO', 'P-08.md'), 'fine')
    assert.match(scanFiles(root).join(), /file name\): decision/)
  })

  it('passes the pages of this repo', () => {
    assert.deepEqual(scanFiles(join(dirname(script), '..')), [])
  })

  it('passes its own two files', () => {
    for (const file of [script, fileURLToPath(import.meta.url)]) {
      readFileSync(file, 'utf8').split(/\r?\n/).forEach((line, i) => assert.deepEqual(inspect(line), [], `${file}:${i + 1}`))
    }
  })
})

describe('range', () => {
  function repo() {
    const root = temp()
    const git = (...args) => execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@example.com', '-c', 'core.autocrlf=false', '-c', 'core.hooksPath=', ...args], { cwd: root, encoding: 'utf8' }).trim()
    const commit = (message, files = {}) => {
      for (const [path, text] of Object.entries(files)) {
        if (text === null) rmSync(join(root, path))
        else put(root, path, text)
      }
      git('add', '-A')
      git('commit', '-qm', message, '--allow-empty')
    }
    git('init', '-q', '-b', 'main')
    commit('start', { 'README.md': 'hello\n' })
    git('switch', '-qc', 'work')
    return { root, git, commit }
  }

  it('finds a line that a later commit removed, in any path', () => {
    const { root, commit } = repo()
    commit('add', { 'scripts/x.fixture.json': `ok\n${j('local', 'host')}\n` })
    commit('remove', { 'scripts/x.fixture.json': 'ok\n' })
    const found = scanRange(root, 'main..HEAD')
    assert.equal(found.length, 1, found.join('\n'))
    assert.match(found[0], /scripts\/x\.fixture\.json:2: local address/)
  })

  it('reads file names and commit messages', () => {
    const { root, commit } = repo()
    commit(j('for SHO', 'P-08'), { [j('docs/part', 'ha-js.md')]: 'ok\n' })
    const found = scanRange(root, 'main..HEAD').join('\n')
    assert.match(found, /message:1: decision or requirement code/)
    assert.match(found, /file name\): private repository/)
  })

  it('passes a clean range and does not count removed lines or what main already has', () => {
    const { root, git, commit } = repo()
    git('switch', '-q', 'main')
    commit('old', { 'a.md': `${j('local', 'host')}\n` })
    git('switch', '-q', 'work')
    commit('mine', { 'b.md': 'fine\n' })
    git('merge', '-q', '--no-ff', '-m', 'merge', 'main')
    commit('drop', { 'a.md': null })
    assert.deepEqual(scanRange(root, 'main..HEAD'), [])
  })

  it('finds what a merge itself adds', () => {
    const { root, git, commit } = repo()
    git('switch', '-q', 'main')
    commit('other', { 'a.md': 'a\n' })
    git('switch', '-q', 'work')
    commit('mine', { 'b.md': 'b\n' })
    git('merge', '-q', '--no-ff', '--no-commit', 'main')
    put(root, 'a.md', `a\n${j('local', 'host')}\n`)
    git('add', '-A')
    git('commit', '-qm', 'merge')
    assert.match(scanRange(root, 'main..HEAD').join('\n'), /a\.md:2: local address/)
  })

  it('refuses a binary file that is not a picture', () => {
    const { root, commit } = repo()
    commit('bin', { 'data.bin': 'a\0b', 'pic.webp': 'a\0b' })
    assert.deepEqual(scanRange(root, 'main..HEAD').map(p => p.replace(/^commit \w+ /, '')), ['data.bin: a binary file cannot be checked'])
  })

  it('fails on a range that does not exist, and the command says where the hits are', () => {
    const { root, commit } = repo()
    assert.throws(() => scanRange(root, 'nowhere..HEAD'))
    commit('add', { 'x.md': `${j('local', 'host')}\n` })
    assert.throws(
      () => execFileSync(process.execPath, [script, '--root', root, '--range', 'main..HEAD'], { stdio: 'pipe' }),
      error => error.status === 1 && /x\.md:1: local address/.test(String(error.stderr)),
    )
  })
})
