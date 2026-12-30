import React from 'react'
import RichText from '@/components/RichText'
import type { RichNode } from '@/utilities/pageSections'

/** Paragraphs from a CMS page, in the site's own text style. */
export function Copy({ nodes, className = '' }: { nodes: RichNode[]; className?: string }) {
  if (!nodes.length) return null
  const data = { root: { type: 'root', format: '', indent: 0, version: 1, direction: 'ltr', children: nodes } } as any
  return (
    <div className={`rd-copy ${className}`}>
      <RichText data={data} enableGutter={false} enableProse={false} />
    </div>
  )
}
