import { setRedLetter, useRedLetter } from './red-letter'
import { SettingSwitch } from './setting-switch'
import { setVerseLines, useVerseLines } from './verse-lines'
import { setWordMarks, useWordMarks } from './word-marks'

/** The reader's on/off settings: lines between verses, words of Jesus in color, and marked words. */
export function ReaderSwitches() {
  const lines = useVerseLines() === 'on'
  const red = useRedLetter() === 'on'
  const marked = useWordMarks() === 'on'
  return (
    <div className="flex flex-col gap-1">
      <SettingSwitch
        label="Lines between verses"
        description="In verse by verse"
        checked={lines}
        onChange={(checked) => setVerseLines(checked ? 'on' : 'off')}
      />
      <SettingSwitch
        label="Words of Jesus in color"
        description={
          <>
            Like a <span className="text-wj">red-letter</span> Bible
          </>
        }
        checked={red}
        onChange={(checked) => setRedLetter(checked ? 'on' : 'off')}
      />
      <SettingSwitch
        label="Mark words with simple meanings"
        description={
          <>
            A <span className="underline decoration-accent/60 decoration-dotted underline-offset-[0.18em]">dotted line</span> under hard words, in English Bibles
          </>
        }
        checked={marked}
        onChange={(checked) => setWordMarks(checked ? 'on' : 'off')}
      />
    </div>
  )
}
