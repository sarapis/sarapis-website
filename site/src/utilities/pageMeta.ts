import type { Metadata } from 'next'

import { getServerSideURL } from './getURL'

export const SITE_NAME = 'Sarapis'
export const SITE_TAGLINE = 'Free, libre & open source for nonprofits and the public sector'
export const SITE_DESCRIPTION =
  'Open source offers abundance. We use its methods, technologies, culture and spirit to deliver solutions for people in New York City and beyond.'

/** The share card for a path: /next/og/<kind>/<key> (next/og/[kind]/[key]/route.tsx). */
export const ogCard = (
  kind: 'site' | 'project' | 'post' | 'knowledge' | 'page',
  key: string | number,
) => `/next/og/${kind}/${encodeURIComponent(String(key))}`

/**
 * Everything a page needs to look right when shared and when crawled: title,
 * description, canonical URL, Open Graph and Twitter cards.
 *
 * Next REPLACES a parent's `openGraph` / `twitter` objects rather than merging
 * them, so a page that sets only `title` and `description` would share the root
 * layout's card. Every public page goes through this helper so its own title,
 * description and image reach the share card.
 *
 * Relative URLs resolve against `metadataBase` (NEXT_PUBLIC_SERVER_URL), so the
 * same build produces sarapis.org URLs once the image is built for that host.
 */
export function pageMeta({
  title,
  description,
  path,
  image,
  type = 'website',
  noindex = false,
  publishedTime,
}: {
  /** Without the " · Sarapis" suffix; omit for the home page. */
  title?: string
  description?: string | null
  /** The canonical path, e.g. "/projects/5". */
  path: string
  /** An absolute or root-relative image URL (1200×630). Defaults to the site card. */
  image?: string | null
  type?: 'website' | 'article'
  noindex?: boolean
  publishedTime?: string | null
}): Metadata {
  const full = title ? `${title} · ${SITE_NAME}` : `${SITE_NAME} — ${SITE_TAGLINE}`
  const desc = (description || SITE_DESCRIPTION).trim()
  const img = image || ogCard('site', 'home')
  const images = [{ url: img, width: 1200, height: 630, alt: title || SITE_NAME }]
  return {
    title: full,
    description: desc,
    alternates: { canonical: path },
    openGraph: {
      type,
      siteName: SITE_NAME,
      locale: 'en_US',
      title: title || SITE_NAME,
      description: desc,
      url: path,
      images,
      ...(type === 'article' && publishedTime ? { publishedTime } : {}),
    },
    twitter: {
      card: 'summary_large_image',
      title: title || SITE_NAME,
      description: desc,
      images: [img],
    },
    ...(noindex ? { robots: { index: false, follow: true } } : {}),
  }
}

/** An absolute URL on this site (for JSON-LD, which has no metadataBase). */
export const absoluteUrl = (path: string) => new URL(path, getServerSideURL()).toString()

/**
 * A share description from Lexical rich text: the opening paragraphs as plain text,
 * cut at a sentence (or word) near `max`. For posts saved without an SEO description.
 */
export function excerptFromRichText(rich: unknown, max = 200): string | null {
  const parts: string[] = []
  let len = 0
  const walk = (node: any) => {
    if (!node || len > max * 1.5) return
    if (node.type === 'text' && typeof node.text === 'string') {
      parts.push(node.text)
      len += node.text.length
    }
    if (Array.isArray(node.children)) {
      for (const c of node.children) walk(c)
      if (['paragraph', 'heading', 'quote', 'listitem'].includes(node.type)) parts.push(' ')
    }
  }
  walk((rich as any)?.root)
  const t = parts.join('').replace(/\s+/g, ' ').trim()
  if (!t) return null
  if (t.length <= max) return t
  const stop = t.slice(0, max).lastIndexOf('. ')
  if (stop > max / 2) return t.slice(0, stop + 1)
  return t.slice(0, max - 1).replace(/\s+\S*$/, '') + '…'
}
