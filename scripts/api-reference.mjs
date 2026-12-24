#!/usr/bin/env node
// Makes the API reference and changelog pages from the OpenAPI file of the API.
//
//   node scripts/api-reference.mjs --sync --commit <40 hex>   copy the file from that commit and write the pages
//   node scripts/api-reference.mjs --check                    the pages still match the copied file
//   node scripts/api-reference.mjs --check --source           the copy also matches origin/main of the source repo
//
// The source repo is expected at ../partha; PARTHA_DIR names another place. It is read with `git show` only.
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const LANGS = ['en', 'ru', 'tg']
const SECTION = '11.developers'
const SOURCE_SPEC = 'docs/shop-api/openapi.json'
const SOURCE_VECTOR = 'docs/shop-api/webhook-signature.json'
const COPY = 'public/shop-api/openapi.json'
const PIN = 'scripts/api-reference.pin.json'
const VECTOR = 'scripts/samples/webhook-signature.json'
const REPAIR = 'node scripts/api-reference.mjs --sync --commit <40 hex commit of the source repo>'
const GENERATED = /^\d+\.(reference-[\w-]+|changelog)\.md$/

// Which page an operation is on, by the start of its path. A path that matches none stops the run.
const PATHS = [
  ['/catalog', 'catalog'],
  ['/quote', 'orders'],
  ['/carts', 'orders'],
  ['/cart', 'orders'],
  ['/orders', 'orders'],
  ['/customer', 'customers'],
  ['/events', 'events'],
]

const PAGES = {
  catalog: {
    file: '10.reference-catalog.md',
    icon: 'i-lucide-package',
    en: ['Reference: catalog', 'Every request that reads products, categories and collections.'],
    ru: ['Справочник: каталог', 'Все запросы для чтения товаров, категорий и подборок.'],
    tg: ['Маълумотнома: феҳрист', 'Ҳамаи дархостҳо барои хондани молҳо, категорияҳо ва маҷмӯаҳо.'],
  },
  orders: {
    file: '11.reference-orders.md',
    icon: 'i-lucide-shopping-cart',
    en: ['Reference: carts and orders', 'Every request for prices of a cart, carts and orders.'],
    ru: ['Справочник: корзины и заказы', 'Все запросы для расчёта корзины, корзин и заказов.'],
    tg: ['Маълумотнома: сабадҳо ва фармоишҳо', 'Ҳамаи дархостҳо барои ҳисоби сабад, сабадҳо ва фармоишҳо.'],
  },
  customers: {
    file: '12.reference-customers.md',
    icon: 'i-lucide-users',
    en: ['Reference: customers', 'Every request for customer sign-in, profile, addresses and orders.'],
    ru: ['Справочник: покупатели', 'Все запросы для входа покупателя, профиля, адресов и заказов.'],
    tg: ['Маълумотнома: харидорон', 'Ҳамаи дархостҳо барои воридшавии харидор, профил, суроғаҳо ва фармоишҳо.'],
  },
  events: {
    file: '13.reference-events.md',
    icon: 'i-lucide-bell',
    en: ['Reference: events', 'The request that lists events, and the messages a webhook receives.'],
    ru: ['Справочник: события', 'Запрос списка событий и сообщения, которые получает вебхук.'],
    tg: ['Маълумотнома: рӯйдодҳо', 'Дархости рӯйхати рӯйдодҳо ва паёмҳое, ки вебхук мегирад.'],
  },
  errors: {
    file: '14.reference-errors.md',
    icon: 'i-lucide-triangle-alert',
    en: ['Reference: errors and limits', 'Every error code, every field code and the request limits.'],
    ru: ['Справочник: ошибки и лимиты', 'Все коды ошибок, все коды полей и лимиты запросов.'],
    tg: ['Маълумотнома: хатоҳо ва маҳдудиятҳо', 'Ҳамаи рамзҳои хато, рамзҳои майдонҳо ва маҳдудиятҳои дархостҳо.'],
  },
  changelog: {
    file: '20.changelog.md',
    icon: 'i-lucide-history',
    en: ['API changelog', 'What changed in the API, newest first.'],
    ru: ['Журнал изменений API', 'Что изменилось в API, сначала новое.'],
    tg: ['Таърихи тағйироти API', 'Дар API чӣ тағйир ёфт, аввал навтаринаш.'],
  },
}

