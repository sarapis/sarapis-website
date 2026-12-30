import type { FieldAccess } from 'payload'

/**
 * FIELD-level read rule for what an activity event says about a repo's work (title,
 * summary, note, links): anonymous reads see it only when the repo is public on GitHub.
 * An event whose repo is private, or not known to be public, reaches the public as a kind
 * and a date.
 *
 * As in publicUnlessHidden, there is no document when Payload checks a `where` query:
 * answering false there stops an anonymous request finding a hidden title by filtering.
 */
export const publicRepoOnly: FieldAccess = ({ req: { user }, doc, siblingData }) => {
  if (user) return true
  const event = siblingData ?? doc
  return event?.repoPublic === true
}
