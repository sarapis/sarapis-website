import type { CollectionAfterChangeHook, Payload } from 'payload'

import { campaignConfig, confirmUrl, normalEmail, sendCampaignEmail } from '../lib/campaignEmail'

/**
 * The campaign's automatic emails (see src/lib/campaignEmail.ts for who gets
 * what, and the settings). Both hooks return at once and do their Resend work
 * in the background: a slow or failing Resend never delays or fails the form.
 * `doc` has been through field read access, so on an anonymous create the
 * private fields (email, contactName, …) are missing from it; the submitted
 * `data` still has them.
 *
 * ⚠ Both forms take anonymous POSTs, so `email` is whatever anyone typed.
 * Nothing here adds an address to the list (only the confirm link does), and
 * nothing here sends the same address more than one email per entry it
 * genuinely made: see `earlierEntries`.
 */

const DAY_MS = 24 * 60 * 60 * 1000

/**
 * Other entries in `collection` for this campaign whose email matches,
 * ignoring case (SQLite's `=` doesn't, and `Victim@` must not count as new).
 * `like` narrows in the database; the exact comparison is done here, since
 * `like` also matches substrings and treats `_`/`%` as wildcards.
 */
async function earlierEntries(
  payload: Payload,
  collection: 'campaign-signups' | 'campaign-endorsements',
  campaign: string,
  email: string,
  exceptId: number | string,
  since?: Date,
): Promise<number> {
  const want = normalEmail(email)
  const { docs } = await payload.find({
    collection,
    where: {
      and: [
        { email: { like: want } },
        { campaign: { equals: campaign } },
        { id: { not_equals: exceptId } },
        ...(since ? [{ createdAt: { greater_than: since.toISOString() } }] : []),
      ],
    },
    limit: 100,
    depth: 0,
    pagination: false,
    overrideAccess: true,
  })
  return docs.filter((d) => normalEmail((d as { email?: unknown }).email) === want).length
}

/**
 * campaign-signups: a "please confirm" email (double opt-in), at most one a
 * day per address. One from the endorse form gets none: the endorser's
 * thank-you carries the same link.
 */
export const campaignSignupEmails: CollectionAfterChangeHook = ({ data, doc, operation, req }) => {
  if (operation !== 'create') return doc
  const entry = { ...data, ...doc }
  const cfg = campaignConfig(entry.campaign)
  const email = typeof entry.email === 'string' ? entry.email.trim() : ''
  if (!cfg || !email) {
    if (entry.campaign) req.payload.logger.info(`Campaign signup ${doc.id} (${entry.campaign}): campaign email not configured.`)
    return doc
  }
  if (typeof entry.source === 'string' && entry.source.startsWith('/endorse')) return doc
  const { payload } = req

  void (async () => {
    const recent = await earlierEntries(payload, 'campaign-signups', cfg.campaign, email, doc.id, new Date(Date.now() - DAY_MS)).catch(
      (err) => {
        payload.logger.error(`Campaign signup ${doc.id}: duplicate check failed, not sending: ${err}`)
        return -1
      },
    )
    if (recent !== 0) return
    await sendCampaignEmail(payload, cfg, email, cfg.messages.confirm(confirmUrl(cfg.campaign, email)), `signup-${doc.id}-confirm`)
  })()

  return doc
}

/**
 * campaign-endorsements: a thank-you when one arrives (the first per address
 * and campaign only), and a note when it is published (the `published` box
 * going from unticked to ticked in the admin).
 */
export const campaignEndorsementEmails: CollectionAfterChangeHook = ({ data, doc, previousDoc, operation, req }) => {
  const entry = { ...data, ...doc }
  const justPublished = operation === 'update' && doc.published === true && previousDoc?.published !== true
  if (operation !== 'create' && !justPublished) return doc
  const cfg = campaignConfig(entry.campaign)
  if (!cfg) return doc
  const { payload } = req

  void (async () => {
    // An admin update can read every field; fall back to a full read if not.
    let full = entry
    if (!full.email && doc.id) {
      full = await payload
        .findByID({ collection: 'campaign-endorsements', id: doc.id, overrideAccess: true })
        .then((d) => ({ ...d, ...entry, email: d.email }))
        .catch(() => entry)
    }
    const email = typeof full.email === 'string' ? full.email.trim() : ''
    if (!email) return
    if (operation === 'create') {
      const earlier = await earlierEntries(payload, 'campaign-endorsements', cfg.campaign, email, doc.id).catch((err) => {
        payload.logger.error(`Campaign endorsement ${doc.id}: duplicate check failed, not sending: ${err}`)
        return -1
      })
      if (earlier !== 0) return
      const confirm = full.wantsUpdates === true ? confirmUrl(cfg.campaign, email) : undefined
      await sendCampaignEmail(payload, cfg, email, cfg.messages.endorsementThanks(full, confirm), `endorsement-${doc.id}-thanks`)
    } else {
      await sendCampaignEmail(payload, cfg, email, cfg.messages.endorsementLive(full), `endorsement-${doc.id}-live`)
    }
  })()

  return doc
}
