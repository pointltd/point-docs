import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { after, describe, it } from 'node:test'
import { fileURLToPath } from 'node:url'
import { appLinkProblems } from './content-pages.mjs'
import { buildIndex, indexProblems, MAX_BYTES, pageOf, plainText, serialize } from './docs-index.mjs'

const temps = []
after(() => temps.forEach(dir => rmSync(dir, { recursive: true, force: true })))

// A content folder with the given files, paths relative to it.
function content(files) {
  const dir = mkdtempSync(join(tmpdir(), 'docs-index-'))
  temps.push(dir)
  for (const [path, text] of Object.entries(files)) {
    mkdirSync(dirname(join(dir, path)), { recursive: true })
    writeFileSync(join(dir, path), text)
  }
  return dir
}
const page = (title, body = 'Text.', description = 'About it.') => `---\ntitle: ${title}\ndescription: ${description}\n---\n\n${body}\n`
const lines = (...all) => all.join('\n')

describe('plain text', () => {
  it('turns a term into its words', () => {
    assert.equal(plainText('Add your :term[points]{id="point"} first.'), 'Add your points first.')
  })

  it('turns a key into its name', () => {
    assert.equal(plainText('Press :kbd{value="Enter"}.'), 'Press Enter.')
  })

  it('drops component lines and keeps their text', () => {
    const markdown = lines('::steps{level="3"}', '### Open it', '', 'Press **Open**.', '::', '', '::tip', 'A hint.', '::')
    assert.equal(plainText(markdown), lines('### Open it', '', 'Press **Open**.', '', 'A hint.'))
  })

  it('gives the alt text of a screenshot', () => {
    assert.equal(plainText('::screenshot{src="a/b-1" alt="The {list} of sales"}\n::'), 'The {list} of sales')
  })

  it('gives the title and the text of a card', () => {
    const markdown = lines('::card-group', '  ::card', '  ---', '  icon: i-lucide-house', '  title: Create your business', '  to: /en/business', '  ---', '  Sign up first.', '  ::', '::')
    assert.equal(plainText(markdown), lines('Create your business', '', 'Sign up first.'))
  })

  it('gives the description of a card that has no body, without its quotes', () => {
    const markdown = lines(':::u-page-feature', '---', 'title: Stock', 'description: "Goods: what is left."', '---', ':::')
    assert.equal(plainText(markdown), lines('Stock', 'Goods: what is left.'))
  })

  it('gives the label of a question and of a tab', () => {
    const markdown = lines('::accordion', '  :::accordion-item{label="Can I refund?" icon="i-lucide-receipt"}', '  Yes.', '  :::', '::')
    assert.equal(plainText(markdown), lines('Can I refund?', '', 'Yes.'))
  })

  it('drops slot names inside a component', () => {
    assert.equal(plainText(lines('::u-page-hero', '#title', 'Partha', '::')), 'Partha')
  })

  it('removes anchors', () => {
    assert.equal(plainText(lines('[]{#go-back}', '', '## Go back {#back}')), '## Go back')
  })

  it('removes comments, on one line and on several', () => {
    const markdown = lines('<!-- a note for writers -->', 'Before <!-- inside --> after.', '<!--', '  Planned path: /en/x.', '-->', 'End.')
    assert.equal(plainText(markdown), lines('Before  after.', '', 'End.'))
  })

  it('keeps fenced code as it is', () => {
    const code = lines('```js [a.mjs]', '// <!-- not a comment -->', '::tip', ':term[x]{id="y"} []{#z}', '', '', '#title', '```')
    assert.equal(plainText(code), code)
  })

  it('keeps inline code as it is', () => {
    const text = 'Write `<!-- x -->` or `:term[a]{id="b"}` here.'
    assert.equal(plainText(text), text)
  })

  it('takes the indent of a component off the code inside it', () => {
    const markdown = lines('::tabs', '  :::tabs-item{label="Node"}', '  ```js', '  if (a) {', '    b()', '  }', '  ```', '  :::', '::')
    assert.equal(plainText(markdown), lines('Node', '', '```js', 'if (a) {', '  b()', '}', '```'))
  })

  it('keeps tables', () => {
    const table = lines('| Menu item | What it is for |', '| --- | --- |', '| **Home** | Your start page |')
    assert.equal(plainText(table), table)
  })

  it('leaves Tajik letters unchanged', () => {
    const text = '## Ҳисоби мол\n\nҒалла, қубур, ӯҳдадорӣ ва ҷадвал.'
    assert.equal(plainText(text), text)
  })

  it('gives the same text for Windows line ends', () => {
    assert.equal(plainText('::tip\r\nA hint.\r\n::\r\nEnd.\r\n'), plainText('::tip\nA hint.\n::\nEnd.\n'))
  })
})

