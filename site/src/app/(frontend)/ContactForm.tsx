'use client'

import React, { useState } from 'react'
import Link from 'next/link'

/**
 * The contact form: in the floating "Let's talk" panel on every page, and on /contact itself.
 * POSTs to the anonymous-create `contact-submissions` collection, with a honeypot ("website").
 */
export function ContactForm() {
  const [state, setState] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle')

  const onSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const form = e.currentTarget
    const fd = new FormData(form)
    setState('sending')
    try {
      const res = await fetch('/api/contact-submissions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: fd.get('name'),
          email: fd.get('email'),
          message: fd.get('message'),
          website: fd.get('website') || undefined,
        }),
      })
      if (!res.ok) throw new Error(String(res.status))
      form.reset()
      setState('sent')
    } catch {
      setState('error')
    }
  }

  return state === 'sent' ? (
    <p className="rd-talk__text" role="status">
      <strong>Thanks — we got it.</strong> We read every message and will get back to you
      soon.
    </p>
  ) : (
    <>
      <p className="rd-talk__text">
        Tell us what you’re working on — or how you’d like to collaborate. We work in the
        open with everyone from grassroots groups to government agencies.
      </p>
      <form className="rd-talk__form" onSubmit={onSubmit}>
        <input
          className="rd-talk__input"
          name="name"
          placeholder="Name"
          aria-label="Name"
          required
          maxLength={200}
          autoComplete="name"
        />
        <input
          className="rd-talk__input"
          name="email"
          type="email"
          placeholder="Email"
          aria-label="Email"
          required
          autoComplete="email"
        />
        <textarea
          className="rd-talk__input rd-talk__area"
          name="message"
          placeholder="What are you working on?"
          aria-label="What are you working on?"
          rows={3}
          required
          maxLength={5000}
        />
        {/* Honeypot — hidden from real users; bots that fill it get rejected server-side */}
        <div className="sds-form__hp" aria-hidden="true">
          <label>
            Website
            <input name="website" type="text" tabIndex={-1} autoComplete="off" />
          </label>
        </div>
        <button
          className="sds-button sds-button--primary sds-button--sm rd-talk__send"
          type="submit"
          disabled={state === 'sending'}
        >
          {state === 'sending' ? 'Sending…' : 'Send'}
        </button>
        <p className="rd-formnote">
          <Link href="/privacy">How we handle your information</Link>
        </p>
        {state === 'error' && (
          <span className="sds-form__err rd-talk__err" role="alert">
            Something went wrong — please try again.
          </span>
        )}
      </form>
    </>
  )
}
