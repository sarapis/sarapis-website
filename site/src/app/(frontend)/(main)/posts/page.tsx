import React from 'react'
import Link from 'next/link'
import { cachedQuery } from '@/utilities/cachedQuery'
import { getPayload } from 'payload'
import type { Where } from 'payload'
import configPromise from '@payload-config'
import type { Metadata } from 'next'
import '../../home.css'
import { ogCard, pageMeta } from '@/utilities/pageMeta'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = pageMeta({
  title: 'Posts',
  description:
    'Perspectives, project news, artifacts and software releases from our open-source work.',
  path: '/posts',
  image: ogCard('site', 'posts'),
})

const PER = 20

// Display order + labels for the type filter. Only types with content show a chip.
const TYPES: { key: string; label: string }[] = [
  { key: 'perspective', label: 'Perspective' },
  { key: 'news', label: 'News & Updates' },
  { key: 'knowledge', label: 'Artifacts' },
  { key: 'release', label: 'Release' },
  { key: 'repo', label: 'New Repository' },
]
const TYPE_LABEL: Record<string, string> = Object.fromEntries(TYPES.map((t) => [t.key, t.label]))
/** Feed entries that crowd out our own writing: listed only when their type is picked. */
const ON_REQUEST = new Set(['release', 'repo'])
const dotClass: Record<string, string> = {
  perspective: 'release', news: 'release', knowledge: 'repo', release: 'release', repo: 'repo',
}

const fmtFull = (d?: string | null) =>
  d ? new Date(d).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' }) : ''

type Item = {
  key: string
  type: string
  title: string
  date: string | null
  href: string | null
  external: boolean
  meta: string
  tags?: string[]
  /** ids of the projects it belongs to */
  projects: number[]
}

const relId = (v: any): number | null => {
  const id = v && typeof v === 'object' ? v.id : v
  return typeof id === 'number' ? id : null
}

