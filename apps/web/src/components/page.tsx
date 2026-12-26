import type { ReactNode } from 'react'

/**
 * Layout of the tab pages (Today, Search, Saved, You): one centred column. `wide` pages spread out
 * on wide screens and lay out their own columns there. The reader lays itself out instead.
 */
export function Page({ children, wide = false }: { children: ReactNode; wide?: boolean }) {
  return (
    <div className={`mx-auto flex max-w-xl flex-col px-5 pt-7 pb-10 md:px-8 md:pt-10 ${wide ? 'lg:max-w-5xl lg:px-10 lg:pt-12' : ''}`}>
      {children}
    </div>
  )
}
