import {
  BookOpen,
  Bookmark,
  Search,
  Sun,
  User,
  type LucideIcon,
} from 'lucide-react'
import { NavLink, Outlet } from 'react-router'
import './app-shell.css'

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
  { to: '/you', label: 'You', icon: User, atEnd: true },
]

export function AppShell() {
  return (
    <div className="app-shell">
      <a className="skip-link" href="#main">
        Skip to content
      </a>

      <nav className="app-nav" aria-label="Primary">
        <div className="app-nav-brand">
          <BookOpen className="app-nav-icon" aria-hidden="true" />
          <span className="app-nav-brand-name">Selah</span>
        </div>

        <ul className="app-nav-list">
          {navItems.map(({ to, label, icon: Icon, atEnd }) => (
            <li key={to} className={atEnd ? 'app-nav-item-end' : undefined}>
              <NavLink to={to} end={to === '/'} className="app-nav-link">
                <Icon className="app-nav-icon" aria-hidden="true" />
                <span className="app-nav-label">{label}</span>
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>

      <main id="main" className="app-main">
        <Outlet />
      </main>
    </div>
  )
}
