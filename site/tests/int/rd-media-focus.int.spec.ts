import { describe, expect, it } from 'vitest'
import { mediaFocus, postCardImage } from '@/app/(frontend)/rd'

describe('mediaFocus', () => {
  it('leaves an image with no focal point centred, not cropped to the top-left', () => {
    expect(mediaFocus({ url: '/a.jpg', focalX: null, focalY: null })).toBeUndefined()
    expect(mediaFocus({ url: '/a.jpg' })).toBeUndefined()
    expect(mediaFocus({ url: '/a.jpg', focalX: '', focalY: '' })).toBeUndefined()
    expect(postCardImage({ heroImage: { url: '/a.jpg', focalX: null, focalY: null } }).focus).toBeUndefined()
  })
  it('keeps a real focal point, including one at 0', () => {
    expect(mediaFocus({ url: '/a.jpg', focalX: 0, focalY: 0 })).toBe('0% 0%')
    expect(mediaFocus({ url: '/a.jpg', focalX: 30, focalY: 70 })).toBe('30% 70%')
    expect(mediaFocus({ url: '/a.jpg', focalX: 50, focalY: 50 })).toBeUndefined()
  })
})
