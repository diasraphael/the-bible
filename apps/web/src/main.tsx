import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/dm-sans/wght.css'
import '@fontsource-variable/literata/wght.css'
import '@fontsource-variable/literata/wght-italic.css'
import './styles/index.css'
import { App } from './app/app'
import { initTheme } from './features/theme/theme'
import { startAccount } from './account/account'
import { startSync } from './sync/sync-runner'

initTheme()
// Accounts (shared with the user's other apps) and sync, outside React so a sign-in link works
// on any page, the welcome page too.
startAccount()
startSync()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
