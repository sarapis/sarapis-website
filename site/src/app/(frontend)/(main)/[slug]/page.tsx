import type { Metadata } from 'next'

import { PayloadRedirects } from '@/components/PayloadRedirects'
import configPromise from '@payload-config'
import { getPayload, type RequiredDataFromCollectionSlug } from 'payload'
import { draftMode } from 'next/headers'
import React, { cache } from 'react'
import { homeStatic } from '@/endpoints/seed/home-static'

import { RenderBlocks } from '@/blocks/RenderBlocks'
import { RenderHero } from '@/heros/RenderHero'
import { generateMeta } from '@/utilities/generateMeta'
import { pageHeading } from '@/utilities/pageHeading'
import { pageSections } from '@/utilities/pageSections'
import PageClient from './page.client'
import { LivePreviewListener } from '@/components/LivePreviewListener'
import { Home } from '@/components/Home'
import { ContactPage } from '../../ContactPage'
import { FocusAreaPage, isFocusArea } from '../../FocusAreaPage'

// These pages show projects and posts, which can change without the page being saved.
export const revalidate = 3600

export async function generateStaticParams() {
  const payload = await getPayload({ config: configPromise })
  const pages = await payload.find({
    collection: 'pages',
    draft: false,
    limit: 1000,
    overrideAccess: false,
    pagination: false,
    select: {
      slug: true,
    },
  })

  // Slugs that have their own explicit route must not be pre-generated here, or
  // the prerendered [slug] output shadows the explicit route (e.g. /services).
  const RESERVED = new Set(['home', 'services', 'about', 'donate', 'privacy'])
  const params = pages.docs
    ?.filter((doc) => doc.slug && !RESERVED.has(doc.slug))
    .map(({ slug }) => {
      return { slug }
    })

  return params
}

type Args = {
  params: Promise<{
    slug?: string
  }>
}

export default async function Page({ params: paramsPromise }: Args) {
  const { isEnabled: draft } = await draftMode()
  const { slug = 'home' } = await paramsPromise
  // Decode to support slugs with special characters
  const decodedSlug = decodeURIComponent(slug)
  const url = '/' + decodedSlug

  // Custom designed homepage
  if (decodedSlug === 'home') {
    return (
      <>
        <PageClient />
        {draft && <LivePreviewListener />}
        <Home />
      </>
    )
  }

  let page: RequiredDataFromCollectionSlug<'pages'> | null

  page = await queryPageBySlug({
    slug: decodedSlug,
  })

  // Remove this code once your website is seeded
  if (!page && slug === 'home') {
    page = homeStatic
  }

  if (!page) {
    return <PayloadRedirects url={url} />
  }

  // The pages in the old site's main menu have their own layouts; the words still come from the CMS.
  if (isFocusArea(decodedSlug) || decodedSlug === 'contact') {
    return (
      <>
        <PageClient />
        <PayloadRedirects disableNotFound url={url} />
        {draft && <LivePreviewListener />}
        {decodedSlug === 'contact' ? <ContactPage page={page} /> : <FocusAreaPage page={page} />}
      </>
    )
  }

  const { hero } = page
  const { heading, layout } = pageHeading(page)

  return (
    <article className="pt-16 pb-24">
      <PageClient />
      {/* Allows redirects for valid pages too */}
      <PayloadRedirects disableNotFound url={url} />

      {draft && <LivePreviewListener />}

      <RenderHero {...hero} />
      {heading && (
        <div className="container">
          <h1 className="font-serif text-3xl md:text-5xl font-medium leading-[1.1] max-w-3xl">{heading}</h1>
        </div>
      )}
      <RenderBlocks blocks={layout} />
    </article>
  )
}

export async function generateMetadata({ params: paramsPromise }: Args): Promise<Metadata> {
  const { slug = 'home' } = await paramsPromise
  // Decode to support slugs with special characters
  const decodedSlug = decodeURIComponent(slug)
  const page = await queryPageBySlug({
    slug: decodedSlug,
  })

  // These pages open with a sentence that describes them; an editor's own SEO description still wins.
  if (page && !page.meta?.description && (isFocusArea(decodedSlug) || decodedSlug === 'contact')) {
    const { lead } = pageSections(page)
    if (lead) return generateMeta({ doc: { ...page, meta: { ...page.meta, description: lead } }, kind: 'page' })
  }

  return generateMeta({ doc: page, kind: 'page' })
}

const queryPageBySlug = cache(async ({ slug }: { slug: string }) => {
  const { isEnabled: draft } = await draftMode()

  const payload = await getPayload({ config: configPromise })

  const result = await payload.find({
    collection: 'pages',
    draft,
    limit: 1,
    pagination: false,
    overrideAccess: draft,
    where: {
      slug: {
        equals: slug,
      },
    },
  })

  return result.docs?.[0] || null
})