describe('pages', () => {
  it('have the path of their address and the language of their folder', () => {
    const dir = content({ 'ru/3.warehouse/2.receive-goods.md': page('Приёмка') })
    const got = pageOf('ru/3.warehouse/2.receive-goods.md', dir)
    assert.equal(got.lang, 'ru')
    assert.equal(got.path, 'warehouse/receive-goods')
  })

  it('give the folder for an index page and nothing for the front page', () => {
    const dir = content({ 'en/3.warehouse/index.md': page('Warehouse'), 'en/index.md': '---\nseo:\n  title: Docs\n  description: "All: of it."\n---\nHello.\n' })
    assert.equal(pageOf('en/3.warehouse/index.md', dir).path, 'warehouse')
    const front = pageOf('en/index.md', dir)
    assert.deepEqual([front.path, front.title, front.description], ['', 'Docs', 'All: of it.'])
  })

  it('carry the title, the description, the headings of levels 2 to 4 and the text', () => {
    const body = lines('## Create **it**', '', '### Then `this`', '', '#### [Last](/en/x)', '', '##### Too deep', '', '```bash', '## a shell comment', '```')
    const dir = content({ 'en/a.md': page('"Quoted: title"', body, '"One \\"word\\"."') })
    const got = pageOf('en/a.md', dir)
    assert.equal(got.title, 'Quoted: title')
    assert.equal(got.description, 'One "word".')
    assert.deepEqual(got.headings, ['Create it', 'Then this', 'Last'])
    assert.ok(got.text.startsWith('# Quoted: title\n\n## Create **it**'))
  })

  it('do not repeat a title the page text already opens with', () => {
    const dir = content({ 'en/a.md': page('Partha', '::u-page-hero\n#title\nPartha\n::') })
    assert.equal(pageOf('en/a.md', dir).text, '# Partha')
  })

  it('stop with the name of the file when there is no title', () => {
    const dir = content({ 'en/a.md': '---\ndescription: x\n---\nText.\n', 'en/b.md': 'Text.\n' })
    assert.throws(() => pageOf('en/a.md', dir), /en\/a\.md.*title/)
    assert.throws(() => pageOf('en/b.md', dir), /en\/b\.md.*title/)
    assert.throws(() => buildIndex(dir), /en\/a\.md/)
  })
})

describe('the index', () => {
  const files = {
    'ru/1.a.md': page('А'),
    'en/2.b.md': page('B'),
    'en/1.c.md': page('C'),
    'tg/1.a.md': page('Қ'),
    'en/.navigation.yml': 'title: x\n',
  }

  it('has every page, ordered by language and then path', () => {
    const index = buildIndex(content(files))
    assert.equal(index.version, 1)
    assert.deepEqual(index.pages.map(p => `${p.lang}/${p.path}`), ['en/b', 'en/c', 'ru/a', 'tg/a'])
    assert.deepEqual(Object.keys(index.pages[0]), ['lang', 'path', 'title', 'description', 'headings', 'text'])
  })

  it('gives the same bytes for the same content', () => {
    const dir = content(files)
    assert.equal(serialize(buildIndex(dir)), serialize(buildIndex(dir)))
  })

  it('is refused when it is too large', () => {
    assert.equal(MAX_BYTES, 8 * 1024 * 1024)
    const index = { version: 1, pages: [{ text: 'я'.repeat(MAX_BYTES / 2) }] }
    assert.throws(() => serialize(index), /8 MB/)
  })

  it('names every page it does not have', () => {
    const index = buildIndex(content(files))
    const routes = { en: ['b', 'c'], ru: ['a'], tg: ['a'] }
    assert.deepEqual(indexProblems(index, routes), [])
    index.pages = index.pages.filter(p => !(p.lang === 'en' && p.path === 'c'))
    assert.deepEqual(indexProblems(index, routes), ['/en/c is not in docs-index.json'])
  })

  it('is refused when its version is not 1', () => {
    assert.deepEqual(indexProblems({ version: 2, pages: [] }, { en: [] }), ['docs-index.json has version 2, not 1'])
  })
})

describe('link lists', () => {
  const pages = Object.fromEntries(['en', 'ru', 'tg'].map(lang => [lang, new Map([['team/invite', { text: '[]{#pin}\n## Set a PIN\n' }]])]))
  const lists = files => Object.keys(files).map(name => join(content(files), name))

  it('checks every list and names the file of a missing page', () => {
    const [first, second] = lists({ 'a.json': '{"invite": "team/invite"}', 'b.json': '["team/gone"]' })
    const problems = appLinkProblems([first, second], pages)
    assert.deepEqual(problems.map(([where]) => where), Array(3).fill(`app link "team/gone" in ${second}`))
    assert.deepEqual(problems.map(([, message]) => message), ['no page in en', 'no page in ru', 'no page in tg'])
  })

  it('checks one list with its anchors', () => {
    const [good, bad] = lists({ 'good.json': '{"pin": "team/invite#pin", "heading": "team/invite#set-a-pin"}', 'bad.json': '["team/invite#no"]' })
    assert.deepEqual(appLinkProblems([good], pages), [])
    assert.equal(appLinkProblems([bad], pages)[0][1], 'no anchor #no in en')
  })

  it('fails on a list it cannot read or understand', () => {
    const [good, wrong] = lists({ 'good.json': '[]', 'wrong.json': '{"a": 1}' })
    assert.throws(() => appLinkProblems([good, `${good}.gone`], pages), /cannot read .*good\.json\.gone/)
    assert.throws(() => appLinkProblems([wrong], pages), /must be a JSON list or map of paths/)
  })

  it('is what the check command runs, once for each --app-links', () => {
    const [first, second] = lists({ 'a.json': '["no/such-page"]', 'b.json': '["nor/this-one"]' })
    const check = (...args) => spawnSync(process.execPath, [fileURLToPath(new URL('check.mjs', import.meta.url)), ...args], { encoding: 'utf8' })
    const both = check('--app-links', first, '--app-links', second)
    assert.equal(both.status, 1)
    assert.ok(both.stderr.includes(`app link "no/such-page" in ${first}`))
    assert.ok(both.stderr.includes(`app link "nor/this-one" in ${second}`))
    const gone = check('--app-links', first, '--app-links', `${second}.gone`)
    assert.equal(gone.status, 2)
    assert.match(gone.stderr, /cannot read/)
  })
})
