import type { ReactNode } from 'react'

/** Layout of the tab pages (Today, Search, Saved, You): one centred column. The reader lays itself out instead. */
export function Page({ children }: { children: ReactNode }) {
  return <div className="mx-auto flex max-w-xl flex-col px-5 pt-7 pb-10 md:px-8 md:pt-10">{children}</div>
}
