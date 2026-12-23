import { Page } from '../../components/page'
import { PageTitle } from '../../components/page-title'
import { BibleVersions } from '../download/bible-versions'
import { InstallHint } from '../pwa/install-hint'
import { ThemePicker } from '../theme/theme-picker'

export function YouPage() {
  return (
    <Page>
      <PageTitle>You</PageTitle>
      <div className="mt-8 flex max-w-xl flex-col gap-12">
        <InstallHint />
        <section aria-labelledby="you-bibles">
          <h2 id="you-bibles" className="mb-4 text-xl font-semibold">
            Bibles
          </h2>
          <BibleVersions allowDelete />
        </section>
        <section aria-label="Appearance">
          <ThemePicker />
        </section>
      </div>
    </Page>
  )
}
