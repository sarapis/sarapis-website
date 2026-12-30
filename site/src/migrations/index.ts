import * as migration_20260702_024828_initial from './20260702_024828_initial';
import * as migration_20260704_021639_featured_posts from './20260704_021639_featured_posts';
import * as migration_20261021_140000_projects_child_label from './20261021_140000_projects_child_label';
import * as migration_20261021_140100_projects_logo_screenshot from './20261021_140100_projects_logo_screenshot';
import * as migration_20261021_140200_homepage_board_portrait from './20261021_140200_homepage_board_portrait';
import * as migration_20261118_120000_endorsements_display_quote_logo from './20261118_120000_endorsements_display_quote_logo';
import * as migration_20261202_120000_homepage_active_projects_relationship from './20261202_120000_homepage_active_projects_relationship';
import * as migration_20261203_120000_repos_hide_activity from './20261203_120000_repos_hide_activity';
import * as migration_20261205_120000_posts_projects from './20261205_120000_posts_projects';
import * as migration_20261230_210000_area_page_wording from './20261230_210000_area_page_wording';
import * as migration_20261230_230000_private_repos_and_wording from './20261230_230000_private_repos_and_wording';

export const migrations = [
  {
    up: migration_20260702_024828_initial.up,
    down: migration_20260702_024828_initial.down,
    name: '20260702_024828_initial',
  },
  {
    up: migration_20260704_021639_featured_posts.up,
    down: migration_20260704_021639_featured_posts.down,
    name: '20260704_021639_featured_posts'
  },
  {
    up: migration_20261021_140000_projects_child_label.up,
    down: migration_20261021_140000_projects_child_label.down,
    name: '20261021_140000_projects_child_label',
  },
  {
    up: migration_20261021_140100_projects_logo_screenshot.up,
    down: migration_20261021_140100_projects_logo_screenshot.down,
    name: '20261021_140100_projects_logo_screenshot',
  },
  {
    up: migration_20261021_140200_homepage_board_portrait.up,
    down: migration_20261021_140200_homepage_board_portrait.down,
    name: '20261021_140200_homepage_board_portrait',
  },
  {
    up: migration_20261118_120000_endorsements_display_quote_logo.up,
    down: migration_20261118_120000_endorsements_display_quote_logo.down,
    name: '20261118_120000_endorsements_display_quote_logo',
  },
  {
    up: migration_20261202_120000_homepage_active_projects_relationship.up,
    down: migration_20261202_120000_homepage_active_projects_relationship.down,
    name: '20261202_120000_homepage_active_projects_relationship',
  },
  {
    up: migration_20261203_120000_repos_hide_activity.up,
    down: migration_20261203_120000_repos_hide_activity.down,
    name: '20261203_120000_repos_hide_activity',
  },
  {
    up: migration_20261205_120000_posts_projects.up,
    down: migration_20261205_120000_posts_projects.down,
    name: '20261205_120000_posts_projects',
  },
  {
    up: migration_20261230_210000_area_page_wording.up,
    down: migration_20261230_210000_area_page_wording.down,
    name: '20261230_210000_area_page_wording',
  },
  {
    up: migration_20261230_230000_private_repos_and_wording.up,
    down: migration_20261230_230000_private_repos_and_wording.down,
    name: '20261230_230000_private_repos_and_wording',
  },
];
