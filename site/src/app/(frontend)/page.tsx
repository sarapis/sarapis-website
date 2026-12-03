import React from 'react'
import { getPayload } from 'payload'
import { cachedQuery } from '@/utilities/cachedQuery'
import configPromise from '@payload-config'
import type { Metadata } from 'next'
import Link from 'next/link'
import { RdShell } from './RdShell'
import { ProjectsView } from './ProjectsView'
import { PostsSection, type PostCard } from './PostsSection'
import { Carousel } from './Carousel'
import { CaseStudyCard, caseStudySlug } from './RdCards'
import { fmtMonthYear, mediaUrl } from './rd'
import { absoluteUrl, ogCard, pageMeta, SITE_DESCRIPTION } from '@/utilities/pageMeta'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = pageMeta({ path: '/', image: ogCard('site', 'home') })

// Structured data for search engines (schema.org). Only facts the site states elsewhere.
const ORG_JSONLD = {
  '@context': 'https://schema.org',
  '@type': 'NGO',
  name: 'Sarapis Foundation',
  alternateName: 'Sarapis',
  url: absoluteUrl('/'),
  logo: absoluteUrl('/sarapis-logo.png'),
  description: SITE_DESCRIPTION,
  foundingDate: '2010',
  nonprofitStatus: 'Nonprofit501c3',
  areaServed: 'New York City',
  sameAs: ['https://github.com/sarapis', 'https://www.facebook.com/sarapisorg'],
}

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ region?: string }>
}) {
  const sp = await searchParams
  const region = sp.region === 'global' ? 'global' : sp.region === 'nyc' ? 'nyc' : 'all'

  const payload = await getPayload({ config: configPromise })

  // Cached (see cachedQuery): every anonymous request used to re-run all of these.
  const { homepage, postsRes, casePosts } = await cachedQuery('home', async () => {
    const homepage = (await payload.findGlobal({ slug: 'homepage' })) as any
    const caseStudies: any[] = Array.isArray(homepage?.caseStudies) ? homepage.caseStudies : []
    const caseSlugs = caseStudies
      .map((c) => String(c.href || '').match(/^\/posts\/([^/?#]+)/)?.[1])
      .filter(Boolean) as string[]

    const [postsRes, casePosts] = await Promise.all([
      payload.find({
        collection: 'posts',
        where: { _status: { equals: 'published' } },
        sort: '-publishedAt',
        limit: 12,
        depth: 1,
      }),
      caseSlugs.length
        ? payload.find({
            collection: 'posts',
            where: { slug: { in: caseSlugs }, _status: { equals: 'published' } },
            limit: 12,
            depth: 1,
          })
        : Promise.resolve({ docs: [] as any[] }),
    ])
    return { homepage, postsRes, casePosts }
  })
  const caseStudies: any[] = Array.isArray(homepage?.caseStudies) ? homepage.caseStudies : []

  const hero = homepage?.hero || {}
  const services: any[] = Array.isArray(homepage?.services) ? homepage.services : []
  const facts: any[] = Array.isArray(homepage?.about?.facts) ? homepage.about.facts : []
  const aboutParas: any[] = Array.isArray(homepage?.about?.paragraphs)
    ? homepage.about.paragraphs
    : []

  // ---- Recent posts (carousel + topic filter) ----
  const catOf = (p: any) =>
    Array.isArray(p.categories) && p.categories[0] && typeof p.categories[0] === 'object'
      ? p.categories[0].title
      : 'Sarapis'
  const postCards: PostCard[] = (postsRes.docs as any[]).map((p) => ({
    id: p.id,
    slug: p.slug,
    title: p.title,
    cat: catOf(p),
    date: fmtMonthYear(p.publishedAt),
    img: mediaUrl(p.heroImage) || mediaUrl(p.meta?.image),
  }))
  const cats = [...new Set(postCards.map((p) => p.cat))].slice(0, 6)

  // ---- Case studies: link, image (from the post they point to) and service ----
  const postBySlug = new Map((casePosts.docs as any[]).map((p) => [p.slug, p]))
  const serviceTitle = new Map(services.map((s) => [s.slug, s.title]))

  return (
    <RdShell home>
      <script
        type="application/ld+json"
        // A fixed object of our own values, serialized: nothing user-supplied.
        dangerouslySetInnerHTML={{ __html: JSON.stringify(ORG_JSONLD).replace(/</g, '\\u003c') }}
      />
      {/* Hero: a sticky statement that shrinks away as the project mosaic slides over it */}
      <div className="rd-herowrap">
        <section className="rd-hero" aria-labelledby="rd-hero-title">
          <div className="rd-hero__inner">
            {hero.eyebrow && <p className="sds-eyebrow">{hero.eyebrow}</p>}
            <h1 id="rd-hero-title" className="rd-hero__title">
              {hero.title || 'Open Source Good'}
            </h1>
            <div className="rd-hero__body">
              {hero.lead && <p className="rd-hero__lead">{hero.lead}</p>}
              <div className="rd-hero__actions">
                <a
                  className="sds-button sds-button--primary sds-button--md"
                  href={hero.primaryCtaHref || '#contact'}
                >
                  {hero.primaryCtaLabel || 'Let’s talk'}
                </a>
                <a
                  className="sds-button sds-button--outline sds-button--md"
                  href={hero.secondaryCtaHref || '/about'}
                >
                  {hero.secondaryCtaLabel || 'About Us'}
                </a>
              </div>
            </div>
          </div>
        </section>
      </div>

      <div className="rd-lift-wrap">
        {/* Projects mosaic */}
        <ProjectsView
          basePath="/"
          anchor="#projects"
          region={region}
          restrictActive
          featuredIds={(Array.isArray(homepage?.activeProjects) ? homepage.activeProjects : []).map(
            (p: any) => (p && typeof p === 'object' ? p.id : p),
          )}
          heading="Active projects"
          metaSlot={
            <Link className="rd-meta rd-meta--link rd-chipmeta" href="/projects">
              All projects →
            </Link>
          }
        />

        {/* Recent posts */}
        {postCards.length > 0 && <PostsSection posts={postCards} cats={cats} />}

        {/* Services + case studies */}
        {services.length > 0 && (
          <section id="services" className="sds-container rd-sec">
            <div className="rd-head">
              <h2 className="rd-h2">Services</h2>
              <Link className="rd-meta rd-meta--link" href="/services">
                All services →
              </Link>
            </div>
            <div className="rd-services">
              {services.map((s, i) => (
                <div key={s.id || i} className="rd-services__row">
                  <span className="rd-services__num">
                    {s.number || String(i + 1).padStart(2, '0')}
                  </span>
                  <span className="rd-services__title">{s.title}</span>
                  <span className="rd-services__blurb">{s.blurb}</span>
                </div>
              ))}
            </div>
            {caseStudies.length > 0 && (
              <div className="rd-cases">
                <Carousel
                  headClassName="rd-subhead"
                  head={<div className="rd-label">Case studies · {caseStudies.length}</div>}
                  arrows={caseStudies.length > 3}
                >
                  {caseStudies.map((c, i) => (
                    <CaseStudyCard
                      key={c.id || i}
                      c={c}
                      post={caseStudySlug(c) ? postBySlug.get(caseStudySlug(c)!) : null}
                      serviceTitle={c.service ? serviceTitle.get(c.service) : null}
                    />
                  ))}
                </Carousel>
              </div>
            )}
          </section>
        )}

        {/* About (the board of directors lives on /about) */}
        {(homepage?.about?.lede || aboutParas.length > 0) && (
          <section id="about" className="sds-container rd-sec">
            <div className="rd-head">
              <h2 className="rd-h2">About</h2>
              <Link className="rd-meta rd-meta--link" href="/about">
                Full story &amp; board →
              </Link>
            </div>
            <div className="rd-about">
              <div>
                {homepage?.about?.lede && (
                  <p className="rd-about__lede rd-rise">{homepage.about.lede}</p>
                )}
                {aboutParas.map((para, i) => (
                  <p key={i} className="rd-about__body">
                    {para.text}
                  </p>
                ))}
              </div>
              <div className="rd-glass rd-lift rd-facts">
                {facts.length > 0 && (
                  <div className="rd-facts__rows">
                    {facts.map((f, i) => (
                      <div key={i} className="rd-facts__row">
                        <span className="rd-facts__k">{f.key}</span>
                        <span className="rd-facts__v">{f.value}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </section>
        )}

        <div style={{ height: 64 }} />
      </div>
    </RdShell>
  )
}
