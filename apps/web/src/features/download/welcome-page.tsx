import { BookOpen } from 'lucide-react'
import { useNavigate } from 'react-router'
import { BibleVersions } from './bible-versions'

/** First run: shown instead of the app until a translation is on the device. */
export function WelcomePage() {
  const navigate = useNavigate()
  return (
    <main id="main" className="mx-auto flex min-h-dvh w-full max-w-lg flex-col px-6 py-12 md:py-20">
      <BookOpen className="size-10 text-accent" strokeWidth={1.5} aria-hidden="true" />
      <h1 className="mt-6 text-3xl leading-tight font-semibold tracking-tight md:text-title md:leading-[1.1]">
        Download a Bible to read offline
      </h1>
      <p className="mt-3 text-lg text-ink-muted">
        Choose a translation. Once it's on this device, reading, search and your notes work without internet.
      </p>
      <div className="mt-10">
        <BibleVersions onDownloaded={() => navigate('/', { replace: true })} />
      </div>
    </main>
  )
}
