import type { Page } from '@/payload-types'

import { pageHeading } from './pageHeading'

type Block = NonNullable<Page['layout']>[number]
export type RichNode = { type?: string; tag?: string; text?: string; children?: RichNode[]; fields?: { url?: string }; [k: string]: unknown }

export type Section =
  | { kind: 'text'; tag: string; heading: string; body: RichNode[] }
  | { kind: 'statement'; text: string }
  | { kind: 'cta'; heading: string; body: RichNode[] }
  | { kind: 'posts'; heading: string; docs: any[] }
  | { kind: 'block'; block: Block }

export const nodeText = (n: RichNode): string => n.text ?? (n.children ?? []).map(nodeText).join('')

/** A paragraph that is only a link to the contact page: the designed pages have their own button for that. */
const isContactLink = (n: RichNode) => {
  const kids = (n.children ?? []).filter((k) => nodeText(k).trim())
  return kids.length === 1 && kids[0].type === 'link' && /^\/contact(\/|$)/.test(kids[0].fields?.url ?? '')
}

/**
 * Reads a CMS page imported from WordPress into the parts the designed templates lay out: its
 * opening line and introduction, then its sections in order. The words stay in the CMS; anything
 * not recognised is passed through as text or as its own block, so an edit never disappears.
 */
export function pageSections(page: Pick<Page, 'title' | 'hero' | 'layout'>) {
  const { layout } = pageHeading(page)
  const sections: Section[] = []
  const intro: RichNode[] = []
  let kicker = ''
  let lead = ''
  // where the next paragraph goes; null after a row of posts or a statement, so it stays in its place
  let into: RichNode[] | null = intro

  for (const block of layout) {
    if (block.blockType === 'archive' && block.populateBy === 'selection') {
      const docs = (block.selectedDocs ?? []).map((d) => d.value).filter((v) => v && typeof v === 'object')
      const heading = ((block.introContent?.root?.children ?? []) as RichNode[]).map(nodeText).join(' ').trim()
      if (docs.length) sections.push({ kind: 'posts', heading: heading || block.blockName || 'Posts', docs })
      into = null
      continue
    }
    if (block.blockType !== 'content') {
      sections.push({ kind: 'block', block })
      into = null
      continue
    }
    for (const node of (block.columns ?? []).flatMap((c) => (c.richText?.root?.children ?? []) as RichNode[])) {
      const text = nodeText(node).trim()
      if (node.type === 'horizontalrule' || (node.type === 'paragraph' && !text) || isContactLink(node)) continue
      if (node.type !== 'heading') {
        if (!lead && !sections.length && !intro.length && !kicker && node.type === 'paragraph' && text.length < 40) kicker = text
        else {
          if (!into) sections.push({ kind: 'text', tag: '', heading: '', body: (into = []) })
          into.push(node)
        }
        continue
      }
      if (!text) continue
      if (!lead && !sections.length) lead = text
      else if (/^work with sarapis$/i.test(text) && node === lastHeading(layout)) {
        into = []
        sections.push({ kind: 'cta', heading: text, body: into })
      } else if (text.length > 80) {
        into = null
        sections.push({ kind: 'statement', text })
      } else {
        into = []
        sections.push({ kind: 'text', tag: node.tag ?? 'h3', heading: text, body: into })
      }
    }
  }
  return { kicker, lead, intro, sections }
}

const lastHeading = (layout: Block[]) =>
  layout
    .flatMap((b) => (b.blockType === 'content' ? (b.columns ?? []).flatMap((c) => (c.richText?.root?.children ?? []) as RichNode[]) : []))
    .filter((n) => n.type === 'heading')
    .at(-1)
