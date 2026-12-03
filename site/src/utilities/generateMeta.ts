import type { Metadata } from 'next'

import type { Media, Page, Post, Config } from '../payload-types'

import { excerptFromRichText, ogCard, pageMeta } from './pageMeta'

/** The editor's SEO image (its 1200×630 `og` size when there is one), as a root-relative URL. */
const editorImage = (image?: Media | Config['db']['defaultIDType'] | null): string | null => {
  if (image && typeof image === 'object' && 'url' in image)
    return image.sizes?.og?.url || image.url || null
  return null
}

/** Metadata for a Post or CMS Page: the editor's SEO fields, else the title and a generated card. */
export const generateMeta = async (args: {
  doc: Partial<Page> | Partial<Post> | null
  kind: 'post' | 'page'
}): Promise<Metadata> => {
  const { doc, kind } = args
  const slug = typeof doc?.slug === 'string' ? doc.slug : ''
  if (!doc || !slug) return { title: 'Sarapis', robots: { index: false } }
  const path = kind === 'post' ? `/posts/${slug}` : slug === 'home' ? '/' : `/${slug}`

  return pageMeta({
    // Older SEO titles were saved with the suffix; pageMeta adds it.
    title:
      (doc.meta?.title || doc.title || '').replace(/\s*[|·–—-]\s*Sarapis\s*$/i, '') || undefined,
    description:
      doc.meta?.description ||
      excerptFromRichText(
        kind === 'post' ? (doc as Partial<Post>).content : (doc as Partial<Page>).hero?.richText,
      ),
    path,
    image: editorImage(doc.meta?.image) || ogCard(kind, slug),
    type: kind === 'post' ? 'article' : 'website',
    publishedTime: kind === 'post' ? (doc as Partial<Post>).publishedAt : null,
  })
}
