import React from 'react'
import Link from 'next/link'
import type { Page } from '@/payload-types'
import { RenderBlocks } from '@/blocks/RenderBlocks'
import { pageSections } from '@/utilities/pageSections'
import { ContactForm } from './ContactForm'
import { Copy } from './Copy'

/** /contact: the reasons to write and the form side by side, then where we are. The words come from the CMS page. */
export function ContactPage({ page }: { page: Pick<Page, 'title' | 'slug' | 'hero' | 'layout'> }) {
  const { kicker, lead, intro, sections } = pageSections(page)
  const texts = sections.filter((s) => s.kind === 'text' || s.kind === 'cta')
  // On this page the h4s are the reasons to get in touch; anything else is a section of its own.
  const reasons = texts.filter((s) => s.kind === 'cta' || s.tag === 'h4')
  const rest = sections.filter((s) => !reasons.includes(s as (typeof reasons)[number]))

  return (
    <div className="sds-page sds-project">
      <section className="sds-container rd-topic">
        <nav className="sds-crumb" aria-label="Breadcrumb">
          <Link href="/">← Home</Link>
          <span className="sds-crumb__sep">/</span>
          <span className="sds-crumb__here">{page.title}</span>
        </nav>
        <h1 className="rd-topic__title">{page.title}</h1>
        {lead && <p className="rd-topic__lead">{lead}</p>}
        <Copy nodes={intro} className="rd-topic__intro" />

        <div className="rd-contact">
          <div>
            {reasons.map((s) => (
              <div key={s.heading} className="rd-contact__reason">
                <h2>{s.heading}</h2>
                <Copy nodes={s.body} />
              </div>
            ))}
          </div>
          <section className="rd-glass rd-contact__form" aria-labelledby="rd-contact-title">
            <h2 id="rd-contact-title" className="rd-talk__title">{kicker || 'Get in touch'}</h2>
            <ContactForm />
          </section>
        </div>
      </section>

      {rest.map((s, i) => (
        <section key={i} className="sds-container rd-sec">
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
          {s.kind === 'block' && <RenderBlocks blocks={[s.block]} />}
        </section>
      ))}
    </div>
  )
}
