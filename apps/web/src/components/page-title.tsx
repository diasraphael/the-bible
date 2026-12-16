export function PageTitle({ children }: { children: string }) {
  return (
    <h1 className="text-title leading-[1.1] font-semibold tracking-tight">
      {children}
    </h1>
  )
}
