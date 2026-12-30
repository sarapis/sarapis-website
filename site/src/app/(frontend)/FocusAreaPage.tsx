import React from 'react'
import Link from 'next/link'
import { getPayload } from 'payload'
import configPromise from '@payload-config'
import type { Page } from '@/payload-types'
import { RenderBlocks } from '@/blocks/RenderBlocks'
import { pageSections } from '@/utilities/pageSections'
import { CardImg } from './CardImg'
import { Copy } from './Copy'
import { ProjectCard, Thumb, type ProjectCardData } from './RdCards'
import { fmtMonthYear, monogram, postCardImage } from './rd'
import { cardFor, loadProjectMeta } from './rdData'

const FOCUS_AREAS = ['open-government', 'human-services', 'emergency-management', 'collaborative-economy']
export const isFocusArea = (slug: string) => FOCUS_AREAS.includes(slug)

const idOf = (r: any) => (r && typeof r === 'object' ? r.id : r)

/** Published projects filed under this focus area in /admin, most recently active first. */
async function areaProjects(slug: string) {
  const payload = await getPayload({ config: configPromise })
  const all = (await payload.find({ collection: 'projects', where: { published: { equals: true } }, depth: 1, pagination: false }))
    .docs as any[]
  const inArea = all.filter((p) => p.focusArea === slug)
  const ids = inArea.map((p) => p.id)
  // a subproject is already a tile on its parent's card
  const shown = inArea.filter((p) => !ids.includes(idOf(p.parent)))
  const kids = (p: any) => all.filter((k) => idOf(k.parent) === p.id)
  const meta = await loadProjectMeta(payload, [...new Set(shown.flatMap((p) => [p.id, ...kids(p).map((k) => k.id)]))])
  const last = (p: any) => [p, ...kids(p)].map((x) => meta.updated.get(x.id) ?? '').sort().at(-1) ?? ''
  return shown.sort((a, b) => last(b).localeCompare(last(a))).map((p) => cardFor(p, kids(p), meta))
}

