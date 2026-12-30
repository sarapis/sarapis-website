import React from 'react'
import Link from 'next/link'
import type { Metadata } from 'next'
import '../../home.css'
import { ProjectsView } from '../../ProjectsView'
import { ogCard, pageMeta } from '@/utilities/pageMeta'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = pageMeta({
  title: 'All Projects',
  description:
    'Every Sarapis project — flagships, the projects inside them, and standalone tools — across New York City and the wider open-source commons, at every stage.',
  path: '/projects',
  image: ogCard('site', 'projects'),
})

const PAST_WORK = [
  { title: 'Open Government', href: '/open-government' },
  { title: 'Emergency Management', href: '/emergency-management' },
  { title: 'Collaborative Economy', href: '/collaborative-economy' },
  { title: 'Human Services', href: '/human-services' },
]

export default async function AllProjectsPage({
  searchParams,
}: {
  searchParams: Promise<{ region?: string }>
}) {
  const sp = await searchParams
  const region = sp.region === 'global' ? 'global' : sp.region === 'nyc' ? 'nyc' : 'all'

  return (
    <div className="sds-page sds-project">
      {/* Header */}
      <section className="sds-container sds-projhead">
        <nav className="sds-crumb" aria-label="Breadcrumb">
          <Link href="/">← Home</Link>
          <span className="sds-crumb__sep">/</span>
          <span className="sds-crumb__here">All Projects</span>
        </nav>
        <div className="sds-projhead__row">
          <h1 className="sds-projhead__title">All Projects</h1>
        </div>
        <p className="sds-projhead__sum" style={{ maxWidth: '52rem' }}>
          Everything we build and steward — flagship platforms, the subprojects, features and integrations that grew out of
          them, and standalone tools — at every stage, from declared to active to goal-reached.
          Hierarchy shows project lineage.
        </p>
      </section>

      <ProjectsView
        basePath="/projects"
        region={region}
        heading="Projects"
      />

      <section id="past-work" className="sds-container rd-sec">
        <div className="rd-head">
          <h2 className="rd-h2">Past Work</h2>
        </div>
        <p className="rd-topic__body">
          In the past we’ve focused our efforts in four areas that we believe can create the most social benefit by
          adopting open solutions.
        </p>
        <ul className="rd-arealinks">
          {PAST_WORK.map((a) => (
            <li key={a.href}>
              <Link className="rd-glass rd-lift rd-arealink" href={a.href}>
                {a.title}
                <span aria-hidden="true">→</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}
