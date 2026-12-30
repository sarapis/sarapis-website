import { describe, expect, it } from 'vitest'
import { nodeText, pageSections } from '@/utilities/pageSections'

const t = (text: string) => ({ type: 'text', text })
const p = (text: string) => ({ type: 'paragraph', children: text ? [t(text)] : [] })
const h = (tag: string, text: string) => ({ type: 'heading', tag, children: [t(text)] })
const link = (text: string, url: string) => ({ type: 'paragraph', children: [{ type: 'link', fields: { url }, children: [t(text)] }] })
const content = (...children: any[]) => ({ blockType: 'content', columns: [{ richText: { root: { children } } }] })
const posts = (heading: string, ...ids: number[]) => ({
  blockType: 'archive', populateBy: 'selection', introContent: { root: { children: [h('h2', heading)] } },
  selectedDocs: ids.map((id) => ({ relationTo: 'posts', value: { id } })),
})
const parse = (title: string, ...layout: any[]) => pageSections({ title, hero: { type: 'none' }, layout } as any)
const LONG = 'A long remark that is a statement of its own rather than the name of a section, so it is set as one.'

describe('pageSections', () => {
  it('reads a focus-area page', () => {
    const r = parse('Work', content(p('Work'), h('h3', 'Our lead.'), p('Intro.'), link('GET IN TOUCH', '/contact/')), posts('Recent Work', 1, 2), content(h('h4', LONG)), content(h('h4', 'Work with Sarapis'), p('Go.')))
    expect(r.lead).toBe('Our lead.')
    expect(r.intro.map(nodeText)).toEqual(['Intro.'])
    expect(r.sections.map((s) => s.kind)).toEqual(['posts', 'statement', 'cta'])
  })

  it('reads the contact page, keeping every reason as a section', () => {
    const r = parse("Let's Talk", content(p('Get in Touch'), h('h3', 'We love it.'), h('h4', 'Work with Sarapis'), p('a'), link('Get in Touch', '/contact/business/'), h('h4', 'Media'), p('b'), p(''), h('h3', 'NYC'), p('c')))
    expect(r.kicker).toBe('Get in Touch')
    expect(r.sections.map((s) => (s.kind === 'text' ? [s.tag, s.heading, s.body.map(nodeText).join()] : s.kind))).toEqual([
      ['h4', 'Work with Sarapis', 'a'], ['h4', 'Media', 'b'], ['h3', 'NYC', 'c'],
    ])
  })

  it('never drops text or blocks it does not recognise', () => {
    const cta = { blockType: 'cta' }
    const r = parse('X', content(h('h3', 'Lead'), h('h3', 'New'), p('Short'), link('Elsewhere', 'https://example.com')), cta, content(p('After')))
    const all = JSON.stringify(r)
    for (const s of ['Lead', 'New', 'Short', 'Elsewhere', 'After']) expect(all).toContain(s)
    // and it stays in its place: 'After' follows the block, it does not join the introduction
    expect(r.sections.slice(-2)).toEqual([{ kind: 'block', block: cta }, expect.objectContaining({ kind: 'text', heading: '' })])
  })

  it('copes with an empty page', () => {
    expect(parse('X')).toEqual({ kicker: '', lead: '', intro: [], sections: [] })
  })
})
