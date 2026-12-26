import { BookOpen } from 'lucide-react'
import { useNavigate } from 'react-router'
import { pageFrame } from '../../components/page'
import { BibleVersions } from './bible-versions'

/** First run: shown instead of the app until a translation is on the device. */
export function WelcomePage() {
  const navigate = useNavigate()
  return (
    // The tab pages' frame. Wide screens: the welcome beside the list of Bibles.
    <main
      id="main"
      className={`${pageFrame} flex min-h-dvh flex-col lg:grid lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start lg:gap-12`}
    >
      <div className="lg:sticky lg:top-12">
        <BookOpen className="size-10 text-accent" strokeWidth={1.5} aria-hidden="true" />
        <h1 className="mt-6 text-3xl leading-tight font-semibold tracking-tight md:text-title md:leading-[1.1]">
          Download a Bible to read offline
        </h1>
        <p className="mt-3 text-lg text-ink-muted">
          Choose a translation. Once it's on this device, reading, search and your notes work without internet.
        </p>
      </div>
      <div className="mt-10 lg:mt-0">
        <BibleVersions onDownloaded={() => navigate('/', { replace: true })} />
      </div>
    </main>
  )
}
