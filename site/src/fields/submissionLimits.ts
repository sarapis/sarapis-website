import type { EmailFieldValidation } from 'payload'
import { email as defaultEmailValidation } from 'payload/shared'

/**
 * Length limits for the collections anyone may POST to. Without them one script could fill the
 * database disk (and every nightly copy of it) with a few huge entries.
 */
export const MAX_SHORT = 200
export const MAX_URL = 500
export const MAX_LONG = 5000
/** The longest address SMTP can deliver to (RFC 5321). */
export const MAX_EMAIL = 254

/** Payload's own email check plus a length limit: email fields have no `maxLength` option. */
export const limitedEmail: EmailFieldValidation = (value, options) => {
  if (typeof value === 'string' && value.length > MAX_EMAIL) {
    return `Email addresses can be at most ${MAX_EMAIL} characters.`
  }
  return defaultEmailValidation(value, options)
}
