import { useLiveQuery } from 'dexie-react-hooks'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router'
import { db } from '../db/database'
import { WelcomePage } from '../features/download/welcome-page'
import { UpdatePrompt } from '../features/pwa/update-prompt'
import { LibraryPage } from '../features/library/library-page'
import { ReaderPage, ReadRedirect } from '../features/reader/reader-page'
import { SearchPage } from '../features/search/search-page'
import { TodayPage } from '../features/today/today-page'
import { YouPage } from '../features/you/you-page'
import { AppShell } from './app-shell'

export function App() {
  // undefined while the database opens; then the number of downloaded translations.
  const translationCount = useLiveQuery(() => db.translations.count())

  return (
    // On GitHub Pages the app lives under /the-bible/ (Vite's base); routes stay /read/..., /search, ...
    <BrowserRouter basename={import.meta.env.BASE_URL}>
      <UpdatePrompt />
      {translationCount === undefined ? null : translationCount === 0 ? (
        <WelcomePage />
      ) : (
        <Routes>
          <Route element={<AppShell />}>
            <Route index element={<TodayPage />} />
            <Route path="read" element={<ReadRedirect />} />
            <Route path="read/:translation/:book/:chapter" element={<ReaderPage />} />
            <Route path="search" element={<SearchPage />} />
            <Route path="saved" element={<LibraryPage />} />
            <Route path="you" element={<YouPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Routes>
      )}
    </BrowserRouter>
  )
}
