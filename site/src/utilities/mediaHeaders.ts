/** Types a browser opens as a document that can run script. */
const ACTIVE_DOCUMENT = /^(text\/html|application\/xhtml\+xml|image\/svg\+xml|(text|application)\/xml)\b/i

/**
 * Uploaded files are served from the same origin as /admin, so a file that runs script when opened
 * directly would act with a signed-in editor's session. Payload refuses .html uploads, but not .xml
 * (which can carry XHTML script), nor does it guard files already in the media folder. `sandbox`
 * gives such a file an opaque origin and no script; it still displays. `nosniff` stops a browser
 * from treating another type as HTML.
 */
export const safeMediaHeaders = ({ headers }: { headers: Headers }): Headers => {
  headers.set('X-Content-Type-Options', 'nosniff')
  if (ACTIVE_DOCUMENT.test(headers.get('Content-Type') || '')) {
    headers.set('Content-Security-Policy', "sandbox; script-src 'none'")
  }
  return headers
}
