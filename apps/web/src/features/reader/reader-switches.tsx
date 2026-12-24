import { setRedLetter, useRedLetter } from './red-letter'
import { SettingSwitch } from './setting-switch'
import { setVerseLines, useVerseLines } from './verse-lines'

/** The reader's on/off settings: lines between verses, and words of Jesus in color. */
export function ReaderSwitches() {
  const lines = useVerseLines() === 'on'
  const red = useRedLetter() === 'on'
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
    </div>
  )
}
