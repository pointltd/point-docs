import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { after, describe, it } from 'node:test'
import { fileURLToPath } from 'node:url'
import { check, renderPages, sync } from './api-reference.mjs'

const here = dirname(fileURLToPath(import.meta.url))
const raw = readFileSync(join(here, 'api-reference.fixture.json'), 'utf8').replace(/\r\n/g, '\n')
const fixture = () => JSON.parse(raw)
const PAGES = ['10.reference-catalog', '11.reference-orders', '12.reference-customers', '13.reference-events', '14.reference-errors', '20.changelog']
const page = (pages, name, lang = 'en') => pages.get(`content/${lang}/11.developers/${name}.md`)

const temps = []
const temp = () => {
  const dir = mkdtempSync(join(tmpdir(), 'api-reference-'))
  temps.push(dir)
  return dir
}
after(() => temps.forEach(dir => rmSync(dir, { recursive: true, force: true })))

const put = (root, path, text) => {
  mkdirSync(dirname(join(root, path)), { recursive: true })
  writeFileSync(join(root, path), text)
}
const read = (root, path) => readFileSync(join(root, path), 'utf8')
const git = (cwd, ...args) => execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@example.com', '-c', 'core.autocrlf=false', '-c', 'core.hooksPath=', ...args], { cwd, encoding: 'utf8' }).trim()

// A "remote" with the two source files on main, and a clone of it that plays the checkout next to the docs.
function sourceRepo(files = { 'docs/shop-api/openapi.json': raw, 'docs/shop-api/webhook-signature.json': '{"made":"up"}\n' }) {
  const origin = temp()
  git(origin, 'init', '-q', '-b', 'main')
  for (const [path, text] of Object.entries(files)) put(origin, path, text)
  git(origin, 'add', '.')
  git(origin, 'commit', '-qm', 'source')
  const clone = temp()
  git(clone, 'clone', '-q', origin, '.')
  return { origin, clone, commit: git(origin, 'rev-parse', 'HEAD') }
}

function synced() {
  const source = sourceRepo()
  const root = temp()
  sync({ root, commit: source.commit, parthaDir: source.clone })
  return { ...source, root }
}

