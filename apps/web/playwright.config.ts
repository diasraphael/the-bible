import { defineConfig, devices } from '@playwright/test'

/**
 * End-to-end tests against the production build with its service worker (`vite preview`),
 * so offline behaviour is the real thing. Run with `npm run test:e2e` (builds first).
 *
 * Firefox, because current Playwright Chromium needs macOS 13+; on older macOS install it with
 * `PLAYWRIGHT_HOST_PLATFORM_OVERRIDE=mac14 npx playwright install firefox`.
 */
export default defineConfig({
  testDir: 'e2e',
  testMatch: '**/*.e2e.ts',
  fullyParallel: true,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? 'github' : 'list',
  timeout: 60_000,
  use: {
    baseURL: 'http://localhost:4174',
    trace: 'retain-on-failure',
  },
  projects: [
    { name: 'phone', use: { ...devices['Desktop Firefox'], viewport: { width: 390, height: 844 } } },
    { name: 'desktop', use: { ...devices['Desktop Firefox'], viewport: { width: 1280, height: 860 } } },
  ],
  webServer: {
    command: 'npx vite preview --port 4174 --strictPort --bypass-lock',
    url: 'http://localhost:4174',
    reuseExistingServer: !process.env.CI,
  },
})
