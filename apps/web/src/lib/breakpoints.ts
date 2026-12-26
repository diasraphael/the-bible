/**
 * The screen widths where the layout changes, in rem. The same names and values are Tailwind's
 * `--breakpoint-*` in `src/styles/index.css` (a test keeps the two in step), so `lg:` in a class
 * and `mediaQuery('lg')` in code switch at the same width.
 *
 * - md (768 px): icon rail instead of bottom tabs; dialogs centred instead of full screen; the verse
 *   sheet starts beside the rail
 * - lg (1120 px): sidebar with labels; verse actions in a side panel; tab pages in two columns
 * - xl (1280 px): wider reading column, arrows in its margins, compare side by side, larger text
 * - 2xl (1440 px): the reader's chapter panel; compare stays side by side beside the verse panel
 * - 3xl (1600 px): the largest default text size
 */
export const breakpoints = { md: 48, lg: 70, xl: 80, '2xl': 90, '3xl': 100 } as const

export type Breakpoint = keyof typeof breakpoints

/** `(min-width: 70rem)` for `lg`: true from that width up, like the class prefix. */
export function mediaQuery(breakpoint: Breakpoint): string {
  return `(min-width: ${breakpoints[breakpoint]}rem)`
}

/** The width in CSS pixels (1rem = 16px), for tests that size the window. */
export function breakpointPx(breakpoint: Breakpoint): number {
  return breakpoints[breakpoint] * 16
}