const ENGLISH_ONLY = {
  ru: 'Эта страница только на английском языке. Руководства есть на русском: [API магазина](/ru/developers).',
  tg: 'Ин саҳифа танҳо ба забони англисӣ аст. Дастурҳо ба тоҷикӣ ҳастанд: [API-и мағоза](/tg/developers).',
}
const DELAY = 'An event usually comes within 5 minutes of the change.'

const METHODS = ['get', 'post', 'put', 'patch', 'delete']
const KINDS = { server: 'Server', storefront: 'Storefront' }
const CHANGES = { added: 'Added', changed: 'Changed', deprecated: 'Deprecated', fixed: 'Fixed' }
const SCHEMA_WORDS = new Set([
  '$ref', '$comment', 'type', 'title', 'description', 'format', 'enum', 'const', 'default', 'deprecated', 'example', 'examples',
  'properties', 'required', 'additionalProperties', 'items', 'oneOf', 'anyOf', 'minimum', 'maximum', 'exclusiveMinimum',
  'exclusiveMaximum', 'minLength', 'maxLength', 'minItems', 'maxItems', 'uniqueItems', 'minProperties', 'maxProperties',
  'pattern', 'readOnly', 'writeOnly', 'contentEncoding', 'contentMediaType',
])
const SCALARS = ['string', 'integer', 'number', 'boolean', 'object', 'array', 'null']

const stop = (message) => {
  throw new Error(message)
}

// ---- Text that is safe on a page ----

