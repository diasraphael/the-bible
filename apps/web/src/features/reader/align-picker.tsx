import { AlignJustify, AlignLeft, type LucideIcon } from 'lucide-react'
import { setTextAlign, useTextAlign, type TextAlign } from './text-align'

const options: { value: TextAlign; label: string; icon: LucideIcon }[] = [
  { value: 'left', label: 'Left', icon: AlignLeft },
  { value: 'justify', label: 'Justified', icon: AlignJustify },
]

/** Left or Justified for Bible text. Native radios, like the theme picker. */
export function AlignPicker() {
  const align = useTextAlign()
  return (
    <fieldset>
      <legend className="mb-2 text-xs font-semibold tracking-widest text-ink-muted uppercase">Alignment</legend>
      <div className="grid w-full max-w-sm grid-cols-2 gap-1 rounded-lg bg-surface p-1">
        {options.map(({ value, label, icon: Icon }) => (
          <label
            key={value}
            className="flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-md px-2 text-sm font-medium text-ink-muted has-checked:bg-accent has-checked:text-on-accent has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-accent not-has-checked:hover:bg-accent-tint"
          >
            <input
              type="radio"
              name="text-align"
              value={value}
              checked={align === value}
              onChange={() => setTextAlign(value)}
              className="sr-only"
            />
            <Icon className="size-4.5 flex-none" strokeWidth={1.75} aria-hidden="true" />
            {label}
          </label>
        ))}
      </div>
    </fieldset>
  )
}
