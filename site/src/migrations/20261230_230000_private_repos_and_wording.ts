import { MigrateUpArgs, sql } from '@payloadcms/db-sqlite'

/**
 * 1. `repos.is_public` and `activity_events.repo_public`: whether the repo is public on
 *    GitHub. The site and API withhold titles and summaries of everything else. The sync
 *    keeps both up to date; PUBLIC_REPOS is the state on the day this was written, so
 *    public activity doesn't disappear until the next run. Unlisted means private.
 * 2. Two sentences on the home and About pages. Text that no longer matches is left alone.
 *
 * Safe to re-run.
 */
const PUBLIC_REPOS = [
  'Civic-Tech-Field-Guide/ctfg-build',
  'Civic-Tech-Field-Guide/ctfg-guidefinder',
  'Civic-Tech-Field-Guide/ctfg-linksprout',
  'Civic-Tech-Field-Guide/ctfg-liveliness-algo',
  'Civic-Tech-Field-Guide/ctfg-uptime',
  'Civic-Tech-Field-Guide/everycivicapp',
  'Civic-Tech-Field-Guide/liveliness',
  'MutualAidNYC/airtable_gateway',
  'MutualAidNYC/group_resources',
  'MutualAidNYC/hsdirectory',
  'MutualAidNYC/map',
  'MutualAidNYC/mapping',
  'MutualAidNYC/media',
  'MutualAidNYC/mutual-aid-call-center',
  'MutualAidNYC/mutualaidnyc.github.io',
  'MutualAidNYC/orservices',
  'MutualAidNYC/resource-directory',
  'MutualAidNYC/services-lists',
  'MutualAidNYC/services-lists-api',
  'MutualAidNYC/twilio-server',
  'MutualAidNYC/wp-theme',
  'openreferral/ServiceNet',
  'openreferral/ServiceNetAuth',
  'openreferral/ServiceNetGateway',
  'openreferral/Tooling',
  'openreferral/api-specification',
  'openreferral/dbt_icarol_to_hsds',
  'openreferral/deprecated-hsds-1.1-validator',
  'openreferral/hsds-profile-wizard',
  'openreferral/hsds-transformer',
  'openreferral/hsds-validator',
  'openreferral/hsds_example_profile',
  'openreferral/hsds_schema_tools',
  'openreferral/linksf',
  'openreferral/mock-hsds-api',
  'openreferral/open211-miami-data-api',
  'openreferral/openeligibility',
  'openreferral/openreferral',
  'openreferral/openreferral.github.io',
  'openreferral/optimizely-hack-2017',
  'openreferral/sample-HSDS-datapackage',
  'openreferral/sample-hsds-zip',
  'openreferral/silobuster',
  'openreferral/silobuster-dbt',
  'openreferral/specification',
  'openreferral/workshop',
  'openreferral/wp-ward-and-child',
  'sahana/BRCMS',
  'sahana/DRK',
  'sahana/OpenGeoSMS',
  'sahana/SAMBRO',
  'sahana/Turkey',
  'sahana/WACOP',
  'sahana/eden',
  'sahana/eden-core',
  'sahana/eden-legacy',
  'sahana/eden-stable',
  'sahana/eden_deploy',
  'sahana/eden_deploy_manual',
  'sahana/eden_mobile',
  'sahana/eden_playbook',
  'sahana/ol-rollup',
  'sahana/openreferral-airtable-api',
  'sahana/pictographs',
  'sahana/vesuvius',
  'sarapis/BPMN_experiments',
  'sarapis/Beex.org',
  'sarapis/Laravel_mygovnyc',
  'sarapis/MAGportal',
  'sarapis/ReCoLa',
  'sarapis/RulesOfNYC',
  'sarapis/WeGov_Endorsements',
  'sarapis/WeGov_Laws',
  'sarapis/WeGov_Map',
  'sarapis/WeGov_Services',
  'sarapis/aegir_ci',
  'sarapis/collab-template',
  'sarapis/ctfg-build',
  'sarapis/ctfg-design-system',
  'sarapis/data-mygov-nyc',
  'sarapis/databook',
  'sarapis/fusio-orapi-hsds1.1',
  'sarapis/govoss-catalog',
  'sarapis/hsd',
  'sarapis/hsds-transformer',
  'sarapis/hsds-transformer-updated',
  'sarapis/larable',
  'sarapis/miami',
  'sarapis/myPB',
  'sarapis/nyc-charter',
  'sarapis/nyc-contracting-explorer',
  'sarapis/nycadministrativecode',
  'sarapis/nyccharter',
  'sarapis/nycconnections',
  'sarapis/nyclaws',
  'sarapis/nycservices',
  'sarapis/nycservices.sarapis',
  'sarapis/openeligibility',
  'sarapis/orapi-fusio',
  'sarapis/orapi-interface',
  'sarapis/ordirectory',
  'sarapis/orservices',
  'sarapis/portland-ocds',
  'sarapis/sarapis-website',
  'sarapis/undatacommons-nyc',
  'sarapis/unnyc',
  'sarapis/wegovnyc-design-tokens',
  'wegovnyc/BPMN_experiments',
  'wegovnyc/bathroom-demo',
  'wegovnyc/databook',
  'wegovnyc/databook_interface',
  'wegovnyc/digitalgov.gov',
  'wegovnyc/nyc-contracting-explorer',
  'wegovnyc/nyc_civil_title_viewer',
  'wegovnyc/portland-ocds',
  'wegovnyc/wegovnyc_front',
]

const LEAD_ADDITION = ' We build software and data tools with nonprofits, community groups and public agencies.'

async function addColumn(db: MigrateUpArgs['db'], table: string, column: string): Promise<void> {
  const res = await db.run(sql.raw(`PRAGMA table_info(\`${table}\`)`))
  if ((res.rows as any[]).some((r) => (r.name ?? r[1]) === column)) return
  await db.run(sql.raw(`ALTER TABLE \`${table}\` ADD \`${column}\` integer DEFAULT false;`))
}

export async function up({ db }: MigrateUpArgs): Promise<void> {
  const list = sql.join(PUBLIC_REPOS.map((r) => sql`${r}`), sql`, `)
  await addColumn(db, 'repos', 'is_public')
  await addColumn(db, 'activity_events', 'repo_public')
  await db.run(sql`UPDATE repos SET is_public = 1 WHERE full_name IN (${list})`)
  await db.run(sql`UPDATE activity_events SET repo_public = 1 WHERE repo_full_name IN (${list})`)

  await db.run(sql`UPDATE homepage SET hero_lead = hero_lead || ${LEAD_ADDITION}
    WHERE hero_lead LIKE '%for people in New York City and beyond.'`)
  await db.run(sql`UPDATE homepage_about_paragraphs
    SET text = replace(text, 'and everything we make goes back to the commons.', 'and we give what we can back to the commons.')`)
}

export async function down(): Promise<void> {
  // Dropping the columns would publish private titles again; the wording is edited in /admin.
}