// Outside code: no raw HTML, no links and nothing the docs renderer would read as a component or a binding.
const escapeText = text => text
  .replace(/\\/g, '\\\\')
  .replace(/</g, '&lt;')
  .replace(/[{}[\]`]/g, '\\$&')
  .replace(/:(?!\/\/)(?=[A-Za-z_:-])/g, '\\:')
  // `](` would still look like a link to the docs check.
  .replace(/\\\]\(/g, '\\]\\(')

function prose(text) {
  return String(text ?? '')
    .split(/((?<!`)(`+)(?!`)[\s\S]*?(?<!`)\2(?!`))/)
    .map((part, i) => (i % 3 === 0 ? escapeText(part) : i % 3 === 1 ? part : ''))
    .join('')
    .trim()
}
// A paragraph block: a line must not turn into a heading, which would get an anchor of its own.
const block = text => prose(text).replace(/^(\s*)#/gm, '$1\\#')
const line = text => prose(String(text ?? '').replace(/\s+/g, ' '))
const cell = text => line(text).replace(/\|/g, '\\|')

function code(value) {
  const text = typeof value === 'string' ? value : JSON.stringify(value)
  const fence = '`'.repeat(Math.max(0, ...(text.match(/`+/g) ?? []).map(run => run.length)) + 1)
  const pad = text.startsWith('`') || text.endsWith('`') ? ' ' : ''
  return `${fence}${pad}${text}${pad}${fence}`
}
const codeCell = value => code(value).replace(/\|/g, '\\|')
const table = (head, rows) => [`| ${head.join(' | ')} |`, `|${head.map(() => '---').join('|')}|`, ...rows.map(r => `| ${r.join(' | ')} |`)].join('\n')
const fence = (lang, text) => `\`\`\`${lang}\n${text}\n\`\`\``
const json = value => fence('json', JSON.stringify(value, null, 2))
const slugOf = text => text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
// A heading with its anchor. No span when the heading's own id is already that, to avoid two of the same.
const heading = (id, title) => [slugOf(title) === id ? '' : `[]{#${id}}`, `## ${line(title)}`]

// ---- Schemas as table rows ----

function deref(spec, node, where, seen = []) {
  if (!node?.$ref) return node
  const ref = node.$ref
  if (!ref.startsWith('#/')) stop(`${where}: cannot follow ${ref}`)
  if (seen.includes(ref)) stop(`${where}: ${ref} refers to itself`)
  const target = ref.slice(2).split('/').reduce((at, key) => at?.[key], spec)
  if (!target) stop(`${where}: ${ref} is not in the file`)
  const { $ref, ...beside } = node
  return { ...deref(spec, target, `${where} (${ref})`, [...seen, ref]), ...beside }
}

// What one schema node is: its words for the type column, whether it may be null, and what is inside it.
function shape(spec, node, where, refs) {
  if (node === null || typeof node !== 'object') stop(`${where}: not a schema`)
  let own = node
  let seen = refs
  if (node.$ref) {
    if (refs.includes(node.$ref)) stop(`${where}: ${node.$ref} refers to itself`)
    seen = [...refs, node.$ref]
    const { $ref, ...beside } = node
    const name = $ref.split('/').pop()
    const target = shape(spec, { ...deref(spec, { $ref }, where), ...beside }, `${where} (${name})`, seen)
    return target
  }
  const unknown = Object.keys(own).find(k => !SCHEMA_WORDS.has(k) && !k.startsWith('x-'))
  if (unknown) stop(`${where}: unknown schema word "${unknown}"`)

  const variants = own.oneOf ?? own.anyOf
  if (variants) {
    const shapes = variants.map((v, i) => shape(spec, v, `${where} form ${i + 1}`, seen))
    const real = shapes.filter(s => s.type !== 'null')
    if (!real.length) stop(`${where}: no form but null`)
    return {
      ...real[0],
      type: [...new Set(real.map(s => s.type))].join(' or '),
      nullable: shapes.length > real.length || real.some(s => s.nullable),
      children: mergeChildren(real),
      notes: [...notes(own), ...new Set(real.flatMap(s => s.notes))],
      description: own.description ?? real.find(s => s.description)?.description,
    }
  }

  const types = [own.type ?? (own.properties ? 'object' : own.items ? 'array' : [])].flat()
  const bad = types.find(t => !SCALARS.includes(t))
  if (bad) stop(`${where}: unknown type "${bad}"`)
  const real = types.filter(t => t !== 'null')
  const result = { nullable: types.includes('null') && real.length > 0, notes: notes(own), description: own.description, children: [] }
  let type = real.join(' or ') || (types.length ? 'null' : '')
  if (!type) type = own.const !== undefined ? typeof own.const : own.enum ? typeof own.enum[0] : 'any'

  if (own.properties) {
    result.children = Object.entries(own.properties).map(([name, child]) => ({ path: `.${name}`, node: child, required: (own.required ?? []).includes(name), seen }))
  }
  if (own.additionalProperties && typeof own.additionalProperties === 'object') {
    result.children.push({ path: '.<name>', node: own.additionalProperties, required: false, seen })
  }
  if (own.items) {
    const items = shape(spec, own.items, `${where}[]`, seen)
    type = type.replace('array', `array of ${plural(items.type)}`)
    result.children = items.children.map(c => ({ ...c, path: `[]${c.path}` }))
    result.notes.push(...items.notes)
    result.description ??= items.description
  }
  if (own.format) type += ` (${own.format})`
  return { ...result, type }
}

const plural = type => (/^(string|integer|number|boolean|object|array)$/.test(type) ? `${type}s` : type)

function mergeChildren(shapes) {
  const all = new Map()
  for (const child of shapes.flatMap(s => s.children)) if (!all.has(child.path)) all.set(child.path, child)
  return [...all.values()].map(child => ({
    ...child,
    required: shapes.every(s => s.children.some(c => c.path === child.path && c.required)),
  }))
}

function notes(node) {
  const out = []
  const limit = (key, words) => node[key] !== undefined && out.push(words(node[key]))
  if (node.const !== undefined) out.push(`Always ${code(node.const)}.`)
  // An empty value has no code span of its own: two backticks would show on the page.
  if (node.enum) out.push(`One of ${node.enum.filter(v => v !== '' && v !== null).map(code).join(', ')}${node.enum.includes('') ? ', or empty' : ''}.`)
  limit('default', v => `Default ${code(v)}.`)
  limit('minimum', v => `At least ${v}.`)
  limit('exclusiveMinimum', v => `More than ${v}.`)
  limit('maximum', v => `At most ${v}.`)
  limit('exclusiveMaximum', v => `Less than ${v}.`)
  limit('minLength', v => `At least ${v} characters.`)
  limit('maxLength', v => `At most ${v} characters.`)
  limit('minItems', v => `At least ${v} in the list.`)
  limit('maxItems', v => `At most ${v} in the list.`)
  limit('pattern', v => `Must match ${code(v)}.`)
  if (node.deprecated) out.push('Deprecated.')
  return out
}

const sentence = text => (text && !/[.!?:]$/.test(text) ? `${text}.` : text)
const meaning = (description, extra) => [sentence(line(description)), ...extra].filter(Boolean).join(' ').replace(/\|/g, '\\|')

// Every field below a schema, with dotted names. A schema without fields is one row of its own.
function fields(spec, schema, where, top = '(body)') {
  const rows = []
  const walk = (s, prefix) => {
    for (const child of s.children) {
      const name = `${prefix}${child.path}`.replace(/^\./, '')
      const found = shape(spec, child.node, `${where} ${name}`, child.seen)
      rows.push({ name, required: child.required, ...found })
      walk(found, name)
    }
  }
  const root = shape(spec, schema, where, [])
  walk(root, '')
  return rows.length ? rows : [{ name: top, required: true, ...root }]
}

const requestRows = rows => table(['Field', 'Type', 'Required', 'Meaning'],
  rows.map(r => [codeCell(r.name), cell(r.type + (r.nullable ? ' or null' : '')), r.required ? 'Yes' : 'No', meaning(r.description, r.notes)]))
const answerRows = rows => table(['Field', 'Type', 'Can be empty', 'Meaning'],
  rows.map(r => [codeCell(r.name), cell(r.type), [r.nullable ? 'Yes' : 'No', r.required ? '' : 'may be left out'].filter(Boolean).join(', '), meaning(r.description, r.notes)]))

// ---- Parts of the file ----

function media(spec, content, where) {
  if (!content) return undefined
  const other = Object.keys(content).find(type => type !== 'application/json')
  if (other) stop(`${where}: unknown content type ${other}`)
  const body = content['application/json']
  if (!body?.schema) stop(`${where}: no schema`)
  const examples = body.example !== undefined
    ? [{ value: body.example }]
    : Object.values(body.examples ?? {}).map((example, i) => {
        const found = deref(spec, example, `${where} example ${i + 1}`)
        if (found.value === undefined) stop(`${where} example ${i + 1}: no value`)
        return found
      })
  return { schema: body.schema, examples }
}

function parameters(spec, list, where) {
  return (list ?? []).map((raw) => {
    const p = deref(spec, raw, where)
    if (!['path', 'query', 'header'].includes(p.in)) stop(`${where}: unknown parameter place "${p.in}" of ${p.name}`)
    if (!p.schema) stop(`${where}: parameter ${p.name} has no schema`)
    const found = shape(spec, p.schema, `${where} ${p.name}`, [])
    return { ...found, name: p.name, in: p.in, required: Boolean(p.required), description: p.description ?? found.description, example: p.example ?? p.schema.example }
  })
}

// The headers a caller sends to prove who it is, from the security schemes of one operation.
function credentials(spec, operation, keys, where) {
  const names = [...new Set((operation.security ?? spec.security ?? []).flatMap(Object.keys))]
  const schemes = names.map(name => ({ name, ...(spec.components?.securitySchemes?.[name] ?? stop(`${where}: unknown security scheme ${name}`)) }))
  const isKey = s => (s.type === 'http' && s.scheme === 'bearer') || /key$/i.test(s.name)
  const prefix = keys.includes('server') ? 'sk_test_...' : 'pk_test_...'
  const key = schemes.find(isKey)
  const headers = []
  if (key) {
    if (key.type === 'http') headers.push(`Authorization: Bearer ${prefix}`)
    else if (key.type === 'apiKey' && key.in === 'header') headers.push(`${key.name}: ${prefix}`)
    else stop(`${where}: unknown kind of security scheme ${key.name}`)
  }
  const tokens = schemes.filter(s => !isKey(s)).map((s) => {
    if (s.type !== 'apiKey' || s.in !== 'header') stop(`${where}: unknown kind of security scheme ${s.name}`)
    return { name: s.name, in: 'header', type: 'string', notes: [], description: s.description, required: operation['x-customer-token'] !== 'optional' && /customer/i.test(s.name) }
  })
  return { headers, tokens }
}

function codes(spec, name) {
  const schema = spec.components?.schemas?.[name]
  if (!schema) return new Map()
  const listed = schema.enum ?? []
  const described = Object.keys(schema['x-codes'] ?? {})
  if (listed.join() !== described.join()) stop(`${name}: enum and x-codes differ (${listed.join(', ')} / ${described.join(', ')})`)
  return new Map(described.map(c => [c, schema['x-codes'][c]]))
}

const limitWords = side => `${side.per_minute} a minute per ${side.per}`

function limitLine(spec, operation, keys, where) {
  const name = operation['x-rate-limit']
  if (!name) return undefined
  const limit = spec['x-rate-limits']?.[name] ?? stop(`${where}: limit class "${name}" is not in x-rate-limits`)
  const sides = keys.map(kind => [kind, limit[kind] ?? stop(`${where}: limit class "${name}" has nothing for a ${kind} key`)])
  return `**Limit:** ${sides.map(([kind, side]) => limitWords(side) + (sides.length > 1 ? ` (${KINDS[kind]})` : '')).join(', ')}.`
}

function operations(spec) {
  const found = []
  for (const [path, item] of Object.entries(spec.paths ?? {})) {
    const group = PATHS.find(([start]) => path === start || path.startsWith(`${start}/`))?.[1] ?? stop(`${path}: no page for this path`)
    for (const [method, operation] of Object.entries(item)) {
      if (['parameters', 'summary', 'description'].includes(method) || method.startsWith('x-')) continue
      if (!METHODS.includes(method)) stop(`${method} ${path}: unknown method`)
      if (!operation.operationId || !operation.summary) stop(`${method} ${path}: needs an operationId and a summary`)
      found.push({ path, method: method.toUpperCase(), group, operation: { ...operation, parameters: [...(item.parameters ?? []), ...(operation.parameters ?? [])] } })
    }
  }
  return found
}

function baseUrl(spec) {
  const url = spec.servers?.[0]?.url ?? stop('servers: no address')
  const { origin, pathname } = new URL(url)
  return { origin, prefix: pathname.replace(/\/$/, '') }
}

function curl(spec, { path, method }, params, auth, body) {
  const { origin, prefix } = baseUrl(spec)
  const quote = text => `'${text.replace(/'/g, `'\\''`)}'`
  const value = p => p.example ?? p.name.toUpperCase().replace(/^X-/, '').replace(/[^A-Z0-9]+/g, '_')
  let url = `${origin}${prefix}${path}`.replace(/\{([^}]+)\}/g, (_, name) => value(params.find(p => p.in === 'path' && p.name === name) ?? { name }))
  const query = params.filter(p => p.in === 'query' && p.required).map(p => `${p.name}=${encodeURIComponent(value(p))}`)
  if (query.length) url += `?${query.join('&')}`
  const parts = [`curl ${method === 'GET' ? '' : `-X ${method} `}"${url}"`]
  for (const header of auth.headers) parts.push(`-H "${header}"`)
  for (const p of [...auth.tokens, ...params.filter(x => x.in === 'header')]) {
    if (p.required) parts.push(`-H "${p.name}: ${value(p)}"`)
  }
  if (body?.examples.length) {
    parts.push('-H "Content-Type: application/json"', `-d ${quote(JSON.stringify(body.examples[0].value, null, 2))}`)
  }
  return fence('bash', parts.join(' \\\n  '))
}

function examples(body) {
  return body.examples.flatMap(e => [...(body.examples.length > 1 && e.summary ? [`${line(e.summary)}:`] : []), json(e.value)])
}

function operationSection(spec, entry, lang, known) {
  const { operation, method, path } = entry
  const id = operation.operationId
  const keys = operation['x-keys'] ?? stop(`${id}: no x-keys`)
  const unknownKind = keys.find(k => !KINDS[k])
  if (unknownKind) stop(`${id}: unknown key kind ${unknownKind}`)
  const params = parameters(spec, operation.parameters, id)
  const auth = credentials(spec, operation, keys, id)
  const request = operation.requestBody && deref(spec, operation.requestBody, `${id} request`)
  const body = request && media(spec, request.content, `${id} request`)

  const scope = operation['x-scope'] ?? {}
  const scopes = keys.map(k => scope[k] ?? null)
  const permission = scopes.every(s => s === scopes[0])
    ? (scopes[0] ? code(scopes[0]) : 'None')
    : keys.map((k, i) => `${KINDS[k]}: ${scopes[i] ? code(scopes[i]) : 'none'}`).join(', ')
  const signIn = { none: 'No', optional: 'Optional', required: 'Yes' }[operation['x-customer-token'] ?? 'none'] ?? stop(`${id}: unknown x-customer-token`)

  const out = [
    ...heading(id, operation.summary),
    fence('http', `${method} ${baseUrl(spec).prefix}${path}`),
    block(operation.description),
    table(['Key', 'Permission', 'Customer sign-in'], [[keys.map(k => KINDS[k]).join(' or '), permission, signIn]]),
    limitLine(spec, operation, keys, id),
  ]

  const places = [
    ['Path', params.filter(p => p.in === 'path')],
    ['Query', params.filter(p => p.in === 'query')],
    ['Headers', [...auth.tokens, ...params.filter(p => p.in === 'header')]],
    ['Body', body ? fields(spec, body.schema, `${id} request`) : []],
  ].filter(([, rows]) => rows.length)
  if (places.length) out.push('### Request', ...places.flatMap(([name, rows]) => [`**${name}**`, requestRows(rows)]))
  out.push('### Example request', curl(spec, entry, params, auth, body))

  out.push('### Answer')
  const good = Object.entries(operation.responses ?? {}).filter(([status]) => status.startsWith('2'))
  if (!good.length) stop(`${id}: no 2xx answer`)
  for (const [status, raw] of good) {
    const response = deref(spec, raw, `${id} ${status}`)
    const answer = media(spec, response.content, `${id} ${status}`)
    out.push(`**Status** ${code(status)}. ${sentence(line(response.description))}`.trim())
    const headers = Object.entries(response.headers ?? {}).map(([name, h]) => {
      const header = deref(spec, h, `${id} ${status} header ${name}`)
      const found = shape(spec, header.schema ?? {}, `${id} ${status} header ${name}`, [])
      return [codeCell(name), cell(found.type), meaning(header.description, found.notes)]
    })
    if (headers.length) out.push(table(['Header', 'Type', 'Meaning'], headers))
    if (!answer) {
      out.push('The answer has no body.')
      continue
    }
    out.push(answerRows(fields(spec, answer.schema, `${id} ${status}`)), ...examples(answer))
  }

  const link = (c, list, anchor) => {
    const found = list.get(c) ?? stop(`${id}: code "${c}" is not described`)
    return [`[${code(c)}](/${lang}/developers/reference-errors#${anchor}${c})`, found.status.join(', '), cell(found.text)]
  }
  const errors = [
    ...(operation['x-error-codes'] ?? []).map(c => link(c, known.errors, '')),
    ...(operation['x-field-codes'] ?? []).map(c => link(c, known.fields, 'field-')),
  ]
  if (errors.length) out.push('### Errors', table(['Code', 'Status', 'What to do'], errors))
  return out.filter(Boolean)
}

function operationList(entries) {
  return entries.map(e => `- [${line(e.operation.summary)}](#${e.operation.operationId})`).join('\n')
}

function webhookSection(spec) {
  const messages = Object.entries(spec.webhooks ?? {}).map(([type, item]) => {
    const operation = item.post ?? stop(`webhook ${type}: no post`)
    const where = `webhook ${type}`
    const request = deref(spec, operation.requestBody ?? stop(`${where}: no body`), where)
    const body = media(spec, request.content, where)
    return { type, operation, body, rows: fields(spec, body.schema, where), headers: parameters(spec, operation.parameters, where) }
  })
  if (!messages.length) return []

  // What every message has, before its own `data`.
  const [first, ...rest] = messages
  const shared = first.rows.filter(r => !r.name.startsWith('data.') && rest.every(m => m.rows.some(o => o.name === r.name)))
    .map(r => ({ ...r, notes: rest.some(m => m.rows.find(o => o.name === r.name).notes.join() !== r.notes.join()) ? [] : r.notes }))
  const headers = [...new Map(messages.flatMap(m => m.headers).map(h => [h.name, h])).values()]

  return [
    ...heading('message', 'The message'),
    'A webhook receives each event as one request with a JSON body.',
    ...(headers.length ? ['**Headers**', requestRows(headers)] : []),
    '**Fields of every message**',
    answerRows(shared),
    ...messages.flatMap(m => [
      ...heading(`event-${slugOf(m.type)}`, m.operation.summary ?? stop(`webhook ${m.type}: no summary`)),
      `Event type ${code(m.type)}.`,
      block(m.operation.description),
      answerRows(m.rows),
      ...examples(m.body),
    ]),
  ].filter(Boolean)
}

function errorsPage(spec, known) {
  const codeTable = (list, anchor) => table(['Code', 'HTTP status', 'What to do'],
    [...list].map(([c, found]) => [`[]{#${anchor}${c}}${code(c)}`, found.status.join(', '), cell(found.text)]))
  const out = ['## Error codes', 'The `code` of an error answer.', codeTable(known.errors, '')]
  if (known.fields.size) out.push('## Field codes', 'The code of one field in a `422` answer.', codeTable(known.fields, 'field-'))
  const limits = Object.entries(spec['x-rate-limits'] ?? {})
  if (limits.length) {
    const entries = operations(spec)
    out.push('## Limits', table(['Requests', 'Server key', 'Storefront key'], limits.map(([name, limit]) => {
      const used = entries.filter(e => e.operation['x-rate-limit'] === name).map(e => line(e.operation.summary))
      return [(used.join(', ') || code(name)).replace(/\|/g, '\\|'), ...Object.keys(KINDS).map(k => (limit[k] ? limitWords(limit[k]) : 'Not available'))]
    })))
  }
  return out
}

function changelogPage(spec) {
  const entries = spec['x-changelog'] ?? stop('x-changelog is missing')
  return entries.flatMap(entry => [
    `## ${line(entry.date)}`,
    entry.changes.map(c => `- **${CHANGES[c.type] ?? stop(`x-changelog ${entry.date}: unknown type "${c.type}"`)}** ${line(c.text)}`).join('\n'),
  ])
}

function frontMatter(page, lang) {
  const [title, description] = page[lang]
  return ['---', `title: ${JSON.stringify(title)}`, `description: ${JSON.stringify(description)}`, 'navigation:', `  icon: ${page.icon}`,
    ...(lang === 'en' ? [] : ['sitemap: false']), '---'].join('\n')
}

// The six pages in the three languages, as a map of path to text.
export function renderPages(spec) {
  const known = { errors: codes(spec, 'ErrorCode'), fields: codes(spec, 'FieldCode') }
  const entries = operations(spec)
  const pages = new Map()
  for (const lang of LANGS) {
    for (const [group, page] of Object.entries(PAGES)) {
      let body
      if (group === 'errors') body = errorsPage(spec, known)
      else if (group === 'changelog') body = changelogPage(spec)
      else {
        const own = entries.filter(e => e.group === group)
        body = [
          ...(group === 'events' ? [`::note\n${DELAY}\n::`] : []),
          operationList(own),
          ...own.flatMap(e => operationSection(spec, e, lang, known)),
          ...(group === 'events' ? webhookSection(spec) : []),
        ]
      }
      const parts = [
        frontMatter(page, lang),
        ...(lang === 'en' ? [] : [`::note\n${ENGLISH_ONLY[lang]}\n::`]),
        ...body,
        // Marked external, or the site puts the language in front of the address of the file.
        'This page is made from the [OpenAPI file](/shop-api/openapi.json){external}.',
      ]
      pages.set(`content/${lang}/${SECTION}/${page.file}`, `${parts.filter(Boolean).join('\n\n')}\n`)
    }
  }
  return pages
}

// ---- Files and the source repo ----

const lf = text => text.replace(/\r\n/g, '\n')
const blobOf = text => createHash('sha1').update(`blob ${Buffer.byteLength(text)}\0${text}`).digest('hex')
const readText = path => (existsSync(path) ? lf(readFileSync(path, 'utf8')) : undefined)

function write(root, path, text) {
  mkdirSync(dirname(join(root, path)), { recursive: true })
  writeFileSync(join(root, path), text)
}

function git(dir, ...args) {
  if (!existsSync(join(dir, '.git'))) stop(`no checkout of the source repo at ${dir}; clone it there or set PARTHA_DIR`)
  try {
    return execFileSync('git', ['-C', dir, ...args], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 1 << 26 })
  } catch (error) {
    return stop(`git ${args.join(' ')} failed in ${dir}: ${String(error.stderr).trim()}`)
  }
}

// Generated pages on disk that the file no longer makes.
function extraPages(root, pages) {
  return LANGS.flatMap((lang) => {
    const dir = join(root, 'content', lang, SECTION)
    if (!existsSync(dir)) return []
    return readdirSync(dir).filter(name => GENERATED.test(name)).map(name => `content/${lang}/${SECTION}/${name}`).filter(path => !pages.has(path))
  })
}

export function sync({ root, commit, parthaDir }) {
  if (!/^[0-9a-f]{40}$/.test(commit ?? '')) stop('--sync needs --commit with the full 40 hex commit')
  const show = path => git(parthaDir, 'show', `${commit}:${path}`)
  const spec = show(SOURCE_SPEC)
  const vector = show(SOURCE_VECTOR)
  const blob = git(parthaDir, 'rev-parse', `${commit}:${SOURCE_SPEC}`).trim()
  // Render everything first: a file the generator cannot read must leave the repo as it was.
  const pages = renderPages(JSON.parse(spec))
  for (const path of extraPages(root, pages)) rmSync(join(root, path))
  for (const [path, text] of pages) write(root, path, text)
  write(root, COPY, spec)
  write(root, VECTOR, vector)
  write(root, PIN, `${JSON.stringify({ commit, blob }, null, 2)}\n`)
  return pages.size
}

// Returns the problems, each with the command that repairs it.
export function check({ root, source = false, parthaDir }) {
  const problems = []
  const report = message => problems.push(`${message}\n    repair: ${REPAIR}`)
  const copy = readText(join(root, COPY))
  const pinText = readText(join(root, PIN))
  if (copy === undefined) report(`${COPY} is missing`)
  if (pinText === undefined) report(`${PIN} is missing`)
  let pin
  try {
    pin = pinText && JSON.parse(pinText)
  } catch {
    report(`${PIN} is not JSON`)
  }
  if (copy !== undefined && pin && blobOf(copy) !== pin.blob) report(`${COPY} is not the file the pin names (${PIN})`)

  if (copy !== undefined) {
    try {
      const pages = renderPages(JSON.parse(copy))
      for (const [path, text] of pages) {
        const found = readText(join(root, path))
        if (found === undefined) report(`${path} is missing`)
        else if (found !== text) report(`${path} differs from what ${COPY} makes`)
      }
      for (const path of extraPages(root, pages)) report(`${path} is not made from ${COPY}`)
    } catch (error) {
      report(`${COPY} cannot be rendered: ${error.message}`)
    }
  }

  if (source) {
    try {
      git(parthaDir, 'fetch', '--quiet', 'origin', 'main')
      const main = git(parthaDir, 'rev-parse', `origin/main:${SOURCE_SPEC}`).trim()
      if (pin && pin.blob !== main) report(`${SOURCE_SPEC} on origin/main of the source repo is not the pinned one`)
      if (pin && !/^[0-9a-f]{40}$/.test(pin.commit ?? '')) report(`${PIN} has no full commit`)
      else if (pin && git(parthaDir, 'rev-parse', `${pin.commit}:${SOURCE_SPEC}`).trim() !== pin.blob) report(`the pin's commit does not hold the pinned file (${PIN})`)
      if (lf(git(parthaDir, 'show', `origin/main:${SOURCE_VECTOR}`)) !== readText(join(root, VECTOR))) {
        report(`${VECTOR} is not ${SOURCE_VECTOR} of origin/main`)
      }
    } catch (error) {
      report(error.message)
    }
  }
  return problems
}

function main(argv, env) {
  const option = name => (argv.includes(name) ? argv[argv.indexOf(name) + 1] : undefined)
  const root = option('--root') ?? fileURLToPath(new URL('..', import.meta.url))
  const parthaDir = env.PARTHA_DIR ? resolve(env.PARTHA_DIR) : resolve(root, '..', 'partha')
  if (argv.includes('--sync')) {
    console.log(`wrote ${sync({ root, commit: option('--commit'), parthaDir })} pages`)
  } else if (argv.includes('--check')) {
    const problems = check({ root, source: argv.includes('--source'), parthaDir })
    if (problems.length) stop(`the API reference is not current:\n  ${problems.join('\n  ')}`)
    console.log('the API reference is current')
  } else {
    stop('use --sync --commit <40 hex> or --check [--source]')
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    main(process.argv.slice(2), process.env)
  } catch (error) {
    console.error(error.message)
    process.exit(1)
  }
}
