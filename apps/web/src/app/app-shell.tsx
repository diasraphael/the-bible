import {
  BookOpen,
  Bookmark,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  Sun,
  User,
  type LucideIcon,
} from 'lucide-react'
import { useEffect } from 'react'
import { Link, NavLink, Outlet } from 'react-router'
import { loadManifest } from '../features/download/use-manifest'
import { setSidebarMode, useSidebarMode } from './sidebar'
import { BibleMark } from '../components/bible-mark'
import { OfflineBadge } from '../features/pwa/offline-badge'

type NavItem = {
  to: string
  label: string
  icon: LucideIcon
  /** Pushed to the bottom of the sidebar and rail. */
  atEnd?: boolean
}

const navItems: NavItem[] = [
  { to: '/', label: 'Today', icon: Sun },
  { to: '/read', label: 'Read', icon: BookOpen },
  { to: '/search', label: 'Search', icon: Search },
  { to: '/saved', label: 'Saved', icon: Bookmark },
  { to: '/you', label: 'Profile', icon: User, atEnd: true },
]

/*
 * Phone: bottom tab bar.
 * md (tablet): icon rail on the inline-start side.
 * lg (desktop): full sidebar with labels and brand, or (the user's choice) icons only. The
 * column's width animates between the two while the labels fade; the icons keep their place.
 */
export function AppShell() {
  // Bring downloaded Bibles' credits and names up to date, and learn about newer texts. Offline
  // or on error nothing changes.
  useEffect(() => {
    loadManifest().catch(() => undefined)
  }, [])
  const collapsed = useSidebarMode() === 'icons'
  // Labels stay in the page (screen readers still read them); collapsed, they fade and are clipped.
  const labelClass = `md:sr-only lg:not-sr-only lg:whitespace-nowrap lg:transition-opacity lg:duration-200 motion-reduce:transition-none ${
    collapsed ? 'lg:opacity-0' : ''
  }`

  // From lg the sidebar is 12.875rem: wide enough that The Holy Bible has the same room on both sides.
  return (
    <div
      className={`grid min-h-dvh grid-cols-[minmax(0,1fr)] grid-rows-[1fr_auto] md:grid-cols-[4.5rem_minmax(0,1fr)] md:grid-rows-1 lg:transition-[grid-template-columns] lg:duration-300 lg:ease-out motion-reduce:transition-none ${
        collapsed ? '' : 'lg:grid-cols-[12.875rem_minmax(0,1fr)]'
      }`}
    >
      <a
        className="sr-only focus:not-sr-only focus:absolute focus:start-2 focus:top-2 focus:z-10 focus:rounded-sm focus:bg-accent focus:px-4 focus:py-2 focus:text-on-accent"
        href="#main"
      >
        Skip to content
      </a>

      <nav
        aria-label="Primary"
        className="sticky bottom-0 z-10 row-start-2 border-t border-line bg-canvas px-2 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] md:top-0 md:bottom-auto md:col-start-1 md:row-start-1 md:flex md:h-dvh md:flex-col md:items-center md:gap-6 md:border-t-0 md:border-e md:py-6 lg:items-stretch lg:overflow-hidden lg:px-3"
      >
        {/* The app's name leads home, to Today. */}
        <Link
          to="/"
          title="The Holy Bible: Today"
          className="hidden items-center gap-2 rounded-md text-lg font-semibold text-accent hover:opacity-80 md:flex lg:px-3"
        >
          <BibleMark className="size-6.5 flex-none" />
          <span className={labelClass}>The Holy Bible</span>
        </Link>

        <ul className="grid grid-cols-5 gap-1 md:flex md:w-full md:flex-1 md:flex-col md:gap-2">
          {navItems.map(({ to, label, icon: Icon, atEnd }) => (
            <li key={to} className={atEnd ? 'md:mt-auto' : undefined}>
              <NavLink
                to={to}
                end={to === '/'}
                title={collapsed ? label : undefined}
                className="flex min-h-11 flex-col items-center justify-center gap-1 rounded-lg px-1 py-2 text-xs font-medium text-ink-muted not-aria-[current=page]:hover:bg-surface aria-[current=page]:bg-accent-tint aria-[current=page]:font-bold aria-[current=page]:text-accent md:mx-auto md:size-11 md:flex-row md:rounded-md md:p-0 md:aria-[current=page]:bg-accent md:aria-[current=page]:text-on-accent lg:mx-0 lg:w-auto lg:justify-start lg:gap-3 lg:px-3 lg:text-base"
              >
                <Icon className="size-6 flex-none" strokeWidth={1.75} aria-hidden="true" />
                <span className={labelClass}>{label}</span>
              </NavLink>
            </li>
          ))}
          <li className="hidden lg:block">
            <button
              type="button"
              onClick={() => setSidebarMode(collapsed ? 'full' : 'icons')}
              aria-expanded={!collapsed}
              title={collapsed ? 'Show labels' : undefined}
              className="flex min-h-11 w-full items-center gap-3 rounded-md px-3 text-base font-medium text-ink-muted hover:bg-surface hover:text-ink"
            >
              {collapsed ? (
                <PanelLeftOpen className="size-6 flex-none" strokeWidth={1.75} aria-hidden="true" />
              ) : (
                <PanelLeftClose className="size-6 flex-none" strokeWidth={1.75} aria-hidden="true" />
              )}
              <span className={labelClass}>{collapsed ? 'Show labels' : 'Hide labels'}</span>
            </button>
          </li>
        </ul>
      </nav>

      <main id="main" className="row-start-1 min-w-0 md:col-start-2">
        <OfflineBadge />
        <Outlet />
      </main>
    </div>
  )
}
