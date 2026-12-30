import React from 'react'
import Link from 'next/link'
import type { Metadata } from 'next'
import '../../home.css'
import { ANALYTICS_ON } from '../../Analytics'
import { ogCard, pageMeta } from '@/utilities/pageMeta'

/*
 * ⚠ Every statement here describes something this code or our services do. Change this page (and UPDATED)
 * in the same PR as anything that changes the answer: a new form or field, an embed or outside script, a
 * cookie, a mailing list, a new service that receives people's details, or how long logs and backups are
 * kept (nginx logrotate 14 days, deploy/backup REMOTE_KEEP_DAYS 30).
 */
const UPDATED = 'December 30, 2026'

export const metadata: Metadata = pageMeta({
  title: 'Privacy',
  description: 'What sarapis.org collects, why, who else handles it, and how to see, correct or delete your information.',
  path: '/privacy',
  image: ogCard('site', 'privacy'),
})

const Email = () => <a href="mailto:info@sarapis.org">info@sarapis.org</a>

const SECTIONS: { id: string; title: string; body: React.ReactNode }[] = [
  {
    id: 'visiting',
    title: 'When you visit',
    body: (
      <>
        <p>
          You can read this site without telling us who you are.{' '}
          {ANALYTICS_ON
            ? 'The only cookies come from Google Analytics and, on the donate page, Stripe. Both are described below.'
            : 'Most pages set no cookies and load nothing from other companies. The donate page is the exception, described below.'}
        </p>
        <p>
          Our server keeps a log of requests: IP address, time, page, the page that linked to it, and browser type. We
          use it to keep the site running and secure. Logs are deleted after about two weeks.
        </p>
        {ANALYTICS_ON ? (
          <p>
            We use Google Analytics to count visits and see which pages are read. It sets cookies and sends Google
            details such as the page, your browser and your approximate location. We have turned off its advertising
            features. If your browser sends Global Privacy Control or Do Not Track, we don’t load it at all.
          </p>
        ) : (
          <p>We don’t use analytics or advertising trackers.</p>
        )}
      </>
    ),
  },
  {
    id: 'forms',
    title: 'When you write to us or sign up',
    body: (
      <>
        <ul>
          <li>
            <strong>Contact form:</strong> your name, email address and message, so we can reply.
          </li>
          <li>
            <strong>Email updates:</strong> your email address, so we can send occasional news about our work.
          </li>
          <li>
            <strong>Campaign sign-ups and endorsements:</strong> some of our campaign sites, such as{' '}
            <a href="https://ospo.nyc">ospo.nyc</a>, send their forms to the same system. We keep what you enter there,
            such as your name, email address, title, organization and message. After we review an endorsement, we may
            publish it on the campaign’s site, following the choice you made on the form about being shown publicly.
            Your email address is never shown.
          </li>
        </ul>
        <p>
          Every newsletter has an unsubscribe link. Some of our emails record whether a link was clicked, so we know
          what people find useful.
        </p>
      </>
    ),
  },
  {
    id: 'donating',
    title: 'When you donate',
    body: (
      <>
        <p>
          Stripe processes our donations. It loads when you open the <Link href="/donate">donate page</Link> and sets
          cookies to prevent fraud, even if you don’t give. Your card details go straight to Stripe and never reach our
          server.
        </p>
        <p>
          Stripe shows us your name, email address, amount and any billing details you enter. We use them for receipts,
          accounting and tax records. See{' '}
          <a href="https://stripe.com/privacy" target="_blank" rel="noopener noreferrer">
            Stripe’s privacy policy
          </a>
          .
        </p>
      </>
    ),
  },
  {
    id: 'sharing',
    title: 'Who else handles your information',
    body: (
      <>
        <p>We don’t sell your information or share it for advertising. These companies handle it for us:</p>
        <ul>
          <li>
            <strong>Cloudflare</strong> carries traffic to sarapis.org and stores our backups.
          </li>
          <li>
            <strong>Our hosting provider</strong> runs the server this site is on.
          </li>
          <li>
            <strong>Resend</strong> sends our email and keeps our mailing lists.
          </li>
          <li>
            <strong>Airtable</strong> holds our contact list.
          </li>
          <li>
            <strong>Stripe</strong> processes donations.
          </li>
          {ANALYTICS_ON && (
            <li>
              <strong>Google</strong> provides our visit statistics.
            </li>
          )}
        </ul>
        <p>We would also share information if the law required it.</p>
      </>
    ),
  },
  {
    id: 'keeping',
    title: 'How long we keep it',
    body: (
      <p>
        We keep messages, sign-ups and endorsements until we no longer need them or you ask us to delete them. Donation
        records are kept as long as tax and accounting rules require. Our routine backups are kept for about 30 days, so
        something we delete can remain in a backup for a while.
      </p>
    ),
  },
  {
    id: 'choices',
    title: 'Your choices',
    body: (
      <p>
        You can ask to see, correct or delete the information we have about you, or to leave a mailing list, wherever
        you live. Email <Email /> from the address you used with us, so we can find your record.
      </p>
    ),
  },
  {
    id: 'questions',
    title: 'Questions and changes',
    body: (
      <>
        <p>
          Our projects have their own websites, and the sites we link to have their own policies. If this page changes,
          we’ll update the date at the top.
        </p>
        <p>
          Write to <Email /> or Sarapis, 134 Spring St #302, New York, NY 10012.
        </p>
      </>
    ),
  },
]

export default function PrivacyPage() {
  return (
    <div className="sds-page sds-project">
      <section className="sds-container rd-topic">
        <nav className="sds-crumb" aria-label="Breadcrumb">
          <Link href="/">← Home</Link>
          <span className="sds-crumb__sep">/</span>
          <span className="sds-crumb__here">Privacy</span>
        </nav>
        <h1 className="rd-topic__title">Privacy</h1>
        <p className="rd-topic__lead">
          What this site collects, why, and how to have it corrected or deleted. We don’t sell your information.
        </p>
        <p className="rd-label rd-policy__date">Last updated {UPDATED}</p>
      </section>
      <div className="sds-container rd-sec rd-sec--tight">
        {SECTIONS.map((s) => (
          <section key={s.id} id={s.id} className="rd-policy">
            <h2 className="rd-policy__title">{s.title}</h2>
            <div className="rd-policy__body">{s.body}</div>
          </section>
        ))}
      </div>
    </div>
  )
}
