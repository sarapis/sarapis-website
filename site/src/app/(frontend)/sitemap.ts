import type { MetadataRoute } from 'next'
import configPromise from '@payload-config'
import { getPayload } from 'payload'

import { cachedQuery } from '@/utilities/cachedQuery'
import { absoluteUrl } from '@/utilities/pageMeta'

/**
 * /sitemap.xml: every public, published page, for Google Search Console.
 * Submit it once per property; it lists absolute URLs on NEXT_PUBLIC_SERVER_URL.
 */
export const dynamic = 'force-dynamic'

// CMS pages that are real routes of their own, or WordPress leftovers with nothing to find.
const SKIP_PAGES = new Set([
  'home',
  'about',
  'services',
  'donate',
  'privacy',
  'blog', // redirects to /posts
  'stripe-checkout-result',
  'subscription-confirmation',
  'thank-you-1',
  'dc-next-test',
  // Redirected to /contact (redirects.ts).
  'business',
  'media',
  'involved',
])

type Entry = { path: string; updatedAt?: string | null }

async function load(): Promise<Entry[]> {
  const payload = await getPayload({ config: configPromise })
  const common = { depth: 0, limit: 5000, pagination: false, overrideAccess: false } as const
  const [projects, posts, pages, knowledge] = await Promise.all([
    payload.find({
      collection: 'projects',
      ...common,
      where: { published: { equals: true } },
      select: { updatedAt: true },
    }),
    payload.find({
      collection: 'posts',
      ...common,
      draft: false,
      where: { _status: { equals: 'published' } },
      select: { slug: true, updatedAt: true },
    }),
    payload.find({
      collection: 'pages',
      ...common,
      draft: false,
      where: { _status: { equals: 'published' } },
      select: { slug: true, updatedAt: true },
    }),
    payload.find({
      collection: 'knowledge-items',
      ...common,
      where: { published: { equals: true } },
      select: { updatedAt: true },
    }),
  ])
  return [
    ...projects.docs.map((d: any) => ({ path: `/projects/${d.id}`, updatedAt: d.updatedAt })),
    ...posts.docs
      .filter((d: any) => d.slug)
      .map((d: any) => ({ path: `/posts/${d.slug}`, updatedAt: d.updatedAt })),
    ...pages.docs
      .filter((d: any) => d.slug && !SKIP_PAGES.has(d.slug))
      .map((d: any) => ({ path: `/${d.slug}`, updatedAt: d.updatedAt })),
    ...knowledge.docs.map((d: any) => ({ path: `/knowledge/${d.id}`, updatedAt: d.updatedAt })),
  ]
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const entries = await cachedQuery('sitemap', load, 3600)
  const top: MetadataRoute.Sitemap = [
    { url: absoluteUrl('/'), changeFrequency: 'weekly', priority: 1 },
    ...['/projects', '/posts', '/about', '/services', '/donate', '/privacy'].map((p) => ({
      url: absoluteUrl(p),
      changeFrequency: 'weekly' as const,
      priority: 0.8,
    })),
  ]
  return [
    ...top,
    ...entries.map((e) => ({ url: absoluteUrl(e.path), lastModified: e.updatedAt || undefined })),
  ]
}