/** The four "Work" pages: what we think, what we've built and what we've written. The words come from the CMS page. */
export async function FocusAreaPage({ page }: { page: Pick<Page, 'title' | 'slug' | 'hero' | 'layout'> }) {
  const payload = await getPayload({ config: configPromise })
  const { kicker, lead, intro, sections } = pageSections(page)
  const postIds = sections.flatMap((s) => (s.kind === 'posts' ? s.docs.map((d) => d.id) : []))
  const [projects, areas, posts] = await Promise.all([
    areaProjects(page.slug),
    payload.find({
      collection: 'pages',
      where: { slug: { in: FOCUS_AREAS }, _status: { equals: 'published' } },
      depth: 0,
      select: { slug: true, title: true },
    }),
    // a post inside a page's content comes without its date or hero image
    payload.find({ collection: 'posts', where: { id: { in: postIds }, _status: { equals: 'published' } }, depth: 1, pagination: false }),
  ])
  const postById = new Map((posts.docs as any[]).map((p) => [p.id, p]))
  const others = FOCUS_AREAS.filter((s) => s !== page.slug).flatMap((s) => areas.docs.filter((d) => d.slug === s))

  return (
    <div className="sds-page sds-project">
      <section className="sds-container rd-topic">
        <nav className="sds-crumb" aria-label="Breadcrumb">
          <Link href="/">← Home</Link>
          <span className="sds-crumb__sep">/</span>
          <span className="sds-crumb__here">{page.title}</span>
        </nav>
        <h1 className="rd-topic__title">{page.title}</h1>
        {kicker && <p className="sds-eyebrow rd-topic__intro">{kicker}</p>}
        {lead && <p className="rd-topic__lead">{lead}</p>}
        <Copy nodes={intro} className="rd-topic__intro" />
        <div className="rd-topic__actions">
          <a className="sds-button sds-button--primary sds-button--md" href="#contact">Let’s talk</a>
          <Link className="sds-button sds-button--outline sds-button--md" href="/services">Our services</Link>
        </div>
      </section>

      {projects.length > 0 && (
        <section className="sds-container rd-sec">
          <div className="rd-head">
            <h2 className="rd-h2">Projects</h2>
            <Link className="rd-meta rd-meta--link" href="/projects">All projects →</Link>
          </div>
          {projects.length > 2 ? (
            <div className="rd-grid3">
              {projects.map((p) => <ProjectCard key={p.id} p={p} />)}
            </div>
          ) : (
            <div className="rd-stackcol">
              {projects.map((p) => <ProjectRow key={p.id} p={p} />)}
            </div>
          )}
        </section>
      )}

      {sections.map((s, i) => (
        <section key={i} className="sds-container rd-sec">
          {s.kind === 'posts' && (
            <>
              <div className="rd-head">
                <h2 className="rd-h2">{s.heading}</h2>
                <Link className="rd-meta rd-meta--link" href="/posts">All posts →</Link>
              </div>
              <div className="rd-grid3">
                {s.docs.flatMap((d) => postById.get(d.id) ?? []).map((p) => <StoryCard key={p.id} p={p} />)}
              </div>
            </>
          )}
          {s.kind === 'text' && (
            <>
              {s.heading && (
                <div className="rd-head">
                  <h2 className="rd-h2">{s.heading}</h2>
                </div>
              )}
              <Copy nodes={s.body} className="rd-topic__body" />
            </>
          )}
          {s.kind === 'statement' && <p className="rd-statement">{s.text}</p>}
          {s.kind === 'cta' && (
            <div className="rd-glass rd-cta">
              <div>
                <h2 className="rd-cta__title">{s.heading}</h2>
                <Copy nodes={s.body} />
              </div>
              <a className="sds-button sds-button--primary sds-button--md" href="#contact">Let’s talk</a>
            </div>
          )}
          {s.kind === 'block' && <RenderBlocks blocks={[s.block]} />}
        </section>
      ))}

      {others.length > 0 && (
        <nav className="sds-container rd-sec rd-sec--tight" aria-label="Other focus areas">
          <div className="rd-filterrow">
            <span className="rd-label">More of our work</span>
            {others.map((d) => (
              <Link key={d.id} className="sds-chip" href={`/${d.slug}`}>{d.title}</Link>
            ))}
          </div>
        </nav>
      )}
    </div>
  )
}

/** A post with its whole image above its title: these are mostly wide screenshots, which a tall card would crop. */
function StoryCard({ p }: { p: any }) {
  const { img, focus } = postCardImage(p)
  return (
    <article className="rd-glass rd-lift rd-storycard">
      <Link className="rd-cardlink" href={`/posts/${p.slug}`} aria-label={p.title} />
      <div className="rd-storycard__img">
        <Thumb name={p.title} label={monogram(p.title)} />
        {img && <CardImg src={img} alt="" focus={focus} />}
      </div>
      <div className="rd-storycard__txt">
        <h3 className="rd-storycard__title">{p.title}</h3>
        <span className="rd-label">{fmtMonthYear(p.publishedAt)}</span>
      </div>
    </article>
  )
}

/** One or two projects would leave a row of tall cards mostly empty, so they get a full-width row each. */
function ProjectRow({ p }: { p: ProjectCardData }) {
  return (
    <article className="rd-glass rd-lift rd-projrow">
      <Link className="rd-cardlink" href={`/projects/${p.id}`} aria-label={`${p.name} — full profile`} />
      <div className="rd-projrow__img">
        <Thumb name={p.name} site={p.site} logo={p.logo} />
      </div>
      <div className="rd-projrow__txt">
        <h3 className="rd-cardtitle">{p.name}</h3>
        <div className="rd-cardregion">{p.region}</div>
        {p.summary && <p className="rd-projrow__sum">{p.summary}</p>}
      </div>
    </article>
  )
}