describe('pages', () => {
  const pages = renderPages(fixture())

  it('makes six pages in each language', () => {
    assert.deepEqual([...pages.keys()].sort(), ['en', 'ru', 'tg'].flatMap(lang => PAGES.map(p => `content/${lang}/11.developers/${p}.md`)).sort())
  })

  it('shows every part of an operation, in order', () => {
    const text = page(pages, '11.reference-orders')
    const parts = [
      '- [Place an order](#place-order)',
      '[]{#place-order}',
      '## Place an order',
      '```http\nPOST /shop/v1/orders\n```',
      '| Key | Permission | Customer sign-in |',
      '**Limit:** 300 a minute per key (Server), 120 a minute per address (Storefront).',
      '### Request',
      '| `lines[].quantity` | integer or string | Yes | How many. |',
      '### Example request',
      'curl -X POST "https://api.example.com/shop/v1/orders"',
      '-H "Authorization: Bearer sk_test_..."',
      '-H "Idempotency-Key: made-up-1"',
      'Ann\'\\\'\'s order',
      '### Answer',
      '| `total.amount` | integer | No | Minor units. |',
      '"amount": 3600',
      '### Errors',
      '[`price_changed`](/en/developers/reference-errors#price_changed)',
      '[`quantity_invalid`](/en/developers/reference-errors#field-quantity_invalid)',
      'This page is made from the [OpenAPI file](/shop-api/openapi.json){external}.',
    ]
    let from = 0
    for (const part of parts) {
      const at = text.indexOf(part, from)
      assert.notEqual(at, -1, `missing or out of order: ${part}`)
      from = at
    }
  })

  it('says the limit for one kind of key in words', () => {
    assert.match(page(pages, '12.reference-customers'), /\*\*Limit:\*\* 120 a minute per address\./)
  })

  it('keeps error codes and field codes apart on the errors page', () => {
    const text = page(pages, '14.reference-errors')
    assert.match(text, /## Error codes[\s\S]*\| \[\]\{#out_of_stock\}`out_of_stock` \| 409, 422 \| Lower the quantity or remove the line\. \|[\s\S]*## Field codes[\s\S]*\[\]\{#field-quantity_invalid\}/)
  })

  it('stops when the list of codes and their texts differ', () => {
    const spec = fixture()
    spec.components.schemas.ErrorCode.enum.reverse()
    assert.throws(() => renderPages(spec), /ErrorCode.*enum.*x-codes/)
    const unknown = fixture()
    unknown.paths['/orders'].post['x-field-codes'] = ['nope']
    assert.throws(() => renderPages(unknown), /nope/)
  })

  it('describes refs, arrays, enums, null, two types and formats', () => {
    const orders = page(pages, '11.reference-orders')
    assert.match(orders, /\| `lines` \| array of objects \| Yes \|/)
    assert.match(orders, /\| `kind` \| string \| No \| Pick one: `pickup` or `delivery`\. One of `pickup`, `delivery`\. \|/)
    assert.match(orders, /\| `created_at` \| string \(date-time\) \| No \|/)
    assert.match(orders, /\| `paid_at` \| string \(date-time\) \| Yes, may be left out \|/)
    assert.match(page(pages, '10.reference-catalog'), /\| `data\[\]\.colour` \| string \| Yes \|/)
  })

  it('names an empty enum value in words', () => {
    const spec = fixture()
    const find = node => node?.kind?.enum ? node.kind : Object.values(node ?? {}).map(v => typeof v === 'object' && v ? find(v) : undefined).find(Boolean)
    find(spec).enum.unshift('')
    assert.match(page(renderPages(spec), '11.reference-orders'), /One of `pickup`, `delivery`, or empty\./)
  })

  it('leaves null out of the listed values, which the empty column already says', () => {
    const spec = fixture()
    const find = node => node?.kind?.enum ? node.kind : Object.values(node ?? {}).map(v => typeof v === 'object' && v ? find(v) : undefined).find(Boolean)
    find(spec).enum.push(null)
    assert.match(page(renderPages(spec), '11.reference-orders'), /One of `pickup`, `delivery`\./)
  })

  it('stops on what it does not know, and says where', () => {
    for (const [change, where] of [
      [s => (s.components.schemas.Money.allOf = []), /(?=.*allOf).*Money/],
      [s => (s.components.schemas.Money.properties.amount.type = 'decimal'), /(?=.*decimal).*amount/],
      [s => (s.paths['/orders'].post.responses['201'].content = { 'text/csv': {} }), /(?=.*text\/csv).*place-order/],
      [s => (s.paths['/orders'].post.parameters = [{ name: 'a', in: 'cookie', schema: { type: 'string' } }]), /(?=.*cookie).*place-order/],
      [s => (s.paths['/mystery'] = s.paths['/customer']), /\/mystery/],
      [s => (s.paths['/orders'].head = {}), /(?=.*head).*\/orders/],
      [s => (s.components.schemas.Money.properties.next = { $ref: '#/components/schemas/Money' }), /(?=.*itself).*Money/],
      [s => (s['x-changelog'][0].changes[0].type = 'removed'), /removed/],
    ]) {
      const spec = fixture()
      change(spec)
      assert.throws(() => renderPages(spec), where)
    }
  })

  it('escapes what the docs renderer would eat or run', () => {
    const text = page(pages, '10.reference-catalog')
    assert.match(text, /Note: a page holds \\:word items at most \| see \\\{limits\\\}\./)
    const spec = fixture()
    const op = spec.paths['/catalog/things'].get
    op.description = '<script>x()</script> [click](javascript:x) `a{b}:c` ::note'
    op.parameters[0].description = 'a | b `c|d`\n\n:e'
    const out = page(renderPages(spec), '10.reference-catalog')
    assert.match(out, /&lt;script>x\(\)&lt;\/script> \\\[click\\\]\\\(javascript\\:x\) `a\{b\}:c` \\:\\:note/)
    assert.match(out, /a \\\| b `c\\\|d` \\:e/)
  })

  it('gives a heading an anchor only when its own id is another one', () => {
    const spec = fixture()
    spec.paths['/orders'].post.summary = 'Place order'
    const text = page(renderPages(spec), '11.reference-orders')
    assert.ok(text.includes('\n## Place order\n'))
    assert.ok(!text.includes('[]{#place-order}'))
    assert.ok(!page(pages, '14.reference-errors').includes('[]{#limits}'))
  })

  it('quotes front matter', () => {
    for (const text of pages.values()) {
      assert.match(text, /^---\ntitle: ".+"\ndescription: ".+"\n/)
    }
  })

  it('gives ru and tg the same headings and body with their own title, description and note', () => {
    for (const name of PAGES) {
      const en = page(pages, name)
      for (const lang of ['ru', 'tg']) {
        const other = page(pages, name, lang)
        assert.match(other, /\nsitemap: false\n/)
        assert.ok(other.includes(`(/${lang}/developers).\n::`), 'the English-only note')
        const body = t => t.replace(/^---[\s\S]*?\n---\n\n/, '').replace(/^::note\n[^\n]*\(\/(ru|tg)\/developers\)\.\n::\n\n/, '')
        assert.equal(body(other).replaceAll(`/${lang}/developers/`, '/en/developers/'), body(en))
        assert.notEqual(other.split('\n')[1], en.split('\n')[1])
      }
      assert.doesNotMatch(en, /sitemap/)
    }
  })

  it('comes out as this text', () => {
    for (const name of PAGES) assert.equal(page(pages, name), EXPECTED[name], name)
  })
})

describe('check', () => {
  const problems = (root, options) => check({ root, ...options })

  it('passes right after a sync', () => {
    const { root, clone } = synced()
    assert.deepEqual(problems(root), [])
    assert.deepEqual(problems(root, { source: true, parthaDir: clone }), [])
  })

  it('takes the signature vector along', () => {
    const { root } = synced()
    assert.equal(read(root, 'scripts/samples/webhook-signature.json'), '{"made":"up"}\n')
  })

  it('does not mind line ends', () => {
    const { root, clone } = synced()
    for (const path of ['public/shop-api/openapi.json', 'content/ru/11.developers/20.changelog.md', 'scripts/samples/webhook-signature.json']) {
      put(root, path, read(root, path).replace(/\n/g, '\r\n'))
    }
    assert.deepEqual(problems(root, { source: true, parthaDir: clone }), [])
  })

  const failsWith = (change, expected, options = {}) => {
    const repo = synced()
    change(repo.root, repo)
    const found = problems(repo.root, options.source ? { source: true, parthaDir: repo.clone } : {})
    assert.ok(found.some(p => expected.test(p)), found.join('\n') || 'no problem found')
    assert.ok(found.some(p => p.includes('node scripts/api-reference.mjs --sync --commit')), found.join('\n'))
  }

  it('fails on a changed page', () => failsWith(root => put(root, 'content/tg/11.developers/10.reference-catalog.md', 'x'), /differs.*10\.reference-catalog|10\.reference-catalog.*differs/))
  it('fails on a removed page', () => failsWith(root => rmSync(join(root, 'content/en/11.developers/20.changelog.md')), /20\.changelog\.md.*missing/))
  it('fails on an extra page', () => failsWith(root => put(root, 'content/en/11.developers/15.reference-old.md', 'x'), /15\.reference-old\.md.*not made/))
  it('leaves the hand-written guides alone', () => {
    const { root } = synced()
    put(root, 'content/en/11.developers/1.first-test-order.md', 'by hand')
    assert.deepEqual(problems(root), [])
  })
  it('fails on a changed copy', () => failsWith(root => put(root, 'public/shop-api/openapi.json', raw.replace('Made-up shop', 'Other')), /openapi\.json.*pin/))
  it('fails on a pin that does not fit', () => failsWith(root => put(root, 'scripts/api-reference.pin.json', JSON.stringify({ commit: '0'.repeat(40), blob: '0'.repeat(40) })), /pin/))
  it('fails without a pin', () => failsWith(root => rmSync(join(root, 'scripts/api-reference.pin.json')), /api-reference\.pin\.json/))

  it('fails when main has moved', () => failsWith((root, { origin }) => {
    put(origin, 'docs/shop-api/openapi.json', raw.replace('Made-up shop', 'Newer'))
    git(origin, 'commit', '-qam', 'newer')
  }, /origin\/main/, { source: true }))

  it('fails when the signature vector has moved', () => failsWith((root, { origin }) => {
    put(origin, 'docs/shop-api/webhook-signature.json', '{}\n')
    git(origin, 'commit', '-qam', 'newer')
  }, /webhook-signature\.json/, { source: true }))

  it('fails, not skips, when the source checkout is missing', () => {
    const { root } = synced()
    const found = problems(root, { source: true, parthaDir: join(root, 'nowhere') })
    assert.ok(found.some(p => /nowhere/.test(p)), found.join('\n'))
  })

  it('looks for the source next to the repo unless PARTHA_DIR says otherwise', () => {
    const { root, clone } = synced()
    const script = join(here, 'api-reference.mjs')
    const run = env => execFileSync(process.execPath, [script, '--check', '--source', '--root', root], { env: { ...process.env, ...env }, encoding: 'utf8', stdio: 'pipe' })
    assert.throws(() => run({ PARTHA_DIR: '' }), error => error.status === 1 && error.stderr.includes(join(root, '..', 'partha')))
    assert.match(run({ PARTHA_DIR: clone }), /current/)
  })
})

describe('sync', () => {
  it('reads the commit, never the working tree', () => {
    const { clone, commit } = sourceRepo()
    put(clone, 'docs/shop-api/openapi.json', '{ "edited": true }')
    const root = temp()
    sync({ root, commit, parthaDir: clone })
    assert.equal(read(root, 'public/shop-api/openapi.json'), raw)
    assert.deepEqual(JSON.parse(read(root, 'scripts/api-reference.pin.json')), { commit, blob: git(clone, 'rev-parse', `${commit}:docs/shop-api/openapi.json`) })
  })

  it('wants a full commit', () => {
    const { clone } = sourceRepo()
    assert.throws(() => sync({ root: temp(), commit: 'HEAD', parthaDir: clone }), /40/)
    assert.throws(() => sync({ root: temp(), commit: undefined, parthaDir: clone }), /40/)
  })

  it('removes a generated page that is no longer made', () => {
    const { clone, commit } = sourceRepo()
    const root = temp()
    put(root, 'content/en/11.developers/15.reference-old.md', 'x')
    sync({ root, commit, parthaDir: clone })
    assert.equal(existsSync(join(root, 'content/en/11.developers/15.reference-old.md')), false)
  })

  it('writes nothing when the file cannot be rendered', () => {
    const spec = fixture()
    spec.paths['/mystery'] = spec.paths['/customer']
    const { clone, commit } = sourceRepo({ 'docs/shop-api/openapi.json': JSON.stringify(spec), 'docs/shop-api/webhook-signature.json': '{}' })
    const root = temp()
    assert.throws(() => sync({ root, commit, parthaDir: clone }), /mystery/)
    assert.equal(existsSync(join(root, 'public')), false)
  })
})

const EXPECTED = {
  '10.reference-catalog': [
    '---',
    'title: "Reference: catalog"',
    'description: "Every request that reads products, categories and collections."',
    'navigation:',
    '  icon: i-lucide-package',
    '---',
    '',
    '- [List the things](#list-things)',
    '',
    '[]{#list-things}',
    '',
    '## List the things',
    '',
    '```http',
    'GET /shop/v1/catalog/things',
    '```',
    '',
    'Returns things, newest first. Note: a page holds \\:word items at most | see \\{limits\\}.',
    '',
    '| Key | Permission | Customer sign-in |',
    '|---|---|---|',
    '| Server or Storefront | `catalog` | No |',
    '',
    '**Limit:** 300 a minute per key (Server), 120 a minute per address (Storefront).',
    '',
    '### Request',
    '',
    '**Query**',
    '',
    '| Field | Type | Required | Meaning |',
    '|---|---|---|---|',
    '| `page` | integer | No | Which page. Default `1`. At least 1. |',
    '| `q` | string | Yes | Text to look for. At most 60 characters. |',
    '',
    '### Example request',
    '',
    '```bash',
    'curl "https://api.example.com/shop/v1/catalog/things?q=Q" \\',
    '  -H "Authorization: Bearer sk_test_..."',
    '```',
    '',
    '### Answer',
    '',
    '**Status** `200`. The things.',
    '',
    '| Field | Type | Can be empty | Meaning |',
    '|---|---|---|---|',
    '| `data` | array of objects | No |  |',
    '| `data[].id` | string | No |  |',
    '| `data[].name` | string | No |  |',
    '| `data[].colour` | string | Yes |  |',
    '| `total` | integer | No |  |',
    '',
    '```json',
    '{',
    '  "data": [',
    '    {',
    '      "id": "thing_1",',
    '      "name": "Blue cup",',
    '      "colour": null',
    '    }',
    '  ],',
    '  "total": 1',
    '}',
    '```',
    '',
    '### Errors',
    '',
    '| Code | Status | What to do |',
    '|---|---|---|',
    '| [`slow_down`](/en/developers/reference-errors#slow_down) | 429 | Wait, then try again: see `Retry-After`. |',
    '',
    'This page is made from the [OpenAPI file](/shop-api/openapi.json){external}.',
    '',
  ].join('\n'),
  '11.reference-orders': [
    '---',
    'title: "Reference: carts and orders"',
    'description: "Every request for prices of a cart, carts and orders."',
    'navigation:',
    '  icon: i-lucide-shopping-cart',
    '---',
    '',
    '- [Place an order](#place-order)',
    '',
    '[]{#place-order}',
    '',
    '## Place an order',
    '',
    '```http',
    'POST /shop/v1/orders',
    '```',
    '',
    'Makes an order from lines.',
    '',
    'Send the same key again to get the same answer.',
    '',
    '| Key | Permission | Customer sign-in |',
    '|---|---|---|',
    '| Server or Storefront | Server: `order`, Storefront: none | Optional |',
    '',
    '**Limit:** 300 a minute per key (Server), 120 a minute per address (Storefront).',
    '',
    '### Request',
    '',
    '**Headers**',
    '',
    '| Field | Type | Required | Meaning |',
    '|---|---|---|---|',
    '| `Idempotency-Key` | string | Yes | A new value for each order. |',
    '',
    '**Body**',
    '',
    '| Field | Type | Required | Meaning |',
    '|---|---|---|---|',
    '| `lines` | array of objects | Yes | At least 1 in the list. |',
    '| `lines[].thing_id` | string | Yes |  |',
    '| `lines[].quantity` | integer or string | Yes | How many. |',
    '| `kind` | string | No | Pick one: `pickup` or `delivery`. One of `pickup`, `delivery`. |',
    '| `note` | string or null | No |  |',
    '',
    '### Example request',
    '',
    '```bash',
    'curl -X POST "https://api.example.com/shop/v1/orders" \\',
    '  -H "Authorization: Bearer sk_test_..." \\',
    '  -H "Idempotency-Key: made-up-1" \\',
    '  -H "Content-Type: application/json" \\',
    '  -d \'{',
    '  "lines": [',
    '    {',
    '      "thing_id": "thing_1",',
    '      "quantity": 2',
    '    }',
    '  ],',
    '  "note": "Ann\'\\\'\'s order"',
    '}\'',
    '```',
    '',
    '### Answer',
    '',
    '**Status** `201`. The new order.',
    '',
    '| Field | Type | Can be empty | Meaning |',
    '|---|---|---|---|',
    '| `id` | string | No |  |',
    '| `created_at` | string (date-time) | No |  |',
    '| `total` | object | No |  |',
    '| `total.amount` | integer | No | Minor units. |',
    '| `total.currency` | string | No |  |',
    '| `paid_at` | string (date-time) | Yes, may be left out |  |',
    '',
    '```json',
    '{',
    '  "id": "order_1",',
    '  "created_at": "2030-01-02T03:04:05Z",',
    '  "total": {',
    '    "amount": 3600,',
    '    "currency": "TJS"',
    '  }',
    '}',
    '```',
    '',
    '### Errors',
    '',
    '| Code | Status | What to do |',
    '|---|---|---|',
    '| [`price_changed`](/en/developers/reference-errors#price_changed) | 409 | The total changed. Quote again. |',
    '| [`out_of_stock`](/en/developers/reference-errors#out_of_stock) | 409, 422 | Lower the quantity or remove the line. |',
    '| [`quantity_invalid`](/en/developers/reference-errors#field-quantity_invalid) | 422 | Send a number above zero. |',
    '',
    'This page is made from the [OpenAPI file](/shop-api/openapi.json){external}.',
    '',
  ].join('\n'),
  '12.reference-customers': [
    '---',
    'title: "Reference: customers"',
    'description: "Every request for customer sign-in, profile, addresses and orders."',
    'navigation:',
    '  icon: i-lucide-users',
    '---',
    '',
    '- [Read the signed-in customer](#get-customer)',
    '',
    '[]{#get-customer}',
    '',
    '## Read the signed-in customer',
    '',
    '```http',
    'GET /shop/v1/customer',
    '```',
    '',
    'Returns the customer of the token.',
    '',
    '| Key | Permission | Customer sign-in |',
    '|---|---|---|',
    '| Storefront | None | Yes |',
    '',
    '**Limit:** 120 a minute per address.',
    '',
    '### Request',
    '',
    '**Headers**',
    '',
    '| Field | Type | Required | Meaning |',
    '|---|---|---|---|',
    '| `X-Customer-Token` | string | Yes | The token from sign-in. |',
    '',
    '### Example request',
    '',
    '```bash',
    'curl "https://api.example.com/shop/v1/customer" \\',
    '  -H "Authorization: Bearer pk_test_..." \\',
    '  -H "X-Customer-Token: CUSTOMER_TOKEN"',
    '```',
    '',
    '### Answer',
    '',
    '**Status** `204`. Nothing to show.',
    '',
    'The answer has no body.',
    '',
    '### Errors',
    '',
    '| Code | Status | What to do |',
    '|---|---|---|',
    '| [`slow_down`](/en/developers/reference-errors#slow_down) | 429 | Wait, then try again: see `Retry-After`. |',
    '',
    'This page is made from the [OpenAPI file](/shop-api/openapi.json){external}.',
    '',
  ].join('\n'),
  '13.reference-events': [
    '---',
    'title: "Reference: events"',
    'description: "The request that lists events, and the messages a webhook receives."',
    'navigation:',
    '  icon: i-lucide-bell',
    '---',
    '',
    '::note',
    'An event usually comes within 5 minutes of the change.',
    '::',
    '',
    '[]{#message}',
    '',
    '## The message',
    '',
    'A webhook receives each event as one request with a JSON body.',
    '',
    '**Headers**',
    '',
    '| Field | Type | Required | Meaning |',
    '|---|---|---|---|',
    '| `webhook-id` | string | Yes | The same on every retry. |',
    '',
    '**Fields of every message**',
    '',
    '| Field | Type | Can be empty | Meaning |',
    '|---|---|---|---|',
    '| `id` | string | No | ID of the event. |',
    '| `type` | string | No |  |',
    '| `data` | object | No |  |',
    '',
    '[]{#event-thing-updated}',
    '',
    '## A thing changed',
    '',
    'Event type `thing.updated`.',
    '',
    'Sent when a thing changes.',
    '',
    '| Field | Type | Can be empty | Meaning |',
    '|---|---|---|---|',
    '| `id` | string | No | ID of the event. |',
    '| `type` | string | No | Always `thing.updated`. |',
    '| `data` | object | No |  |',
    '| `data.thing_id` | string | No |  |',
    '',
    '```json',
    '{',
    '  "id": "evt_1",',
    '  "type": "thing.updated",',
    '  "data": {',
    '    "thing_id": "thing_1"',
    '  }',
    '}',
    '```',
    '',
    '[]{#event-order-placed}',
    '',
    '## An order was placed',
    '',
    'Event type `order.placed`.',
    '',
    'Sent once for each new order.',
    '',
    '| Field | Type | Can be empty | Meaning |',
    '|---|---|---|---|',
    '| `id` | string | No | ID of the event. |',
    '| `type` | string | No | Always `order.placed`. |',
    '| `data` | object | No |  |',
    '| `data.id` | string | No |  |',
    '| `data.created_at` | string (date-time) | No |  |',
    '| `data.total` | object | No |  |',
    '| `data.total.amount` | integer | No | Minor units. |',
    '| `data.total.currency` | string | No |  |',
    '| `data.paid_at` | string (date-time) | Yes, may be left out |  |',
    '',
    '```json',
    '{',
    '  "id": "evt_2",',
    '  "type": "order.placed",',
    '  "data": {',
    '    "id": "order_1",',
    '    "created_at": "2030-01-02T03:04:05Z",',
    '    "total": {',
    '      "amount": 3600,',
    '      "currency": "TJS"',
    '    }',
    '  }',
    '}',
    '```',
    '',
    'This page is made from the [OpenAPI file](/shop-api/openapi.json){external}.',
    '',
  ].join('\n'),
  '14.reference-errors': [
    '---',
    'title: "Reference: errors and limits"',
    'description: "Every error code, every field code and the request limits."',
    'navigation:',
    '  icon: i-lucide-triangle-alert',
    '---',
    '',
    '## Error codes',
    '',
    'The `code` of an error answer.',
    '',
    '| Code | HTTP status | What to do |',
    '|---|---|---|',
    '| []{#price_changed}`price_changed` | 409 | The total changed. Quote again. |',
    '| []{#out_of_stock}`out_of_stock` | 409, 422 | Lower the quantity or remove the line. |',
    '| []{#slow_down}`slow_down` | 429 | Wait, then try again: see `Retry-After`. |',
    '',
    '## Field codes',
    '',
    'The code of one field in a `422` answer.',
    '',
    '| Code | HTTP status | What to do |',
    '|---|---|---|',
    '| []{#field-quantity_invalid}`quantity_invalid` | 422 | Send a number above zero. |',
    '',
    '## Limits',
    '',
    '| Requests | Server key | Storefront key |',
    '|---|---|---|',
    '| List the things, Place an order | 300 a minute per key | 120 a minute per address |',
    '| Read the signed-in customer | Not available | 120 a minute per address |',
    '',
    'This page is made from the [OpenAPI file](/shop-api/openapi.json){external}.',
    '',
  ].join('\n'),
  '20.changelog': [
    '---',
    'title: "API changelog"',
    'description: "What changed in the API, newest first."',
    'navigation:',
    '  icon: i-lucide-history',
    '---',
    '',
    '## 2030-02-01',
    '',
    '- **Added** The field `colour` on things.',
    '- **Fixed** Times are sent in UTC.',
    '',
    '## 2030-01-01',
    '',
    '- **Added** First version.',
    '',
    'This page is made from the [OpenAPI file](/shop-api/openapi.json){external}.',
    '',
  ].join('\n'),
}