export default async function PostsPage({
  searchParams,
}: {
  searchParams: Promise<{ type?: string; page?: string; tag?: string; project?: string }>
}) {
  const sp = await searchParams
  const activeType = sp.type && TYPE_LABEL[sp.type] ? sp.type : null
  const activeTag = sp.tag ? String(sp.tag).toLowerCase() : null
  const page = Math.max(1, Number(sp.page) || 1)
  let activeTagLabel = activeTag

  const payload = await getPayload({ config: configPromise })

  // One cached feed for every tag/page combination (see cachedQuery): filtering and
  // paging happen below, in memory.
  // Commits and pull requests are not shown here (they stay on each project's page), so only
  // releases and new repositories are fetched from the activity feed.
  const [postsRes, knowledgeRes, eventsRes, projectsRes, reposRes] = await cachedQuery('posts-feed', () =>
    Promise.all([
      payload.find({ collection: 'posts', where: { _status: { equals: 'published' } }, sort: '-publishedAt', limit: 300, depth: 1 }),
      payload.find({ collection: 'knowledge-items', where: { published: { equals: true } }, sort: '-date', limit: 300, depth: 0 }),
      payload.find({
        collection: 'activity-events',
        where: { published: { equals: true }, kind: { in: ['release', 'repo'] }, repoPublic: { equals: true } } as Where,
        sort: '-occurredAt',
        limit: 500,
        depth: 0,
      }),
      payload.find({ collection: 'projects', where: { published: { equals: true } }, sort: 'name', limit: 200, depth: 0, pagination: false }),
      payload.find({ collection: 'repos', limit: 2000, depth: 0, pagination: false }),
    ]),
  )

  // Projects (published only) and their descendants, so picking a flagship also shows its subprojects.
  const projects = projectsRes.docs as any[]
  const projectById = new Map(projects.map((p) => [p.id as number, p]))
  const kidsOf = new Map<number, number[]>()
  for (const p of projects) {
    const par = relId(p.parent)
    if (par != null && projectById.has(par)) kidsOf.set(par, [...(kidsOf.get(par) || []), p.id])
  }
  const withDescendants = (id: number): Set<number> => {
    const out = new Set<number>([id])
    const stack = [id]
    while (stack.length) for (const k of kidsOf.get(stack.pop()!) || []) if (!out.has(k)) out.add(k), stack.push(k)
    return out
  }
  const repoProject = new Map((reposRes.docs as any[]).map((r) => [r.fullName as string, relId(r.project)]))
  const known = (ids: (number | null)[]) => ids.filter((i): i is number => i != null && projectById.has(i))
  const activeProject = sp.project && projectById.has(Number(sp.project)) ? Number(sp.project) : null

  const items: Item[] = []

  for (const p of postsRes.docs as any[]) {
    const cats = Array.isArray(p.categories) ? p.categories.filter((c: any) => c && typeof c === 'object') : []
    const isPerspective = cats.some((c: any) => String(c.title).toLowerCase() === 'perspective')
    const catLabel = cats[0]?.title || 'Sarapis'
    const tags = Array.isArray(p.tags) ? p.tags.filter((t: any) => t && typeof t === 'object') : []
    if (activeTag) {
      const hit = tags.find((t: any) => String(t.slug).toLowerCase() === activeTag)
      if (hit?.title) activeTagLabel = hit.title
    }
    items.push({
      key: `post-${p.id}`,
      type: isPerspective ? 'perspective' : 'news',
      title: p.title,
      date: p.publishedAt || p.createdAt || null,
      href: `/posts/${p.slug}`,
      external: false,
      meta: catLabel,
      tags: tags.map((t: any) => String(t.slug).toLowerCase()),
      projects: known(Array.isArray(p.projects) ? p.projects.map(relId) : []),
    })
  }

  for (const k of knowledgeRes.docs as any[]) {
    const isLink = k.kind === 'link'
    items.push({
      key: `kb-${k.id}`,
      type: 'knowledge',
      title: k.title,
      date: k.date || k.createdAt || null,
      href: isLink ? k.url || null : `/knowledge/${k.id}`,
      external: isLink,
      meta: isLink ? 'Link' : `.${k.fileType || 'doc'}`,
      projects: known([relId(k.project)]),
    })
  }

  for (const e of eventsRes.docs as any[]) {
    if (!TYPE_LABEL[e.kind]) continue
    const url = typeof e.url === 'string' && /^https?:\/\//.test(e.url)
      ? e.url
      : e.repoFullName
        ? `https://github.com/${e.repoFullName}`
        : null
    items.push({
      key: `ev-${e.id}`,
      type: e.kind,
      title: e.title,
      date: e.occurredAt || null,
      href: url,
      external: true,
      meta: e.repoFullName || '',
      projects: known([relId(e.project) ?? repoProject.get(e.repoFullName) ?? null]),
    })
  }

  // Which type chips to show — only those with at least one item.
  const present = new Set(items.map((i) => i.type))
  const availableTypes = TYPES.filter((t) => present.has(t.key))

  const ofType = items.filter((i) => (activeType ? i.type === activeType : !ON_REQUEST.has(i.type)))

  // Which project chips to show — only projects with something of the chosen type (counting their subprojects).
  const availableProjects = projects.filter((p) => {
    if (p.id === activeProject) return true
    const ids = withDescendants(p.id)
    return ofType.some((i) => i.projects.some((x) => ids.has(x)))
  })
  const projectIds = activeProject != null ? withDescendants(activeProject) : null

  const filtered = ofType
    .filter((i) => (projectIds ? i.projects.some((x) => projectIds.has(x)) : true))
    .filter((i) => (activeTag ? i.tags?.includes(activeTag) : true))
    .sort((a, b) => (b.date ? Date.parse(b.date) : 0) - (a.date ? Date.parse(a.date) : 0))

  const total = filtered.length
  const totalPages = Math.max(1, Math.ceil(total / PER))
  const cur = Math.min(page, totalPages)
  const pageItems = filtered.slice((cur - 1) * PER, cur * PER)

  const href = (o: { type?: string | null; tag?: string | null; project?: number | null; page?: number }) => {
    const u = new URLSearchParams()
    const type = 'type' in o ? o.type : activeType
    const tag = 'tag' in o ? o.tag : activeTag
    const project = 'project' in o ? o.project : activeProject
    if (type) u.set('type', type)
    if (tag) u.set('tag', tag)
    if (project != null) u.set('project', String(project))
    if (o.page && o.page > 1) u.set('page', String(o.page))
    const s = u.toString()
    return s ? `/posts?${s}` : '/posts'
  }
  const chipHref = (t: string | null) => href({ type: t })
  const projectHref = (p: number | null) => href({ project: p })
  const pageHref = (n: number) => href({ page: n })

  return (
    <div className="sds-page sds-project">
      {/* Header */}
      <section className="sds-container sds-projhead">
        <nav className="sds-crumb" aria-label="Breadcrumb">
          <Link href="/">← Home</Link>
          <span className="sds-crumb__sep">/</span>
          <span className="sds-crumb__here">Posts</span>
        </nav>
        <div className="sds-projhead__row">
          <h1 className="sds-projhead__title">Posts</h1>
        </div>
        <p className="sds-projhead__sum" style={{ maxWidth: '52rem' }}>
          Perspectives, project news and artifacts from our work. Pick a type to see software
          releases too.
        </p>
      </section>

      <section className="sds-container sds-band sds-band--first">
        {/* Type filter */}
        <div className="sds-toolbar" style={{ marginBottom: 'var(--sds-space-6)', flexDirection: 'column', alignItems: 'flex-start' }}>
          <div style={{ display: 'flex', gap: 'var(--sds-space-2)', alignItems: 'center', flexWrap: 'wrap' }}>
            <span className="sds-seclead__meta">Type</span>
            <Link className={`sds-chip${!activeType ? ' sds-chip--active' : ''}`} href={chipHref(null)} scroll={false}>
              All posts
            </Link>
            {availableTypes.map((t) => (
              <Link key={t.key} className={`sds-chip${activeType === t.key ? ' sds-chip--active' : ''}`} href={chipHref(t.key)} scroll={false}>
                {t.label}
              </Link>
            ))}
            {activeTag && (
              <Link className="sds-chip sds-chip--active" href={href({ tag: null })} scroll={false} title="Clear tag">
                #{activeTagLabel} ✕
              </Link>
            )}
          </div>
          {availableProjects.length > 0 && (
            <div style={{ display: 'flex', gap: 'var(--sds-space-2)', alignItems: 'center', flexWrap: 'wrap', }}>
              <span className="sds-seclead__meta">Project</span>
              <Link className={`sds-chip${activeProject == null ? ' sds-chip--active' : ''}`} href={projectHref(null)} scroll={false}>
                All
              </Link>
              {availableProjects.map((p) => (
                <Link
                  key={p.id}
                  className={`sds-chip${activeProject === p.id ? ' sds-chip--active' : ''}`}
                  href={projectHref(p.id)}
                  scroll={false}
                >
                  {p.name}
                </Link>
              ))}
            </div>
          )}
        </div>

        {/* List */}
        <div className="sds-postlist">
          {pageItems.length ? (
            pageItems.map((it) => {
              const inner = (
                <>
                  <span className="sds-postrow__date">{fmtFull(it.date)}</span>
                  <span className={`sds-tdot sds-tdot--${dotClass[it.type] || 'code'}`} />
                  <span className="sds-postrow__tag">{TYPE_LABEL[it.type]}</span>
                  <span className="sds-postrow__title">{it.title}</span>
                  {it.meta && <span className="sds-postrow__meta">{it.meta}</span>}
                  {it.href && <span className="sds-postrow__arr">{it.external ? '↗' : '→'}</span>}
                </>
              )
              return it.href ? (
                <a
                  key={it.key}
                  className="sds-postrow"
                  href={it.href}
                  {...(it.external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
                >
                  {inner}
                </a>
              ) : (
                <div key={it.key} className="sds-postrow sds-postrow--static">{inner}</div>
              )
            })
          ) : (
            <div className="sds-empty">
              Nothing here yet{activeType ? ` under “${TYPE_LABEL[activeType]}”` : ''}
              {activeProject != null ? ` for ${projectById.get(activeProject)?.name}` : ''}.
            </div>
          )}
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="sds-pager sds-pager--float" style={{ marginTop: 'var(--sds-space-6)' }}>
            {cur > 1 ? (
              <Link className="sds-pager__b" href={pageHref(cur - 1)} scroll={false}>← Prev</Link>
            ) : (
              <span className="sds-pager__b" aria-disabled="true">← Prev</span>
            )}
            <span className="sds-pager__info">
              {(cur - 1) * PER + 1}–{Math.min(cur * PER, total)} of {total}
            </span>
            {cur < totalPages ? (
              <Link className="sds-pager__b" href={pageHref(cur + 1)} scroll={false}>Next →</Link>
            ) : (
              <span className="sds-pager__b" aria-disabled="true">Next →</span>
            )}
          </div>
        )}
      </section>
    </div>
  )
}
