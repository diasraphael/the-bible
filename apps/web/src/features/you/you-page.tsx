import { PageTitle } from '../../components/page-title'
import { ThemePicker } from '../theme/theme-picker'

export function YouPage() {
  return (
    <>
      <PageTitle>You</PageTitle>
      <section aria-label="Appearance" className="mt-8">
        <ThemePicker />
      </section>
    </>
  )
}
