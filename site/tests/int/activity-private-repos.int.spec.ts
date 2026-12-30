import { getPayload, Payload } from 'payload'
import config from '@/payload.config'
import { describe, it, beforeAll, afterAll, expect, vi } from 'vitest'

import { syncGithub } from '@/endpoints/github-sync'
import { cardFor } from '@/app/(frontend)/rdData'

/**
 * Activity details follow the repo's visibility on GitHub. The sync records whether a repo is
 * public, and anonymous reads get no title, summary, note or link from any other repo.
 */
const OWNER = 'rtest-private'
const DETAIL = 'remembers the last filter'
const saved: Record<string, string | undefined> = {}
let payload: Payload
let flipIsPrivate = false

const json = (b: unknown) => new Response(JSON.stringify(b), { headers: { 'content-type': 'application/json' } })
const repo = (name: string, isPrivate?: boolean) => ({
  full_name: `${OWNER}/${name}`,
  html_url: `https://github.com/${OWNER}/${name}`,
  description: null,
  pushed_at: new Date().toISOString(),
  created_at: '2026-01-01T00:00:00Z',
  default_branch: 'main',
  archived: false,
  private: isPrivate,
  owner: { login: OWNER },
})
const pull = (n: number) => ({
  number: n, title: `Search page ${DETAIL}`, body: '', created_at: '2026-06-01T00:00:00Z',
  html_url: `https://github.com/${OWNER}/x/pull/${n}`, user: { login: 'devinbalkind' },
})

function fakeFetch(input: string | URL | Request): Promise<Response> {
  const url = new URL(input instanceof Request ? input.url : String(input))
  const first = (url.searchParams.get('page') || '1') === '1'
  if (url.pathname === `/orgs/${OWNER}/repos`)
    return Promise.resolve(json(first ? [repo('open', false), repo('closed', true), repo('unknown'), repo('flip', flipIsPrivate)] : []))
  // after the flip, GitHub no longer returns the old PR: only the correction can reach it
  if (url.pathname.endsWith('/pulls')) return Promise.resolve(json(first && !(flipIsPrivate && url.pathname.includes('/flip/')) ? [pull(1)] : []))
  return Promise.resolve(json([]))
}

const read = async (name: string, asPublic = true) =>
  (
    await payload.find({
      collection: 'activity-events',
      where: { and: [{ repoFullName: { equals: `${OWNER}/${name}` } }, { kind: { equals: 'pr' } }] },
      overrideAccess: !asPublic,
      depth: 0,
    })
  ).docs[0] as any

const cleanup = async () => {
  await payload.delete({ collection: 'activity-events', where: { repoFullName: { like: `${OWNER}/` } }, overrideAccess: true })
  await payload.delete({ collection: 'repos', where: { fullName: { like: `${OWNER}/` } }, overrideAccess: true })
}

describe('activity from private repos', () => {
  beforeAll(async () => {
    payload = await getPayload({ config: await config })
    await cleanup()
    for (const k of ['GITHUB_TOKEN', 'SYNC_OWNERS', 'GEMINI_API_KEY', 'PUBLISH_ACTORS']) saved[k] = process.env[k]
    Object.assign(process.env, { GITHUB_TOKEN: 'test-token', SYNC_OWNERS: OWNER })
    delete process.env.GEMINI_API_KEY
    delete process.env.PUBLISH_ACTORS
    vi.stubGlobal('fetch', vi.fn(fakeFetch))
    await syncGithub({ payload })
  }, 60_000)

  afterAll(async () => {
    vi.unstubAllGlobals()
    for (const [k, v] of Object.entries(saved)) {
      if (v === undefined) delete process.env[k]
      else process.env[k] = v
    }
    await cleanup()
  })

  it('shows a public repo’s title', async () => {
    expect((await read('open')).title).toContain(DETAIL)
  })

  it.each(['closed', 'unknown'])('withholds title and links from a %s repo', async (name) => {
    expect((await read(name, false)).title).toContain(DETAIL)
    const doc = await read(name)
    expect(doc.occurredAt).toBeTruthy()
    for (const f of ['title', 'summary', 'note', 'url', 'externalId']) expect(doc[f] ?? null).toBeNull()
  })

  it('refuses an anonymous filter on title, and ignores an anonymous sort on it', async () => {
    await expect(
      payload.find({ collection: 'activity-events', where: { title: { like: DETAIL } }, overrideAccess: false }),
    ).rejects.toThrow()
    const ids = async (sort?: string) =>
      (await payload.find({ collection: 'activity-events', sort, overrideAccess: false, depth: 0 })).docs.map((d) => d.id)
    expect(await ids('title')).toEqual(await ids())
  })

  it('puts only a date on the project card', async () => {
    const card = async (name: string) =>
      cardFor({ id: 1, name: 'P' }, [], { latest: new Map([[1, await read(name, false)]]), repos: new Map(), updated: new Map() }).activity
    expect(await card('closed')).toMatch(/^Updated /)
    expect(await card('open')).toContain(DETAIL)
  })

  it('hides older events once a repo turns private', async () => {
    expect((await read('flip')).title).toContain(DETAIL)
    flipIsPrivate = true
    await syncGithub({ payload })
    expect((await read('flip')).title ?? null).toBeNull()
  }, 60_000)
})
