import { Page } from '../../components/page'
import { PageTitle } from '../../components/page-title'
import { CrossReferencesDownload } from '../cross-references/cross-references-download'
import { WordStudyDownload } from '../study/word-study-download'
import { DictionaryDownload } from '../study/dictionary-download'
import { BibleVersions } from '../download/bible-versions'
import { InstallHint } from '../pwa/install-hint'
import { AlignPicker } from '../reader/align-picker'
import { FontPicker } from '../reader/font-picker'
import { LayoutPicker } from '../reader/layout-picker'
import { ReaderSwitches } from '../reader/reader-switches'
import { SpacingPicker } from '../reader/spacing-picker'
import { ThemePicker } from '../theme/theme-picker'
import { AccountSection } from './account-section'

export function YouPage() {
  return (
    // Wide screens: the Bibles and study downloads beside the reading settings.
    <Page>
      <PageTitle>Profile</PageTitle>
      <div className="mt-8 flex flex-col gap-12 lg:grid lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:items-start lg:gap-x-12 lg:gap-y-10">
        <div className="empty:hidden lg:col-span-2">
          <InstallHint />
        </div>
        <div className="empty:hidden lg:col-span-2">
          <AccountSection />
        </div>
        <section aria-labelledby="you-bibles">
          <h2 id="you-bibles" className="mb-4 text-xl font-semibold">
            Bibles
          </h2>
          <BibleVersions allowDelete scrollAvailable />
          <h3 className="mt-8 mb-1 text-xs font-semibold tracking-widest text-ink-muted uppercase">Study</h3>
          <CrossReferencesDownload />
          <WordStudyDownload />
          <DictionaryDownload />
        </section>
        <section aria-label="Appearance" className="flex flex-col gap-8 lg:rounded-[1.375rem] lg:border lg:border-line lg:p-6">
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
