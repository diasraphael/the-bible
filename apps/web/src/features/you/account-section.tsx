import { CloudOff, LoaderCircle, Mail, RotateCw, UserRound } from 'lucide-react'
import { useEffect, useId, useState, type FormEvent } from 'react'
import { sendSignInLink, signInWithPassword, signOut, signUp, useAccount } from '../../account/account'
import { pendingChanges, syncNow, useSyncStatus, type SyncStatus } from '../../sync/sync-runner'

/**
 * The account, at the top of Profile. Signed out: what an account is for, and the sign-in form.
 * Signed in: who, whether everything is saved to the account, Sync now and Sign out. The account
 * is the one the user's other apps (Roots) use, and the session is shared with them.
 */
export function AccountSection() {
  const account = useAccount()
  if (account.status === 'unavailable') return null
  return (
    <section aria-labelledby="account-title" className="rounded-[1.375rem] border border-line p-5 md:p-6">
      <h2 id="account-title" className="flex items-center gap-2 text-xl font-semibold">
        <UserRound className="size-5.5 text-accent" strokeWidth={1.75} aria-hidden="true" />
        Account
      </h2>
      {account.status === 'loading' ? (
        <p className="mt-3 text-sm text-ink-muted">Checking your sign-in…</p>
      ) : account.status === 'signedIn' ? (
        <SignedIn email={account.user.email} />
      ) : (
        <SignInForm />
      )}
    </section>
  )
}

function SignedIn({ email }: { email: string }) {
  const status = useSyncStatus()
  const [leaving, setLeaving] = useState(false)

  async function leave() {
    setLeaving(true)
    // Send what is still waiting first, so nothing is lost.
    await syncNow()
    const waiting = await pendingChanges()
    const sure =
      waiting === 0 ||
      confirm(
        `${waiting} ${waiting === 1 ? 'change is' : 'changes are'} not saved to your account yet (you seem to be offline). Signing out removes ${waiting === 1 ? 'it' : 'them'} from this device. Sign out anyway?`,
      )
    if (sure) await signOut()
    setLeaving(false)
  }

  return (
    <div className="mt-3 max-w-xl">
      <p className="text-sm text-ink-muted">
        Signed in as <span className="font-semibold text-ink">{email}</span>
      </p>
      <p className="mt-1 text-sm text-ink-muted">
        Your highlights, bookmarks, notes and reading place are kept in your account, on every device you sign in on. The same account works in Roots.
      </p>
      <SyncLine status={status} />
      <div className="mt-4 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => void syncNow()}
          disabled={status.state === 'syncing'}
          className="flex h-11 items-center gap-2 rounded-full bg-surface px-4 text-sm font-semibold hover:bg-accent-tint disabled:opacity-50"
        >
          <RotateCw className="size-4.5" strokeWidth={2} aria-hidden="true" />
          Sync now
        </button>
        <button
          type="button"
          onClick={() => void leave()}
          disabled={leaving}
          className="h-11 rounded-full px-4 text-sm font-semibold text-ink-muted hover:bg-surface disabled:opacity-50"
        >
          Sign out
        </button>
      </div>
      <p className="mt-2 text-xs text-ink-muted">Signing out removes them from this device; they stay in your account.</p>
    </div>
  )
}

const timeFormat = new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit' })

/** How sync is going, announced politely to screen readers. */
function SyncLine({ status }: { status: SyncStatus }) {
  // "Saved just now" ages without a new status, so tick once a minute.
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 60_000)
    return () => clearInterval(timer)
  }, [])
  const text =
    status.state === 'syncing' || status.state === 'off'
      ? 'Syncing…'
      : status.state === 'synced'
        ? now - status.at < 60_000
          ? 'Everything is saved to your account.'
          : `Everything is saved to your account (last checked ${timeFormat.format(status.at)}).`
        : status.state === 'offline'
          ? 'Offline. Your changes are kept here and saved to your account when you are back online.'
          : `Could not sync: ${status.message}. Your changes are kept here; it tries again by itself.`
  return (
    <p role="status" className={`mt-3 flex items-start gap-2 text-sm ${status.state === 'failed' ? 'text-accent' : 'text-ink'}`}>
      {status.state === 'syncing' ? (
        <LoaderCircle className="mt-0.5 size-4 flex-none animate-spin" strokeWidth={2} aria-hidden="true" />
      ) : status.state === 'offline' ? (
        <CloudOff className="mt-0.5 size-4 flex-none" strokeWidth={2} aria-hidden="true" />
      ) : null}
      {text}
    </p>
  )
}

