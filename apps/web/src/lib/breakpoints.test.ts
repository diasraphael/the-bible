/// <reference types="node" />
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { breakpoints, mediaQuery } from './breakpoints.ts'

describe('breakpoints', () => {
  it('match the Tailwind theme, so classes and code switch at the same widths', () => {
    const css = readFileSync(new URL('../styles/index.css', import.meta.url), 'utf8')
    const theme = Object.fromEntries([...css.matchAll(/--breakpoint-([\w]+):\s*([\d.]+)rem;/g)].map((m) => [m[1], Number(m[2])]))
    expect(theme).toEqual(breakpoints)
  })

  it('write media queries', () => {
    expect(mediaQuery('lg')).toBe('(min-width: 70rem)')
  })
})
