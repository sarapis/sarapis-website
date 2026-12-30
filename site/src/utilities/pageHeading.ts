import type { Page } from '@/payload-types'

type Node = { type?: string; tag?: string; text?: string; children?: Node[] }

const text = (n: Node): string => n.text ?? (n.children ?? []).map(text).join('')
const norm = (s: string) => s.replace(/\s+/g, ' ').trim().toLowerCase()
const hasH1 = (n: Node): boolean => (n.type === 'heading' && n.tag === 'h1') || (n.children ?? []).some(hasH1)
const root = (rt: unknown) => (rt as { root?: Node } | null | undefined)?.root

/**
 * Pages imported from WordPress kept their body but not their title, so most have no main heading.
 * Returns the heading to show (null when the page already has its own h1) and the blocks to render,
 * without a first line that only repeats the title.
 */
export const pageHeading = (page: Pick<Page, 'title' | 'hero' | 'layout'>) => {
  const layout = page.layout ?? []
  const texts = [
    root(page.hero?.richText),
    ...layout.flatMap((b) => (b.blockType === 'content' ? (b.columns ?? []).map((c) => root(c.richText)) : [])),
  ]
  if (texts.some((r) => r && hasH1(r))) return { heading: null, layout }

  const first = layout[0]
  const column = first?.blockType === 'content' ? first.columns?.[0] : undefined
  const lead = root(column?.richText)?.children?.[0]
  if (first?.blockType !== 'content' || !column?.richText || !lead || norm(text(lead)) !== norm(page.title)) {
    return { heading: page.title, layout }
  }

  const richText = {
    ...column.richText,
    root: { ...column.richText.root, children: column.richText.root.children.slice(1) },
  }
  const trimmed = { ...first, columns: [{ ...column, richText }, ...first.columns!.slice(1)] }
  return { heading: page.title, layout: [trimmed, ...layout.slice(1)] }
}
