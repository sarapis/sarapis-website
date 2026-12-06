import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-sqlite'

/**
 * Posts › projects: which projects a post is about (hasMany), so /posts can be filtered by project.
 * A hasMany relationship lives in `posts_rels`, and in `_posts_v_rels` for drafts/versions.
 * Empty until an editor fills it in /admin.
 *
 * Safe to re-run: it checks before it adds.
 */

async function hasColumn(db: MigrateUpArgs['db'], table: string, column: string): Promise<boolean> {
  const res = await db.run(sql.raw(`PRAGMA table_info(\`${table}\`)`))
  return (res.rows as any[]).some((r) => (r.name ?? r[1]) === column)
}

export async function up({ db }: MigrateUpArgs): Promise<void> {
  for (const t of ['posts_rels', '_posts_v_rels']) {
    if (!(await hasColumn(db, t, 'projects_id'))) {
      await db.run(
        sql.raw(
          `ALTER TABLE \`${t}\` ADD \`projects_id\` integer REFERENCES projects(id) ON DELETE cascade;`,
        ),
      )
    }
    await db.run(sql.raw(`CREATE INDEX IF NOT EXISTS \`${t}_projects_id_idx\` ON \`${t}\` (\`projects_id\`);`))
  }
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  for (const t of ['posts_rels', '_posts_v_rels']) {
    await db.run(sql.raw(`DROP INDEX IF EXISTS \`${t}_projects_id_idx\`;`))
    await db.run(sql.raw(`ALTER TABLE \`${t}\` DROP COLUMN \`projects_id\`;`))
  }
}
