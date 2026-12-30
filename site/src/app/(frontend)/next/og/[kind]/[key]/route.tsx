import { readFile } from 'node:fs/promises'
import path from 'node:path'

import configPromise from '@payload-config'
import { ImageResponse } from 'next/og'
import { getPayload } from 'payload'

import { getServerSideURL } from '@/utilities/getURL'
import { SITE_DESCRIPTION } from '@/utilities/pageMeta'

/**
 * Share cards (Open Graph / Twitter images), 1200×630 PNG:
 *   /next/og/site/<home|projects|posts|about|services|donate|privacy>
 *   /next/og/project/<id>   /next/og/post/<slug>   /next/og/knowledge/<id>   /next/og/page/<slug>
 *
 * The text comes only from PUBLISHED records (or the fixed list below), never
 * from the URL, so nobody can mint a card under our name that says something we
 * didn't publish. Anything unknown falls back to the site card.
 */

type Card = { eyebrow: string; title: string; text: string }

const SITE_CARDS: Record<string, Card> = {
  home: {
    eyebrow: 'Sarapis Foundation',
    title: 'Open source offers abundance.',
    text: SITE_DESCRIPTION.replace(/^Open source offers abundance\. /, ''),
  },
  projects: {
    eyebrow: 'Projects',
    title: 'All projects',
    text: 'Every Sarapis project, across New York City and the wider open-source commons, at every stage.',
  },
  posts: {
    eyebrow: 'Posts',
    title: 'Perspectives, news and knowledge',
    text: 'Everything we publish, in one place.',
  },
  about: {
    eyebrow: 'About',
    title: 'About Sarapis',
    text: 'A New York 501(c)(3) nonprofit, formed in 2010, helping nonprofits and the public sector adopt free, libre and open-source technology.',
  },
  services: {
    eyebrow: 'Services',
    title: 'How we work',
    text: 'Solution delivery, project facilitation and open-source software development for nonprofits and the public sector.',
  },
  privacy: {
    eyebrow: 'Privacy',
    title: 'Your information',
    text: 'What this site collects, why, and how to have it corrected or deleted.',
  },
  donate: {
    eyebrow: 'Donate',
    title: 'Support open source for the public good',
    text: 'Your tax-deductible gift funds free, libre and open-source solutions built in the open.',
  },
}

const REGION: Record<string, string> = { nyc: 'New York City', global: 'Global' }

const clip = (s: unknown, n: number) => {
  const t = String(s ?? '')
    .replace(/\s+/g, ' ')
    .trim()
  if (t.length <= n) return t
  // Prefer ending on a whole sentence, if one ends past the halfway mark.
  const stop = t.slice(0, n).lastIndexOf('. ')
  if (stop > n / 2) return t.slice(0, stop + 1)
  return t.slice(0, n - 1).replace(/[\s,.;:–—-]+\S*$/, '') + '…'
}

async function lookup(kind: string, key: string): Promise<Card> {
  if (kind === 'site') return SITE_CARDS[key] || SITE_CARDS.home
  const payload = await getPayload({ config: configPromise })
  try {
    if (kind === 'project' && /^\d+$/.test(key)) {
      const p = (await payload.findByID({
        collection: 'projects',
        id: key,
        depth: 0,
        disableErrors: true,
      })) as any
      if (p?.published === true)
        return {
          eyebrow: ['Project', REGION[p.region]].filter(Boolean).join(' · '),
          title: p.name,
          text: p.summary || '',
        }
    }
    if (kind === 'knowledge' && /^\d+$/.test(key)) {
      const k = (await payload.findByID({
        collection: 'knowledge-items',
        id: key,
        depth: 0,
        disableErrors: true,
      })) as any
      if (k?.published === true)
        return { eyebrow: 'Knowledge', title: k.title, text: k.summary || '' }
    }
    if (kind === 'post' || kind === 'page') {
      const res = await payload.find({
        collection: kind === 'post' ? 'posts' : 'pages',
        where: { slug: { equals: key }, _status: { equals: 'published' } },
        draft: false,
        depth: 0,
        limit: 1,
        pagination: false,
      })
      const d = res.docs[0] as any
      if (d)
        return {
          eyebrow: kind === 'post' ? 'Post' : 'Sarapis',
          title: d.title,
          text: d.meta?.description || '',
        }
    }
  } catch {
    // fall through to the site card
  }
  return SITE_CARDS.home
}

const asset = (rel: string) => readFile(path.join(process.cwd(), 'public', rel))

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ kind: string; key: string }> },
) {
  const { kind, key } = await params
  const card = await lookup(kind, decodeURIComponent(key))
  const [semibold, regular, mark] = await Promise.all([
    asset('og/Geist-SemiBold.ttf'),
    asset('og/Geist-Regular.ttf'),
    asset('sarapis-mark.png'),
  ])
  const host = new URL(getServerSideURL()).host
  const title = clip(card.title, 90)
  const big = title.length <= 40

  return new ImageResponse(
    <div
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        padding: '64px 72px',
        background: 'linear-gradient(135deg, #fbf6ef 0%, #f3e6df 100%)',
        color: '#2c1418',
        fontFamily: 'Geist',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={`data:image/png;base64,${mark.toString('base64')}`}
            width={60}
            height={60}
            alt=""
          />
          <div style={{ fontSize: 36, fontWeight: 600, letterSpacing: -0.5 }}>Sarapis</div>
        </div>
        <div
          style={{ fontSize: 22, textTransform: 'uppercase', letterSpacing: 3, color: '#782a39' }}
        >
          {clip(card.eyebrow, 40)}
        </div>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
        <div
          style={{
            fontSize: big ? 76 : 60,
            fontWeight: 600,
            lineHeight: 1.08,
            letterSpacing: -1.5,
          }}
        >
          {title}
        </div>
        {card.text ? (
          <div style={{ fontSize: 30, lineHeight: 1.35, color: '#5c4440' }}>
            {clip(card.text, 170)}
          </div>
        ) : null}
      </div>

      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div
          style={{ display: 'flex', width: 120, height: 8, borderRadius: 4, background: '#782a39' }}
        />
        <div style={{ fontSize: 24, color: '#5c4440' }}>{host}</div>
      </div>
    </div>,
    {
      width: 1200,
      height: 630,
      fonts: [
        { name: 'Geist', data: semibold, weight: 600, style: 'normal' },
        { name: 'Geist', data: regular, weight: 400, style: 'normal' },
      ],
      headers: {
        'Cache-Control': 'public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800',
      },
    },
  )
}
