import { setVerseLayout, useVerseLayout, type VerseLayout } from './verse-layout'

const options: { value: VerseLayout; label: string }[] = [
  { value: 'paragraphs', label: 'Paragraphs' },
  { value: 'verses', label: 'Verse by verse' },
]

/**
 * Two cards, each with a small preview of how the chapter will look.
 * Native radios, so arrow keys and screen readers work.
 * `onBeforeChange` lets the reader note the verse being read, to stay on it after the change.
 */
export function LayoutPicker({ onBeforeChange }: { onBeforeChange?: () => void }) {
  const layout = useVerseLayout()
  return (
    <fieldset>
      <legend className="mb-2 text-xs font-semibold tracking-widest text-ink-muted uppercase">Layout</legend>
      <div className="grid grid-cols-2 gap-2">
        {options.map(({ value, label }) => (
          <label
            key={value}
            className="flex cursor-pointer flex-col gap-2 rounded-lg border-2 border-transparent bg-surface p-2.5 has-checked:border-accent has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-accent not-has-checked:hover:bg-accent-tint"
          >
            <input
              type="radio"
              name="verse-layout"
              value={value}
              checked={layout === value}
              onChange={() => {
                onBeforeChange?.()
                setVerseLayout(value)
              }}
              className="sr-only"
            />
            <Preview layout={value} />
            <span className="text-sm font-medium">{label}</span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}

const sample = [
  'In the beginning God created the heavens and the earth.',
  'The earth was formless and empty.',
  'God said, “Let there be light.”',
]

function Preview({ layout }: { layout: VerseLayout }) {
  const verses = sample.map((text, index) => (
    <span key={index} className={layout === 'verses' ? 'relative block truncate ps-2' : undefined}>
      <sup className={`font-semibold text-ink-muted ${layout === 'verses' ? 'absolute start-0 top-[0.9em]' : 'me-0.5'}`}>{index + 1}</sup>
      {text}{' '}
    </span>
  ))
  return (
    <span
      aria-hidden="true"
      className={`block h-[4.1rem] overflow-hidden rounded-md bg-canvas px-2 py-1.5 text-[0.625rem] leading-[1.6] text-ink ${layout === 'verses' ? 'space-y-0.5' : ''}`}
    >
      {verses}
    </span>
  )
}
