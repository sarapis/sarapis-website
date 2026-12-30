import { MigrateUpArgs, sql } from '@payloadcms/db-sqlite'

/**
 * Wording on the four area pages: "Recent Work" → "Selected Work", and two typos.
 *
 * An example of a content change that ships with the code. Edit the live page AND its latest
 * version, or the next /admin save would bring the old words back. Text that no longer
 * matches is left alone, so it is safe to re-run.
 */
const AREAS = ['open-government', 'human-services', 'emergency-management', 'collaborative-economy']

const TYPOS: [slug: string, from: string, to: string][] = [
  ['collaborative-economy', 'products & project that prove', 'products & projects that prove'],
  ['emergency-management', 'with these effort then', 'with these efforts then'],
]

export async function up({ db }: MigrateUpArgs): Promise<void> {
  const copies = (slug: string) => [
    { prefix: 'pages', parents: sql`SELECT id FROM pages WHERE slug = ${slug}` },
    {
      prefix: '_pages_v',
      parents: sql`SELECT id FROM _pages_v WHERE latest = 1 AND parent_id IN (SELECT id FROM pages WHERE slug = ${slug})`,
    },
  ]

  for (const slug of AREAS) {
    for (const { prefix, parents } of copies(slug)) {
      const table = sql.raw(`${prefix}_blocks_archive`)
      await db.run(sql`UPDATE ${table}
        SET intro_content = replace(intro_content, '"text":"Recent Work"', '"text":"Selected Work"')
        WHERE intro_content LIKE '%"text":"Recent Work"%' AND _parent_id IN (${parents})`)
      await db.run(sql`UPDATE ${table} SET block_name = 'Selected Work'
        WHERE block_name = 'Recent Work' AND _parent_id IN (${parents})`)
    }
  }

  for (const [slug, from, to] of TYPOS) {
    for (const { prefix, parents } of copies(slug)) {
      await db.run(sql`UPDATE ${sql.raw(`${prefix}_blocks_content_columns`)}
        SET rich_text = replace(rich_text, ${from}, ${to})
        WHERE instr(rich_text, ${from}) > 0
          AND _parent_id IN (SELECT id FROM ${sql.raw(`${prefix}_blocks_content`)} WHERE _parent_id IN (${parents}))`)
    }
  }
}

export async function down(): Promise<void> {
  // The old wording isn't worth restoring; edit it in /admin.
}
