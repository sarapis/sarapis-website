/**
 * Double opt-in for the campaign mailing list (src/lib/campaignEmail.ts).
 *
 *   GET  /api/campaign-confirm?c=<campaign>&e=<email>&t=<token>  a page with a "Confirm" button
 *   POST /api/campaign-confirm?c=…&e=…&t=…                       adds the address to the list
 *
 * The link arrives in the "please confirm" email (or an endorser's thank-you).
 * For a campaign with its own confirm page (`CONFIRM_PAGES` in
 * lib/campaignEmail.ts, e.g. https://ospo.nyc/confirm) the link opens that
 * page, whose button POSTs here from the browser (CORS); the GET page below
 * serves the other campaigns and every link sent before 2026-12-02.
 * Either way, `t` is an HMAC of the campaign and the address (`confirmToken`), so only
 * someone reading that inbox can present it. GET changes nothing, because mail
 * scanners and link previews open links on their own; the button POSTs.
 *
 * A confirmed address goes on the campaign's Resend list and gets the welcome.
 * Confirming again is harmless: the list calls are safe to repeat, and only the
 * address's owner can trigger a second welcome.
 */
import { createHash } from 'node:crypto'
import type { Endpoint, PayloadRequest } from 'payload'

import { addToList, campaignConfig, escapeHtml, sendCampaignEmail, verifyConfirmToken } from '../lib/campaignEmail'

const page = (status: number, title: string, body: string) =>
  new Response(
    `<!doctype html><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1">` +
      `<meta name=robots content="noindex"><title>${title}</title>` +
      `<body style="font:16px/1.5 system-ui,sans-serif;max-width:38rem;margin:15vh auto;padding:0 1rem">` +
      `<h1 style="font-size:1.4rem">${title}</h1>${body}</body>`,
    {
      status,
      headers: {
        'Content-Type': 'text/html; charset=utf-8',
        'Cache-Control': 'no-store',
        'Referrer-Policy': 'no-referrer',
        'X-Robots-Tag': 'noindex',
      },
    },
  )

/** The request's campaign settings and address, or null when the link is bad. */
function parse(req: PayloadRequest) {
  const url = new URL(req.url || '', 'http://local')
  const campaign = url.searchParams.get('c') || ''
  const email = url.searchParams.get('e') || ''
  const token = url.searchParams.get('t') || ''
  const cfg = campaignConfig(campaign)
  if (!cfg || !/^[^@\s]+@[^@\s]+$/.test(email) || !verifyConfirmToken(campaign, email, token)) return null
  return { cfg, email, query: url.search }
}

const badLink = () =>
  page(400, 'This link does not work', '<p>It may have been cut short by your email program. Try copying the whole link from the email.</p>')

export const campaignConfirmPageEndpoint: Endpoint = {
  path: '/campaign-confirm',
  method: 'get',
  handler: async (req) => {
    const link = parse(req)
    if (!link) return badLink()
    return page(
      200,
      'Confirm your email',
      `<p>Get campaign updates at <strong>${escapeHtml(link.email)}</strong>?</p>` +
        `<form method="post" action="/api/campaign-confirm${escapeHtml(link.query)}">` +
        `<button type="submit" style="font:inherit;padding:.5rem 1.2rem;cursor:pointer">Confirm</button></form>`,
    )
  },
}

export const campaignConfirmEndpoint: Endpoint = {
  path: '/campaign-confirm',
  method: 'post',
  handler: async (req) => {
    const link = parse(req)
    if (!link) return badLink()
    const { cfg, email } = link
    await addToList(req.payload, cfg, email)
    const who = createHash('sha256').update(email).digest('hex').slice(0, 32)
    await sendCampaignEmail(req.payload, cfg, email, cfg.messages.welcome(), `confirm-${cfg.key}-${who}-welcome`)
    req.payload.logger.info(`Campaign confirm: an address confirmed for ${cfg.campaign}.`)
    return page(200, 'You are on the list', '<p>Thank you. We will write occasionally, when there is news or a way to help.</p>')
  },
}
