import type { ReactNode } from 'react'

/** Standard page padding. The reader lays itself out edge to edge instead. */
export function Page({ children }: { children: ReactNode }) {
  return <div className="p-6 md:p-8">{children}</div>
}
