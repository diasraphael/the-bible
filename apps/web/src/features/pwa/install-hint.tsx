import { Share, SquarePlus, X } from 'lucide-react'
import { useState, useSyncExternalStore } from 'react'

/**
 * "Add to Home Screen" hint. Matters most on iPhone and iPad: Safari can clear a website's
 * data after about a week without a visit, but not an app added to the Home Screen.
 *
 * - Chrome, Edge, Android: an Install button using the browser's own prompt.
 * - iOS / iPadOS Safari, which has no prompt: how to do it by hand.
 * - Already installed, other browsers, or dismissed: nothing.
 */

type InstallPromptEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> }

const dismissedKey = 'installHintDismissed'
let installPrompt: InstallPromptEvent | null = null
const listeners = new Set<() => void>()
const notify = () => listeners.forEach((listener) => listener())

// The browser fires this once, early; keep it so the button can use it later.
addEventListener('beforeinstallprompt', (event) => {
  event.preventDefault()
  installPrompt = event as InstallPromptEvent
  notify()
})
addEventListener('appinstalled', () => {
  installPrompt = null
  notify()
})

function useInstallPrompt() {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    () => installPrompt,
    () => null,
  )
}

function isInstalled() {
  return matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true
}

function isIosSafari() {
  const ua = navigator.userAgent
  // iPadOS reports itself as a Mac; touch support tells them apart.
  const ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)
  return ios && /Safari/.test(ua) && !/CriOS|FxiOS|EdgiOS/.test(ua)
}

function readDismissed() {
  try {
    return localStorage.getItem(dismissedKey) === '1'
  } catch {
    return false
  }
}

export function InstallHint() {
  const prompt = useInstallPrompt()
  const [dismissed, setDismissed] = useState(readDismissed)

  if (dismissed || isInstalled()) return null
  const ios = isIosSafari()
  if (!prompt && !ios) return null

  function dismiss() {
    setDismissed(true)
    try {
      localStorage.setItem(dismissedKey, '1')
    } catch {
      // Storage blocked: hidden until the page reloads.
    }
  }

  async function install() {
    if (!prompt) return
    await prompt.prompt()
    await prompt.userChoice
    installPrompt = null
    notify()
  }

  return (
    <aside aria-labelledby="install-hint-title" className="relative rounded-lg bg-surface p-4 pe-14">
      <h2 id="install-hint-title" className="font-semibold">
        Add The Holy Bible to your Home Screen
      </h2>
      {ios ? (
        <p className="mt-1 text-sm text-ink-muted">
          Tap <Share className="inline size-4 align-[-0.15em]" strokeWidth={2} aria-label="Share" /> Share, then{' '}
          <SquarePlus className="inline size-4 align-[-0.15em]" strokeWidth={2} aria-hidden="true" /> Add to Home
          Screen. It opens like an app, and Safari keeps your downloaded Bibles.
        </p>
      ) : (
        <>
          <p className="mt-1 text-sm text-ink-muted">It opens like an app and works without internet.</p>
          <button
            type="button"
            onClick={() => void install()}
            className="mt-3 h-11 rounded-full bg-accent px-4 text-sm font-semibold text-on-accent hover:bg-accent-hover"
          >
            Install app
          </button>
        </>
      )}
      <button
        type="button"
        onClick={dismiss}
        aria-label="Dismiss"
        className="absolute end-2 top-2 flex size-11 items-center justify-center rounded-full text-ink-muted hover:bg-canvas"
      >
        <X className="size-5" strokeWidth={1.75} aria-hidden="true" />
      </button>
    </aside>
  )
}
