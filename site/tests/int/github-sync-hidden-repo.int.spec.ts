import { getPayload, Payload } from 'payload'
import config from '@/payload.config'
import { describe, it, beforeAll, afterAll, expect, vi } from 'vitest'

import { syncGithub } from '@/endpoints/github-sync'

/**
 * A repo marked `hideActivity` keeps its activity off the site: the sync records its
 * events but never auto-publishes them, even when a publish actor did the work.
 * Its neighbour, without the flag, publishes the same kind of day as usual.
 */
const OWNER = 'rtest-hide'
let payload: Payload
const savedEnv: Record<string, string | undefined> = {}

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } })

const repo = (name: string) => ({
  full_name: `${OWNER}/${name}`,
  html_url: `https://github.com/${OWNER}/${name}`,
  description: null,
  pushed_at: new Date().toISOString(),
  created_at: '2026-01-01T00:00:00Z',
  default_branch: 'main',
  archived: false,
  owner: { login: OWNER },
})

const day = new Date(Date.now() - 2 * 86400_000).toISOString().slice(0, 10)
const commit = {
  sha: 'abc123',
  author: { login: 'devinbalkind' },
  commit: {
    message: 'Add the endorsement wall',
    author: { name: 'Devin Balkind', date: `${day}T12:00:00Z` },
    committer: { date: `${day}T12:00:00Z` },
  },
}

function fakeFetch(input: string | URL | Request): Promise<Response> {
  const url = new URL(typeof input === 'string' ? input : input instanceof URL ? input.href : input.url)
  if (url.hostname !== 'api.github.com') throw new Error(`unexpected fetch: ${url.href}`)
  const page = Number(url.searchParams.get('page') || '1')
  const p = url.pathname
  if (p === `/orgs/${OWNER}/repos`) return Promise.resolve(json(page === 1 ? [repo('shown'), repo('hidden')] : []))
  if (p.endsWith('/commits')) return Promise.resolve(json(page === 1 ? [commit] : []))
  if (p.endsWith('/releases') || p.endsWith('/pulls')) return Promise.resolve(json([]))
  throw new Error(`unexpected GitHub path: ${url.href}`)
}

async function cleanup() {
  await payload.delete({ collection: 'activity-events', where: { repoFullName: { like: `${OWNER}/` } }, overrideAccess: true })
  await payload.delete({ collection: 'repos', where: { fullName: { like: `${OWNER}/` } }, overrideAccess: true })
}

const commitDay = async (name: string) =>
  (
    await payload.find({
      collection: 'activity-events',
      where: { externalId: { equals: `commits:${OWNER}/${name}:${day}` } },
      overrideAccess: true,
      depth: 0,
    })
  ).docs[0]

describe('github-sync: hidden repos', () => {
  beforeAll(async () => {
    payload = await getPayload({ config: await config })
    await cleanup()
    for (const k of ['GITHUB_TOKEN', 'SYNC_OWNERS', 'GEMINI_API_KEY', 'PUBLISH_ACTORS']) savedEnv[k] = process.env[k]
    Object.assign(process.env, { GITHUB_TOKEN: 'test-token', SYNC_OWNERS: OWNER })
    delete process.env.GEMINI_API_KEY
    delete process.env.PUBLISH_ACTORS
    await payload.create({
      collection: 'repos',
      data: { fullName: `${OWNER}/hidden`, hideActivity: true },
      overrideAccess: true,
    })
    vi.stubGlobal('fetch', vi.fn(fakeFetch))
    await syncGithub({ payload })
  }, 60_000)

  afterAll(async () => {
    vi.unstubAllGlobals()
    for (const [k, v] of Object.entries(savedEnv)) {
      if (v === undefined) delete process.env[k]
      else process.env[k] = v
    }
    await cleanup()
  })

  it('publishes a publish actor’s day in an ordinary repo', async () => {
    expect((await commitDay('shown'))?.published).toBe(true)
  })

  it('records but never publishes the same day in a hidden repo', async () => {
    const ev = await commitDay('hidden')
    expect(ev).toBeDefined()
    expect(ev?.published).not.toBe(true)
  })
})