type Mode = 'signIn' | 'create'

function SignInForm() {
  const [mode, setMode] = useState<Mode>('signIn')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState<{ kind: 'error' | 'info'; text: string } | null>(null)
  const emailId = useId()
  const passwordId = useId()

  async function submit(event: FormEvent) {
    event.preventDefault()
    setBusy(true)
    setMessage(null)
    if (mode === 'signIn') {
      const error = await signInWithPassword(email.trim(), password)
      if (error) setMessage({ kind: 'error', text: error })
    } else {
      const { error, needsConfirmation } = await signUp(email.trim(), password)
      if (error) setMessage({ kind: 'error', text: error })
      else if (needsConfirmation) setMessage({ kind: 'info', text: `Almost done: open the link we sent to ${email.trim()} to finish making your account.` })
    }
    setBusy(false)
  }

  async function emailLink() {
    if (!email.trim()) {
      setMessage({ kind: 'error', text: 'Type your email first, then we can send you a link.' })
      return
    }
    setBusy(true)
    setMessage(null)
    const error = await sendSignInLink(email.trim())
    setMessage(error ? { kind: 'error', text: error } : { kind: 'info', text: `We sent a sign-in link to ${email.trim()}. Open it on this device.` })
    setBusy(false)
  }

  return (
    <div className="mt-3 max-w-md">
      <p className="text-sm text-ink-muted">
        Sign in to keep your highlights, bookmarks, notes and reading place on all your devices. Use the same account as Roots. Without one, everything stays on this device.
      </p>
      <form onSubmit={(event) => void submit(event)} className="mt-4 flex flex-col gap-3">
        <div>
          <label htmlFor={emailId} className="text-sm font-semibold">
            Email
          </label>
          <input
            id={emailId}
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            className="mt-1 block h-11 w-full rounded-md border border-line bg-canvas px-3.5 text-base focus:border-accent focus:outline-none"
          />
        </div>
        <div>
          <label htmlFor={passwordId} className="text-sm font-semibold">
            Password
          </label>
          <input
            id={passwordId}
            type="password"
            autoComplete={mode === 'signIn' ? 'current-password' : 'new-password'}
            required
            minLength={mode === 'create' ? 8 : undefined}
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            className="mt-1 block h-11 w-full rounded-md border border-line bg-canvas px-3.5 text-base focus:border-accent focus:outline-none"
          />
        </div>
        {message && (
          <p role={message.kind === 'error' ? 'alert' : 'status'} className={`text-sm ${message.kind === 'error' ? 'text-accent' : 'text-ink'}`}>
            {message.text}
          </p>
        )}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="submit"
            disabled={busy}
            className="h-11 rounded-full bg-accent px-5 text-sm font-semibold text-on-accent hover:bg-accent-hover disabled:opacity-50"
          >
            {mode === 'signIn' ? 'Sign in' : 'Create account'}
          </button>
          <button
            type="button"
            onClick={() => {
              setMode(mode === 'signIn' ? 'create' : 'signIn')
              setMessage(null)
            }}
            className="h-11 rounded-full px-4 text-sm font-semibold text-ink-muted hover:bg-surface"
          >
            {mode === 'signIn' ? 'New here? Create an account' : 'Have an account? Sign in'}
          </button>
        </div>
      </form>
      <div className="mt-4 border-t border-line pt-4">
        <button
          type="button"
          onClick={() => void emailLink()}
          disabled={busy}
          className="flex h-11 items-center gap-2 rounded-full border-[1.5px] border-accent px-4 text-sm font-semibold text-accent hover:bg-accent-tint disabled:opacity-50"
        >
          <Mail className="size-4.5" strokeWidth={2} aria-hidden="true" />
          Email me a sign-in link
        </button>
        <p className="mt-1.5 text-xs text-ink-muted">No password needed: open the link and you’re in.</p>
      </div>
    </div>
  )
}
