import { setLineSpacing, useLineSpacing, type LineSpacing } from './line-spacing'

const options: { value: LineSpacing; label: string; gap: string }[] = [
  { value: 'compact', label: 'Compact', gap: 'gap-[2px]' },
  { value: 'normal', label: 'Normal', gap: 'gap-[4px]' },
  { value: 'relaxed', label: 'Relaxed', gap: 'gap-[6px]' },
]

/** Compact, Normal or Relaxed, each drawn as three lines at its spacing. Native radios, like the theme picker. */
export function SpacingPicker() {
  const spacing = useLineSpacing()
  return (
    <fieldset>
      <legend className="mb-2 text-xs font-semibold tracking-widest text-ink-muted uppercase">Line spacing</legend>
      <div className="grid w-full max-w-sm grid-cols-3 gap-1 rounded-lg bg-surface p-1">
        {options.map(({ value, label, gap }) => (
          <label
            key={value}
            className="flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-md px-1.5 text-sm font-medium text-ink-muted has-checked:bg-accent has-checked:text-on-accent has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-accent not-has-checked:hover:bg-accent-tint"
          >
            <input
              type="radio"
              name="line-spacing"
              value={value}
              checked={spacing === value}
              onChange={() => setLineSpacing(value)}
              className="sr-only"
            />
            <span className={`flex w-3.5 flex-none flex-col ${gap}`} aria-hidden="true">
              <span className="h-[1.5px] rounded-full bg-current" />
              <span className="h-[1.5px] rounded-full bg-current" />
              <span className="h-[1.5px] rounded-full bg-current" />
            </span>
            {label}
          </label>
        ))}
      </div>
    </fieldset>
  )
}
