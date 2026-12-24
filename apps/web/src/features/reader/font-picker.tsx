import { setReadingFont, useReadingFont, type ReadingFont } from './reading-font'

const options: { value: ReadingFont; label: string; className: string }[] = [
  { value: 'serif', label: 'Serif', className: 'font-reading' },
  { value: 'sans', label: 'Sans', className: 'font-sans' },
]

/** Serif or Sans for Bible text, each label set in its own typeface. Native radios, like the theme picker. */
export function FontPicker() {
  const font = useReadingFont()
  return (
    <fieldset>
      <legend className="mb-2 text-xs font-semibold tracking-widest text-ink-muted uppercase">Font</legend>
      <div className="grid w-full max-w-sm grid-cols-2 gap-1 rounded-lg bg-surface p-1">
        {options.map(({ value, label, className }) => (
          <label
            key={value}
            className="flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-md px-2 text-ink-muted has-checked:bg-accent has-checked:text-on-accent has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-accent not-has-checked:hover:bg-accent-tint"
          >
            <input
              type="radio"
              name="reading-font"
              value={value}
              checked={font === value}
              onChange={() => setReadingFont(value)}
              className="sr-only"
            />
            <span className={`${className} text-lg`} aria-hidden="true">
              Aa
            </span>
            <span className={`${className} text-[0.9375rem] font-medium`}>{label}</span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}
