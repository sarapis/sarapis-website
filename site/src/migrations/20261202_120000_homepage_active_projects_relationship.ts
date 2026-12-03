import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-sqlite'

/**
 * Two additions, both empty until an editor fills them in /admin:
 *  - Homepage › Active projects: an ordered pick of projects, the home page's "Active projects"
 *    section. A relationship on a global lives in `homepage_rels` (same shape as `header_rels`).
 *  - Projects › relationship: a short tag saying how a project relates to its parent
 *    ("Feature", "Fork", …), shown on the parent's page under "Related projects".
 *
 * Safe to re-run: it checks before it creates or adds.
 */

async function hasColumn(db: MigrateUpArgs['db'], table: string, column: string): Promise<boolean> {
  const res = await db.run(sql.raw(`PRAGMA table_info(\`${table}\`)`))
  return (res.rows as any[]).some((r) => (r.name ?? r[1]) === column)
}

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.run(sql`CREATE TABLE IF NOT EXISTS \`homepage_rels\` (
    \`id\` integer PRIMARY KEY NOT NULL,
    \`order\` integer,
    \`parent_id\` integer NOT NULL,
    \`path\` text NOT NULL,
    \`projects_id\` integer,
    FOREIGN KEY (\`parent_id\`) REFERENCES \`homepage\`(\`id\`) ON UPDATE no action ON DELETE cascade,
    FOREIGN KEY (\`projects_id\`) REFERENCES \`projects\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );`)
  await db.run(
    sql`CREATE INDEX IF NOT EXISTS \`homepage_rels_order_idx\` ON \`homepage_rels\` (\`order\`);`,
  )
  await db.run(
    sql`CREATE INDEX IF NOT EXISTS \`homepage_rels_parent_idx\` ON \`homepage_rels\` (\`parent_id\`);`,
  )
  await db.run(
    sql`CREATE INDEX IF NOT EXISTS \`homepage_rels_path_idx\` ON \`homepage_rels\` (\`path\`);`,
  )
  await db.run(
    sql`CREATE INDEX IF NOT EXISTS \`homepage_rels_projects_id_idx\` ON \`homepage_rels\` (\`projects_id\`);`,
  )
  if (!(await hasColumn(db, 'projects', 'relationship'))) {
    await db.run(sql`ALTER TABLE \`projects\` ADD \`relationship\` text;`)
  }
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.run(sql`DROP TABLE IF EXISTS \`homepage_rels\`;`)
  await db.run(sql`ALTER TABLE \`projects\` DROP COLUMN \`relationship\`;`)
}
