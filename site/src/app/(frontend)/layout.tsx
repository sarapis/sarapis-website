import type { Metadata } from 'next'

import { cn } from '@/utilities/ui'
import { GeistMono } from 'geist/font/mono'
import { GeistSans } from 'geist/font/sans'
import { DM_Serif_Display, Fraunces, Marcellus, Space_Mono } from 'next/font/google'
import React from 'react'

const fraunces = Fraunces({
  subsets: ['latin'],
  axes: ['opsz'], // optical size: large headings get the tighter, higher-contrast cut (as in the design)
  variable: '--font-fraunces',
  display: 'swap',
})

const spaceMono = Space_Mono({
  subsets: ['latin'],
  weight: ['400', '700'],
  variable: '--font-space-mono',
  display: 'swap',
})

const marcellus = Marcellus({
  subsets: ['latin'],
  weight: ['400'],
  variable: '--font-marcellus',
  display: 'swap',
})

// WeGovNYC's own wordmark face, for its project card until it has a logo file
const dmSerifDisplay = DM_Serif_Display({
  subsets: ['latin'],
  weight: ['400'],
  variable: '--font-dm-serif',
  display: 'swap',
})

import { AdminBar } from '@/components/AdminBar'
import { Providers } from '@/providers'
import { InitTheme } from '@/providers/Theme/InitTheme'
import { pageMeta } from '@/utilities/pageMeta'
import { draftMode } from 'next/headers'

import './globals.css'
import { Analytics } from './Analytics'
import { getServerSideURL } from '@/utilities/getURL'

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const { isEnabled } = await draftMode()

  return (
    <html className={cn(GeistSans.variable, GeistMono.variable, fraunces.variable, spaceMono.variable, marcellus.variable, dmSerifDisplay.variable)} lang="en" suppressHydrationWarning>
      <head>
        <InitTheme />
        <link href="/favicon.ico" rel="icon" sizes="32x32" />
        <link href="/favicon.svg" rel="icon" type="image/svg+xml" />
        <link href="/apple-touch-icon.png" rel="apple-touch-icon" />
      </head>
      <body>
        <Providers>
          <AdminBar
            adminBarProps={{
              preview: isEnabled,
            }}
          />

          {children}
        </Providers>
        <Analytics />
      </body>
    </html>
  )
}

// Defaults only. Every public page sets its own through pageMeta() (Next replaces,
// rather than merges, a parent's openGraph/twitter), and its own canonical URL.
const { title, description, openGraph, twitter } = pageMeta({ path: '/' })
export const metadata: Metadata = {
  metadataBase: new URL(getServerSideURL()),
  applicationName: 'Sarapis',
  title,
  description,
  openGraph: { ...openGraph, url: undefined },
  twitter,
}
