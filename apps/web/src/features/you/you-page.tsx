import { Page } from '../../components/page'
import { PageTitle } from '../../components/page-title'
import { CrossReferencesDownload } from '../cross-references/cross-references-download'
import { WordStudyDownload } from '../study/word-study-download'
import { BibleVersions } from '../download/bible-versions'
import { InstallHint } from '../pwa/install-hint'
import { AlignPicker } from '../reader/align-picker'
import { FontPicker } from '../reader/font-picker'
import { LayoutPicker } from '../reader/layout-picker'
import { ReaderSwitches } from '../reader/reader-switches'
import { SpacingPicker } from '../reader/spacing-picker'
import { ThemePicker } from '../theme/theme-picker'

export function YouPage() {
  return (
    <Page>
      <PageTitle>You</PageTitle>
      <div className="mt-8 flex flex-col gap-12">
        <InstallHint />
        <section aria-labelledby="you-bibles">
          <h2 id="you-bibles" className="mb-4 text-xl font-semibold">
            Bibles
          </h2>
          <BibleVersions allowDelete />
          <h3 className="mt-8 mb-1 text-xs font-semibold tracking-widest text-ink-muted uppercase">Study</h3>
          <CrossReferencesDownload />
          <WordStudyDownload />
        </section>
        <section aria-label="Appearance" className="flex flex-col gap-8">
          <FontPicker />
          <div className="max-w-sm">
            <LayoutPicker />
          </div>
          <SpacingPicker />
          <AlignPicker />
          <div className="max-w-sm">
            <ReaderSwitches />
          </div>
          <ThemePicker />
        </section>
      </div>
    </Page>
  )
}
