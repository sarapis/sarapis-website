'use client'

import React, { useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import type { NavItem } from './nav'

const HamburgerIcon = () => (
  <svg width="22" height="22" viewBox="0 0 22 22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
    <path d="M3 6h16M3 11h16M3 16h16" />
  </svg>
)
const CloseIcon = () => (
  <svg width="22" height="22" viewBox="0 0 22 22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
    <path d="M5 5l12 12M17 5 5 17" />
  </svg>
)

/**
 * Sticky nav: links to the full pages, with the current one marked. On the home page
 * (`home`) the bar starts translucent and turns solid as you scroll (CSS scroll timeline,
 * see redesign.css). Collapses to a hamburger on mobile.
 */
export function SpNav({
  navItems,
  logoHref = '/',
  home = false,
}: {
  navItems: NavItem[]
  logoHref?: string
  home?: boolean
}) {
  const [open, setOpen] = useState(false)
  const pathname = usePathname()
  // a project's or a post's own page belongs to its section
  const isActive = (href: string) => pathname === href || pathname.startsWith(`${href}/`)
  const close = () => setOpen(false)

  return (
    <header className={`sds-spnav rd-nav${home ? ' rd-nav--home' : ''}`}>
      <div className="sds-container sds-spnav__bar">
        <a href={logoHref} aria-label="Sarapis — home" style={{ textDecoration: 'none', color: 'inherit' }} onClick={close}>
          <span className="sds-logo">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className="sds-logo__mark" src="/sarapis-mark.png" alt="Sarapis" width={36} height={36} />
            <span className="sds-logo__word">Sarapis</span>
          </span>
        </a>
        <button
          type="button"
          className="sds-spnav__toggle"
          aria-expanded={open}
          aria-label={open ? 'Close menu' : 'Open menu'}
          onClick={() => setOpen((v) => !v)}
        >
          {open ? <CloseIcon /> : <HamburgerIcon />}
        </button>
        <nav className={`sds-spnav__nav${open ? ' is-open' : ''}`}>
          {navItems.map((n) => (
            <Link
              key={n.label}
              className={`sds-spnav__link${isActive(n.href) ? ' is-active' : ''}`}
              aria-current={isActive(n.href) ? 'page' : undefined}
              href={n.href}
              onClick={close}
            >
              {n.label}
            </Link>
          ))}
          <Link className="sds-button sds-button--primary sds-button--sm" href="/donate" onClick={close}>
            Donate
          </Link>
        </nav>
      </div>
    </header>
  )
}
