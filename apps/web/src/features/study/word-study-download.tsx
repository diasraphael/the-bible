import { useLiveQuery } from 'dexie-react-hooks'
import { deleteWordStudy, getWordStudyInfo } from '../../db/word-study-store'
import { startWordStudyDownload, wordStudyDownload } from '../download/download-manager'
import { useLatestManifest } from '../download/use-manifest'
import { StudyDownload } from './study-download'

const count = new Intl.NumberFormat('en-US')

/** The original words on this device: in Profile → Study, and (compact) in the verse panel until downloaded. */
export function WordStudyDownload({ compact = false }: { compact?: boolean }) {
  const info = useLiveQuery(async () => (await getWordStudyInfo()) ?? null)
  return (
    <StudyDownload
      name="Words in the original"
      label="original words"
      pitch="See the Hebrew and Greek words behind each verse, with their meanings. Download them once, then use them offline."
      about="The Hebrew and Greek behind every verse, with any Bible"
      amount={(data) => `${count.format(data.words)} Hebrew and Greek words`}
      downloadId={wordStudyDownload}
      info={info}
      entry={useLatestManifest()?.wordStudy}
      start={startWordStudyDownload}
      remove={deleteWordStudy}
      compact={compact}
    />
  )
}
