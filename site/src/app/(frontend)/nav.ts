/**
 * Site navigation: the header and the footer link to the same full pages. On a phone the
 * header menu is folded away, so "Let’s talk" also floats at the bottom (see LetsTalk.tsx).
 */
export type NavItem = { label: string; href: string }

export const SITE_NAV: NavItem[] = [
  { label: 'Projects', href: '/projects' },
  { label: 'Posts', href: '/posts' },
  { label: 'Services', href: '/services' },
  { label: 'About', href: '/about' },
  { label: 'Let’s talk', href: '/contact' },
]

export const FOOTER_NAV: NavItem[] = SITE_NAV

export const LOGO_HREF = '/'
