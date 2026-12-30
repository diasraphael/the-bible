/**
 * The app's mark: a closed book with a cross, drawn like the app's other icons (lines in the
 * accent color, burgundy in light mode and gold in dark mode) over a soft tint of it.
 */
export function BibleMark({ className = '' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H19a1 1 0 0 1 1 1v18a1 1 0 0 1-1 1H6.5a1 1 0 0 1 0-5H20" fill="currentColor" fillOpacity="0.12" />
      <path d="M12 6v8M9.25 8.75h5.5" />
    </svg>
  )
}
