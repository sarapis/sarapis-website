import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-sqlite'

/**
 * Repos › hideActivity: keep a repo's activity off the public site. The GitHub sync never
 * auto-publishes a new event from a repo with it set. Defaults to off, so nothing changes
 * until an editor ticks it.
 *
 * Safe to re-run: it checks before it adds.
 */

async function hasColumn(db: MigrateUpArgs['db'], table: string, column: string): Promise<boolean> {
  const res = await db.run(sql.raw(`PRAGMA table_info(\`${table}\`)`))
  return (res.rows as any[]).some((r) => (r.name ?? r[1]) === column)
}

export async function up({ db }: MigrateUpArgs): Promise<void> {
  if (!(await hasColumn(db, 'repos', 'hide_activity'))) {
    await db.run(sql`ALTER TABLE \`repos\` ADD \`hide_activity\` integer DEFAULT false;`)
  }
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.run(sql`ALTER TABLE \`repos\` DROP COLUMN \`hide_activity\`;`)
}
