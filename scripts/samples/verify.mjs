// Checks that a webhook message came from Partha. No package is needed.
//
// Pass the raw body, exactly as it arrived, before any JSON parsing. In Express:
//
//   app.post('/partha', express.raw({ type: 'application/json' }), (req, res) => {
//     if (!verify(req.body, req.headers, [process.env.WEBHOOK_SECRET])) return res.sendStatus(400)
//     res.sendStatus(204) // answer first, do the work later
//   })
import { createHmac, timingSafeEqual } from 'node:crypto'

const TOLERANCE_SECONDS = 300

export function verify(rawBody, headers, secrets, now = Date.now() / 1000) {
  if (!Buffer.isBuffer(rawBody) && typeof rawBody !== 'string') return false
  const header = {}
  for (const [name, value] of Object.entries(headers ?? {})) header[name.toLowerCase()] = value
  const id = header['webhook-id']
  const timestamp = header['webhook-timestamp']
  const signatures = header['webhook-signature']
  if (typeof id !== 'string' || typeof timestamp !== 'string' || typeof signatures !== 'string') return false

  // An old message that somebody sends again is refused.
  if (!/^\d{1,12}$/.test(timestamp) || !(Math.abs(now - Number(timestamp)) <= TOLERANCE_SECONDS)) return false

  for (const secret of secrets ?? []) {
    if (typeof secret !== 'string' || !secret.startsWith('whsec_')) continue
    const key = Buffer.from(secret.slice('whsec_'.length), 'base64')
    if (key.length < 24) continue
    const digest = createHmac('sha256', key).update(`${id}.${timestamp}.`).update(rawBody).digest('base64')
    const expected = Buffer.from(`v1,${digest}`)
    // While you replace a secret, the header holds two signatures separated by a space.
    for (const signature of signatures.split(' ')) {
      const given = Buffer.from(signature)
      if (given.length === expected.length && timingSafeEqual(given, expected)) return true
    }
  }
  return false
}
