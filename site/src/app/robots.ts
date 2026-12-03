import type { MetadataRoute } from 'next'

import { absoluteUrl } from '@/utilities/pageMeta'

/**
 * /robots.txt. next.sarapis.org is kept out of search by an X-Robots-Tag header in
 * nginx, not here: a Disallow would freeze existing index entries instead of removing them.
 */
export const dynamic = 'force-dynamic'

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: '*',
      // Share cards and uploaded media stay fetchable (Twitter's crawler obeys robots.txt).
      allow: ['/', '/next/og/', '/api/media/'],
      disallow: ['/admin', '/api/', '/next/', '/search'],
    },
    sitemap: absoluteUrl('/sitemap.xml'),
  }
}
