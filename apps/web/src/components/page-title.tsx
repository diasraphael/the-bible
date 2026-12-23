/** Title of a tab page, the same on every tab. */
export function PageTitle({ children }: { children: string }) {
  return <h1 className="text-4xl font-medium tracking-tight">{children}</h1>
}
