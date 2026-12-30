import { getPayload, Payload } from 'payload'
import config from '@/payload.config'
import { REST_GET } from '@payloadcms/next/routes'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import { safeMediaHeaders } from '@/utilities/mediaHeaders'
import { pageHeading } from '@/utilities/pageHeading'

let payload: Payload
const long = (n: number) => 'x'.repeat(n)
const submit = (collection: any, data: any) => payload.create({ collection, data, overrideAccess: false })

async function cleanup() {
  await payload.delete({ collection: 'media', where: { filename: { like: 'pre-launch-test' } }, overrideAccess: true })
  await payload.delete({ collection: 'contact-submissions', where: { email: { equals: 'limits@example.com' } }, overrideAccess: true })
}

beforeAll(async () => {
  payload = await getPayload({ config: await config })
  await cleanup()
})
afterAll(cleanup)

describe('public forms refuse oversized entries', () => {
  const endorsement = { name: 'A', email: 'limits@example.com', kind: 'individual' }
  it.each([
    ['name', 201], ['title', 201], ['organization', 201], ['website', 501], ['contactName', 201], ['campaign', 201], ['activity', 5001],
  ])('campaign-endorsements.%s', async (field, n) => {
    await expect(submit('campaign-endorsements', { ...endorsement, [field]: long(n) })).rejects.toThrow(/invalid/i)
  })
  it.each([
    ['campaign-endorsements', { name: 'A', kind: 'individual' }],
    ['campaign-signups', { campaign: 'x' }],
    ['contact-submissions', { name: 'A', message: 'hi' }],
    ['email-signups', {}],
  ])('%s.email', async (collection, data) => {
    await expect(submit(collection, { ...data, email: `${long(250)}@example.com` })).rejects.toThrow(/invalid/i)
    await expect(submit(collection, { ...data, email: 'not an address' })).rejects.toThrow(/invalid/i)
  })
  it('still accepts a normal message', async () => {
    const doc = await submit('contact-submissions', { name: 'A', email: 'limits@example.com', message: 'hi' })
    expect(doc.id).toBeTruthy()
  })
})

describe('uploaded files', () => {
  const upload = (name: string, mimetype: string, body: string) => {
    const data = Buffer.from(body)
    return payload.create({ collection: 'media', data: { alt: 't' } as any, file: { data, mimetype, name, size: data.length }, overrideAccess: true })
  }
  const open = (filename: string) =>
    REST_GET(config)(new Request(`http://localhost:3000/api/media/file/${filename}`), {
      params: Promise.resolve({ slug: ['media', 'file', filename] }),
    })

  it('refuses an HTML upload', async () => {
    await expect(upload('pre-launch-test.html', 'text/html', '<!doctype html><p>hi')).rejects.toThrow(/invalid/i)
  })
  it('serves an XML file sandboxed, so script inside it cannot run', async () => {
    const m = await upload('pre-launch-test.xml', 'application/xml', '<?xml version="1.0"?><html xmlns="http://www.w3.org/1999/xhtml"><script>alert(1)</script></html>')
    const res = await open(m.filename!)
    expect(res.status).toBe(200)
    expect(res.headers.get('content-type')).toMatch(/xml/)
    expect(res.headers.get('content-security-policy')).toMatch(/^sandbox/)
    expect(res.headers.get('x-content-type-options')).toBe('nosniff')
    await res.arrayBuffer()
  })
  it('sandboxes HTML already in the media folder', () => {
    const headers = safeMediaHeaders({ headers: new Headers({ 'Content-Type': 'text/html; charset=utf-8' }) })
    expect(headers.get('content-security-policy')).toMatch(/^sandbox/)
  })
  it('leaves other files alone', async () => {
    const m = await upload('pre-launch-test.txt', 'text/plain', 'plain')
    const res = await open(m.filename!)
    expect(res.status).toBe(200)
    expect(res.headers.get('content-security-policy')).toBeNull()
    await res.arrayBuffer()
  })
})

describe('pageHeading', () => {
  const p = (t: string, type = 'paragraph', tag?: string) => ({ type, tag, version: 1, children: [{ type: 'text', text: t, version: 1 }] })
  const page = (...children: any[]) =>
    ({ title: 'Open Government', hero: { type: 'lowImpact' }, layout: [{ blockType: 'content', columns: [{ size: 'full', richText: { root: { type: 'root', children } } }] }] }) as any
  const body = (r: any) => r.layout[0].columns[0].richText.root.children.length

  it('uses the title when the body has no h1', () => {
    const r = pageHeading(page(p('Intro'), p('More')))
    expect(r.heading).toBe('Open Government')
    expect(body(r)).toBe(2)
  })
  it('drops a first line that repeats the title', () => {
    expect(body(pageHeading(page(p('Open  Government '), p('More'))))).toBe(1)
    expect(body(pageHeading(page(p('open government', 'heading', 'h2'), p('More'))))).toBe(1)
  })
  it('leaves a page with its own h1 alone', () => {
    const r = pageHeading(page(p('Open Government'), p('Own', 'heading', 'h1')))
    expect(r.heading).toBeNull()
    expect(body(r)).toBe(2)
  })
  it('copes with an empty layout', () => {
    expect(pageHeading({ title: 'T', hero: { type: 'none' }, layout: [] } as any)).toEqual({ heading: 'T', layout: [] })
  })
})
