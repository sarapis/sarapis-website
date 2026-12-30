'use client'

import React, { useEffect, useRef, useState } from 'react'
import { ContactForm } from './ContactForm'

/**
 * "Let's talk" contact panel, on every page. Collapsed it is a floating pill with a pulsing
 * saffron dot, shown only where the header menu is folded away (redesign.css); open it is a glass panel with the contact form. It opens
 * when any link to `#contact` is followed (hero button, footer link, `/#contact`
 * from another page). The form itself is ContactForm, which /contact shows on the page.
 */
export function LetsTalk() {
  const [open, setOpen] = useState(false)
  const panelRef = useRef<HTMLElement>(null)
  const pillRef = useRef<HTMLButtonElement>(null)
  const wasOpen = useRef(false)
  const opener = useRef<HTMLElement | null>(null)

  // The pill and the panel replace each other, so focus must be moved by hand: into the
  // panel when it opens (it renders after the footer, so tabbing there would cross the
  // whole page), and back to what opened it when it closes.
  useEffect(() => {
    if (open)
      (
        panelRef.current?.querySelector<HTMLElement>('input[name=name]') ??
        panelRef.current?.querySelector<HTMLElement>('.rd-talk__x')
      )?.focus()
    else if (wasOpen.current) (opener.current?.isConnected ? opener.current : pillRef.current)?.focus()
    wasOpen.current = open
  }, [open])

  useEffect(() => {
    const fromHash = () => {
      if (window.location.hash === '#contact') setOpen(true)
    }
    const onClick = (e: MouseEvent) => {
      const a = (e.target as Element | null)?.closest?.('a[href]') as HTMLAnchorElement | null
      if (!a) return
      const u = new URL(a.href, window.location.href)
      if (u.hash === '#contact' && u.pathname === window.location.pathname) {
        e.preventDefault()
        opener.current = a
        setOpen(true)
      }
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }
    fromHash()
    window.addEventListener('hashchange', fromHash)
    document.addEventListener('click', onClick)
    document.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('hashchange', fromHash)
      document.removeEventListener('click', onClick)
      document.removeEventListener('keydown', onKey)
    }
  }, [])

  return (
    <div className={open ? 'rd-talk rd-talk--open' : 'rd-talk'}>
      {/* Phones only (CSS): the open panel is a bottom sheet over a dimmed page; tapping the page closes it. */}
      {open && <div className="rd-talk__scrim" aria-hidden="true" onClick={() => setOpen(false)} />}
      {open ? (
        <section
          className="rd-talk__panel"
          id="rd-talk-panel"
          aria-label="Contact Sarapis"
          ref={panelRef}
        >
          <div className="rd-talk__top">
            <h2 className="rd-talk__title">Building something for the public good?</h2>
            <button
              type="button"
              className="rd-talk__x"
              aria-label="Collapse"
              aria-expanded="true"
              aria-controls="rd-talk-panel"
              onClick={() => setOpen(false)}
            >
              –
            </button>
          </div>
          <ContactForm />
        </section>
      ) : (
        <button
          type="button"
          ref={pillRef}
          className="sds-button sds-button--primary sds-button--md rd-talk__btn"
          aria-expanded="false"
          onClick={() => {
            opener.current = null
            setOpen(true)
          }}
        >
          <span className="rd-talk__dot" />
          Let’s talk
        </button>
      )}
    </div>
  )
}
