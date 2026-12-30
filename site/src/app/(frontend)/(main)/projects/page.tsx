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
    'The tools, standards and campaigns Sarapis builds and supports, in New York City and beyond.',
  path: '/projects',
  image: ogCard('site', 'projects'),
})

const FOCUS_AREAS = [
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
          The tools, standards and campaigns we build and support, in New York City and beyond.
        </p>
      </section>

      <ProjectsView
        basePath="/projects"
        region={region}
        heading="Projects"
      />

      <section id="focus-areas" className="sds-container rd-sec">
        <div className="rd-head">
          <h2 className="rd-h2">Focus Areas</h2>
        </div>
        <p className="rd-topic__body">
          We focus on four areas where we believe adopting open solutions can create the most social
          benefit.
        </p>
        <ul className="rd-arealinks">
          {FOCUS_AREAS.map((a) => (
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
