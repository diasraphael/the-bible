import { useLiveQuery } from 'dexie-react-hooks'
import { deleteDictionary, getDictionaryInfo } from '../../db/dictionary-store'
import { dictionaryDownload, startDictionaryDownload } from '../download/download-manager'
import { useLatestManifest } from '../download/use-manifest'
import { StudyDownload } from './study-download'

const count = new Intl.NumberFormat('en-US')

/** Easton's Bible Dictionary on this device: in Profile → Study, and (compact) under "More" until downloaded. */
export function DictionaryDownload({ compact = false }: { compact?: boolean }) {
  const info = useLiveQuery(async () => (await getDictionaryInfo()) ?? null)
  return (
    <StudyDownload
      name="Bible dictionary"
      label="Bible dictionary"
      pitch="Read more about this word in Easton’s Bible Dictionary (1897). Download it once, then use it offline."
      about="Easton’s Bible Dictionary (1897): people, places and words of the Bible"
      amount={(data) => `${count.format(data.entries)} articles from Easton’s (1897)`}
      downloadId={dictionaryDownload}
      info={info}
      entry={useLatestManifest()?.dictionary}
      start={startDictionaryDownload}
      remove={deleteDictionary}
      compact={compact}
    />
  )
}
