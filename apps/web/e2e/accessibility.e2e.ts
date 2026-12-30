import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'

/** Automated accessibility checks (axe-core, WCAG 2.2 A and AA) on each screen, in both themes. */

const screens = [
  ['Today', './'],
  ['Reader', './read/kjv/psa/23'],
  ['Search results', './search?q=love%20God'],
  ['Search reference', './search?q=John%203:16'],
  ['Search books', './search'],
  ['Saved', './saved'],
  ['Profile', './you'],
] as const

async function scan(page: Page) {
  // Content scrolls under the sticky tab bar, which axe would count as a too-small tap target.
  // Keep the bar in the page flow while scanning, so it and everything else are still checked.
  await page.addStyleTag({ content: 'nav[aria-label="Primary"] { position: static !important }' })
  const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze()
  return results.violations.map((v) => `${v.id}: ${v.help} (${v.nodes.map((n) => n.target.join(' ')).join(', ')})`)
}

// Colors, names and roles are the same at every width, so one width is enough (and saves a few minutes).
test.skip(({ viewport }) => (viewport?.width ?? 0) > 800, 'Scanned at phone width only')

test('welcome screen', async ({ page }) => {
  await page.goto('./')
  await expect(page.getByRole('button', { name: /^Download KJV/ })).toBeVisible()
  expect(await scan(page)).toEqual([])
})

for (const theme of ['light', 'dark'] as const) {
  test(`every screen, ${theme}`, async ({ page }) => {
    test.setTimeout(180_000)
    await page.goto('./')
    await page.evaluate((t) => localStorage.setItem('theme', t), theme)
    await page.getByRole('button', { name: /^Download KJV/ }).click()
    await expect(page.getByRole('heading', { name: 'Today' })).toBeVisible({ timeout: 30_000 })

    for (const [name, path] of screens) {
      await page.goto(path)
      await expect(page.locator('h1').first()).toBeVisible()
      await page.waitForTimeout(300)
      expect(await scan(page), name).toEqual([])
    }

    // The verse actions, with a highlight and the note editor open.
    await page.goto('./read/kjv/psa/23')
    await page.locator('span[data-verse="4"]').first().click()
    await page.getByRole('button', { name: 'Yellow' }).click()
    await page.getByRole('button', { name: 'Note', exact: true }).click()
    expect(await scan(page), 'Verse actions').toEqual([])

    // A dotted word's popup, and the panel's Words tab.
    await page.goto('./read/kjv/jhn/3')
    await page.locator('span[data-verse="16"] [data-hard]').first().click()
    await expect(page.locator('[data-word-popup]')).toBeVisible()
    expect(await scan(page), 'Word popup').toEqual([])
    await page.getByRole('button', { name: 'All words' }).click()
    await expect(page.getByRole('tab', { name: 'Words' })).toHaveAttribute('aria-selected', 'true')
    expect(await scan(page), 'Words tab').toEqual([])
    await page.getByRole('tab', { name: 'Cross references' }).click()
    await expect(page.getByRole('tab', { name: 'Cross references' })).toHaveAttribute('aria-selected', 'true')
    expect(await scan(page), 'Cross references tab').toEqual([])

    // Sharing a verse as a picture.
    await page.getByRole('tab', { name: 'Verse' }).click()
    await page.getByRole('button', { name: 'Share', exact: true }).click()
    await expect(page.getByRole('dialog', { name: /^Share/ }).getByRole('img')).toBeVisible()
    expect(await scan(page), 'Share dialog').toEqual([])
  })
}
