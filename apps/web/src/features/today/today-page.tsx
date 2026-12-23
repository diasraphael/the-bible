import { Page } from '../../components/page'
import { PageTitle } from '../../components/page-title'
import { InstallHint } from '../pwa/install-hint'

export function TodayPage() {
  return (
    <Page>
      <PageTitle>Today</PageTitle>
      <div className="mt-8 max-w-xl">
        <InstallHint />
      </div>
    </Page>
  )
}
