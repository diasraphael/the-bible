import type { ReactNode } from 'react'

/** The tab pages' frame: width and padding at each breakpoint. The welcome page uses it too. */
export const pageFrame = 'mx-auto w-full max-w-xl px-5 pt-7 pb-10 md:px-8 md:pt-10 lg:max-w-5xl lg:px-10 lg:pt-12'

/**
 * Layout of the tab pages (Today, Search, Saved, You): one centred column on phones and tablets,
 * widening on wide screens (`lg`), where each page lays out its own columns. `className` adds the
 * page's own spacing or grid. The reader lays itself out instead.
 */
export function Page({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`${pageFrame} flex flex-col ${className}`}>{children}</div>
}
