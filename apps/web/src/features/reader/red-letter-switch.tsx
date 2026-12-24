import { setRedLetter, useRedLetter } from './red-letter'

/** On/off switch for words of Jesus in red. A native checkbox with role="switch". */
export function RedLetterSwitch() {
  const on = useRedLetter() === 'on'
  return (
    <label className="flex min-h-11 cursor-pointer items-center justify-between gap-3">
      <span>
        <span className="block text-[0.9375rem] font-medium">Words of Jesus in color</span>
        <span className="block text-sm text-ink-muted">
          Like a <span className="text-wj">red-letter</span> Bible
        </span>
      </span>
      <input
        type="checkbox"
        role="switch"
        checked={on}
        onChange={(event) => setRedLetter(event.target.checked ? 'on' : 'off')}
        className="peer sr-only"
      />
      <span
        aria-hidden="true"
        className="relative h-7 w-12 flex-none rounded-full bg-line transition-colors peer-checked:bg-accent peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-accent after:absolute after:start-0.5 after:top-0.5 after:size-6 after:rounded-full after:bg-canvas after:shadow-sm after:transition-transform peer-checked:after:translate-x-5 rtl:peer-checked:after:-translate-x-5"
      />
    </label>
  )
}
