import { Monitor, Moon, Sun, type LucideIcon } from 'lucide-react'
import { setThemePreference, useThemePreference, type ThemePreference } from './theme'

const options: { value: ThemePreference; label: string; icon: LucideIcon }[] = [
  { value: 'system', label: 'System', icon: Monitor },
  { value: 'light', label: 'Light', icon: Sun },
  { value: 'dark', label: 'Dark', icon: Moon },
]

/** Segmented control: System, Light, Dark. Native radios, so arrow keys and screen readers work. */
export function ThemePicker() {
  const preference = useThemePreference()
  return (
    <fieldset>
      <legend className="mb-2 text-xs font-semibold tracking-widest text-ink-muted uppercase">Theme</legend>
      <div className="grid w-full max-w-sm grid-cols-3 gap-1 rounded-lg bg-surface p-1">
        {options.map(({ value, label, icon: Icon }) => (
          <label
            key={value}
            className="flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-md px-2 text-sm font-medium text-ink-muted has-checked:bg-accent has-checked:text-on-accent has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-accent not-has-checked:hover:bg-accent-tint"
          >
            <input
              type="radio"
              name="theme"
              value={value}
              checked={preference === value}
              onChange={() => setThemePreference(value)}
              className="sr-only"
            />
            <Icon className="size-4.5 flex-none" strokeWidth={1.75} aria-hidden="true" />
            {label}
          </label>
        ))}
      </div>
      <p className="mt-2 text-sm text-ink-muted">System follows your device's light or dark setting.</p>
    </fieldset>
  )
}
