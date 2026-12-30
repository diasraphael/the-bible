import { useLiveQuery } from 'dexie-react-hooks'
import { deleteCrossReferences, getCrossReferencesInfo } from '../../db/cross-references-store'
import { crossReferencesDownload, startCrossReferencesDownload } from '../download/download-manager'
import { useLatestManifest } from '../download/use-manifest'
import { StudyDownload } from '../study/study-download'

const count = new Intl.NumberFormat('en-US')

/** Cross references on this device: in Profile → Study, and (compact) in the verse panel until downloaded. */
export function CrossReferencesDownload({ compact = false }: { compact?: boolean }) {
  const info = useLiveQuery(async () => (await getCrossReferencesInfo()) ?? null)
  return (
    <StudyDownload
      name="Cross references"
      label="cross references"
      pitch="See related verses across the Bible. Download them once, then use them offline."
      about="Related verses for every verse, with any Bible"
      amount={(data) => `${count.format(data.references)} links between verses`}
      downloadId={crossReferencesDownload}
      info={info}
      entry={useLatestManifest()?.crossReferences}
      start={startCrossReferencesDownload}
      remove={deleteCrossReferences}
      compact={compact}
    />
  )
}
