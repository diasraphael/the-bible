import { BrowserRouter, Navigate, Route, Routes } from 'react-router'
import { LibraryPage } from '../features/library/library-page'
import { ReaderPage } from '../features/reader/reader-page'
import { SearchPage } from '../features/search/search-page'
import { TodayPage } from '../features/today/today-page'
import { YouPage } from '../features/you/you-page'
import { AppShell } from './app-shell'

export function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<AppShell />}>
          <Route index element={<TodayPage />} />
          <Route path="read" element={<ReaderPage />} />
          <Route path="search" element={<SearchPage />} />
          <Route path="saved" element={<LibraryPage />} />
          <Route path="you" element={<YouPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}
