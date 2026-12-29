// The release gate for this repo. Run it on a clean, pushed tree before a merge to main:
//
//   node scripts/gate.mjs            the full list
//   node scripts/gate.mjs --urgent   the short list, only when the owner says "urgent"
//
// It posts a `local-gate` commit status; the deploy workflow refuses to run without it.
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { capture, parseArgs, runGate, sh } from './gate-core.mjs'

const APP_LINKS = '../partha-js/src/layers/base/app/docs-links.json'
// The backend repo keeps the list of docs paths the Partha assistant links to. It is found by name in that checkout.
const SOURCE = process.env.PARTHA_DIR || '../partha'
const ASSISTANT_LINKS = '*screenaction/docs-links.json'
const TF_ROOT = 'infrastructure/terraform'
const TF_PROD = 'infrastructure/terraform/gcp/prod'

const { urgent } = parseArgs(process.argv)

function assistantLinks() {
  const hint = 'clone partha next to this repo or set PARTHA_DIR'
  if (!existsSync(SOURCE)) throw new Error(`${SOURCE} not found; ${hint}`)
  const found = capture('git', ['-C', SOURCE, 'ls-files', ASSISTANT_LINKS]).split(/\r?\n/).filter(Boolean)
  if (found.length !== 1) throw new Error(`expected one ${ASSISTANT_LINKS} in ${SOURCE}, found ${found.length}; ${hint}`)
  return join(SOURCE, found[0])
}

const steps = [
  { name: 'install', run: () => sh('pnpm', ['install', '--frozen-lockfile']) },
  urgent
    ? { name: 'check', run: () => sh('pnpm', ['check']) }
    : {
        name: 'check --build --app-links',
        run: () => {
          // Both link lists are part of the check; a missing file is a failure, never a skip.
          if (!existsSync(APP_LINKS)) throw new Error(`${APP_LINKS} not found; clone partha-js next to this repo`)
          sh('pnpm', ['check', '--build', '--app-links', APP_LINKS, '--app-links', assistantLinks()])
        },
      },
  { name: 'script tests', run: () => sh('node', ['--test', 'scripts/']) },
  // The full run also compares with the source repo (../partha or PARTHA_DIR); a missing checkout is a failure.
  { name: 'api reference', run: () => sh('node', ['scripts/api-reference.mjs', '--check', ...(urgent ? [] : ['--source'])]) },
  { name: 'public words', run: () => sh('node', ['scripts/public-words.mjs']) },
  { name: 'terraform fmt', run: () => sh('terraform', ['fmt', '-check', '-recursive', TF_ROOT]) },
]

if (!urgent) {
  steps.push(
    { name: 'terraform init', run: () => sh('terraform', [`-chdir=${TF_PROD}`, 'init', '-backend=false', '-input=false', '-lockfile=readonly']) },
    { name: 'terraform validate', run: () => sh('terraform', [`-chdir=${TF_PROD}`, 'validate']) },
  )
}

await runGate({ steps, urgent })
