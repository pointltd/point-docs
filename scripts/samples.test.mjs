// Runs each sample against the vector made by the real signer. PHP and Python run in Docker images pinned by digest,
// without network; a missing Docker fails the test.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { after, before, describe, it } from 'node:test'
import { fileURLToPath } from 'node:url'
import { verify } from './samples/verify.mjs'
import { fill, SAMPLES, samples } from './samples.mjs'

const here = dirname(fileURLToPath(import.meta.url))
const folder = join(here, 'samples')
const PHP = 'php:8.3-cli-alpine@sha256:b81219eb5ea552160b50778b391694647dd49b75436365358052e1cbb01359a6'
const PYTHON = 'python:3.13-alpine@sha256:2dafa4c95926379dcc636436837cce19e084c7c42cf65f141e011529febca06e'

const vector = JSON.parse(readFileSync(join(folder, 'webhook-signature.json'), 'utf8'))
const [one, two] = vector.secrets
const at = vector.timestamp
const headers = { 'webhook-id': vector.id, 'webhook-timestamp': String(at), 'webhook-signature': vector.header }
const signed = signature => ({ ...headers, 'webhook-signature': signature })
const without = name => Object.fromEntries(Object.entries(headers).filter(([key]) => key !== name))
const good = { body: vector.body, headers, secrets: [one], now: at }

const CASES = [
  ['one secret', true, {}],
  ['both secrets, two signatures', true, { headers: signed(vector.header_both), secrets: [one, two] }],
  ['only the first secret while two signatures are sent', true, { headers: signed(vector.header_both) }],
  ['only the second secret while two signatures are sent', true, { headers: signed(vector.header_both), secrets: [two] }],
  ['header names in capitals', true, { headers: { 'Webhook-Id': vector.id, 'Webhook-Timestamp': String(at), 'Webhook-Signature': vector.header } }],
  ['300 seconds old', true, { now: at + 300 }],
  ['one changed byte', false, { body: vector.body.replace('placed', 'placeD') }],
  ['301 seconds old', false, { now: at + 301 }],
  ['301 seconds ahead', false, { now: at - 301 }],
  ['wrong secret', false, { secrets: [two] }],
  ['no webhook-id', false, { headers: without('webhook-id') }],
  ['no webhook-timestamp', false, { headers: without('webhook-timestamp') }],
  ['no webhook-signature', false, { headers: without('webhook-signature') }],
  ['time that is not a number', false, { headers: { ...headers, 'webhook-timestamp': 'now' } }],
  ['signature that is not base64', false, { headers: signed('v1,!!! not base64 ✓') }],
  ['another version', false, { headers: signed(vector.header.replace('v1,', 'v2,')) }],
  ['empty secret list', false, { secrets: [] }],
  ['secret without a key', false, { secrets: ['', 'wh' + 'sec_', 'not a secret'] }],
].map(([name, want, change]) => ({ name, want, ...good, ...change }))

// The cases go into the script as base64, and one container answers all of them as a JSON list.
const cases = Buffer.from(JSON.stringify(CASES)).toString('base64')
const inDocker = (image, command, script) => JSON.parse(execFileSync('docker', [
  'run', '--rm', '-i', '--network', 'none', '--mount', `type=bind,source=${folder},target=/samples,readonly`, image, ...command,
], { input: script, encoding: 'utf8', timeout: 300_000 }))

const RUNNERS = {
  Node: () => CASES.map(c => verify(Buffer.from(c.body), c.headers, c.secrets, c.now)),
  PHP: () => inDocker(PHP, ['php'], `<?php
require '/samples/verify.php';
$out = [];
foreach (json_decode(base64_decode('${cases}'), true) as $c) {
    $out[] = verify($c['body'], $c['headers'], $c['secrets'], $c['now']);
}
echo json_encode($out);
`),
  Python: () => inDocker(PYTHON, ['python', '-B', '-'], `
import base64, json, sys
sys.path.insert(0, "/samples")
from verify import verify
cases = json.loads(base64.b64decode("${cases}"))
print(json.dumps([verify(c["body"].encode(), c["headers"], c["secrets"], c["now"]) for c in cases]))
`),
}

for (const [language, run] of Object.entries(RUNNERS)) {
  describe(language, () => {
    let answers
    before(() => { answers = run() })
    CASES.forEach((c, i) => it(`${c.want ? 'accepts' : 'refuses'}: ${c.name}`, () => assert.equal(answers[i], c.want)))
  })
}

describe('bad input', () => {
  it('answers false and never throws', () => {
    assert.equal(verify({}, headers, [one], at), false)
    assert.equal(verify(vector.body, undefined, [one], at), false)
    assert.equal(verify(vector.body, headers, undefined, at), false)
    assert.equal(verify(vector.body, headers, [undefined], at), false)
  })
})

describe('pages', () => {
  const root = mkdtempSync(join(tmpdir(), 'samples-'))
  after(() => rmSync(root, { recursive: true, force: true }))
  const page = lang => join(root, 'content', lang, '11.developers/3.check-signatures.md')
  const empty = SAMPLES.map(([name]) => `<!-- sample:${name} -->\n<!-- /sample -->\n`).join('text\n')
  mkdirSync(join(root, 'scripts/samples'), { recursive: true })
  for (const [name] of SAMPLES) copyFileSync(join(folder, name), join(root, 'scripts/samples', name))
  for (const lang of ['en', 'ru', 'tg']) {
    mkdirSync(dirname(page(lang)), { recursive: true })
    writeFileSync(page(lang), empty)
  }

  it('are written from the files and fail the check when they differ', () => {
    assert.equal(samples(root).length, 3)
    assert.equal(samples(root, { write: true }).length, 3)
    assert.deepEqual(samples(root), [])
    assert.ok(readFileSync(page('tg'), 'utf8').includes('hash_equals'))
    writeFileSync(page('ru'), readFileSync(page('ru'), 'utf8').replace('300', '3000'))
    assert.deepEqual(samples(root), ['content/ru/11.developers/3.check-signatures.md'])
  })

  it('need every marker once', () => {
    assert.throws(() => fill(root, 'no markers'), /verify\.mjs/)
  })
})
