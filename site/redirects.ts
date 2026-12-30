import type { NextConfig } from 'next'

export const redirects: NextConfig['redirects'] = async () => {
  const internetExplorerRedirect = {
    destination: '/ie-incompatible.html',
    has: [
      {
        type: 'header' as const,
        key: 'user-agent',
        value: '(.*Trident.*)', // all ie browsers
      },
    ],
    permanent: false,
    source: '/:path((?!ie-incompatible.html$).*)', // all pages except the incompatibility page
  }

  // sarapis.org was WordPress until this site replaced it. Its posts and top-level pages
  // keep working through the CMS (`redirects` collection → /posts/<slug>, and imported
  // Pages at /<slug>). These cover the rest of the old URLs, so links and search
  // results don't 404 after the switch. Permanent, so search engines move their index.
  const legacyWordPress = [
    // Three contact pages were imported without their forms, so they were empty. /contact's own
    // buttons still use the old child URLs: those go to the contact form on the home page, or
    // they would lead back to /contact.
    { source: '/contact/:page(business|media|involved)', destination: '/#contact' },
    { source: '/:page(business|media|involved)', destination: '/contact' },
    // Child pages were imported flat: /human-services/orservices/ → /orservices
    {
      source:
        '/:parent(contact|open-government|human-services|archive|emergency-management|collaborative-economy)/:slug',
      destination: '/:slug',
    },
    // Taxonomy and author archives have no equivalent; everything lives on /posts.
    { source: '/:tax(tag|category|author)/:rest*', destination: '/posts' },
    { source: '/feed/:rest*', destination: '/posts' },
    { source: '/blog/:rest+', destination: '/posts' },
    // The old donation product and checkout pages.
    { source: '/asp-products/:rest*', destination: '/donate' },
    { source: '/stripe-checkout-result', destination: '/donate/thanks' },
    { source: '/wp-admin/:rest*', destination: '/admin' },
    { source: '/wp-login.php', destination: '/admin' },
  ].map((r) => ({ ...r, permanent: true }))

  return [internetExplorerRedirect, ...legacyWordPress]
}
