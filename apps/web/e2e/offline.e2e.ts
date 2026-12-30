import { readFileSync } from 'node:fs'
import { expect, test, type Page } from '@playwright/test'
import { breakpointPx, type Breakpoint } from '../src/lib/breakpoints.ts'

/**
 * The v1 promise: download once, then everything works without internet and survives a reload.
 * Runs against the production build, with its service worker.
 */

async function downloadKjv(page: Page) {
  await page.goto('./')
  await expect(page.getByRole('heading', { name: 'Download a Bible to read offline' })).toBeVisible()
  await page.getByRole('button', { name: /^Download KJV/ }).click()
  await expect(page.getByRole('heading', { name: 'Today' })).toBeVisible({ timeout: 60_000 })
}

/** Wait until the service worker controls the page, so the app shell loads offline. */
async function waitForServiceWorker(page: Page) {
  await page.evaluate(() => navigator.serviceWorker.ready)
  // A first visit is not controlled until the next load.
  await page.reload()
  await expect.poll(() => page.evaluate(() => Boolean(navigator.serviceWorker.controller))).toBe(true)
}

async function goOffline(page: Page) {
  await page.context().setOffline(true)
  await page.reload()
  await expect(page.getByText('Offline. Downloaded Bibles still work.')).toBeVisible()
}

/** Whether the window is at least as wide as a breakpoint, like a `lg:` class. */
const atLeast = (page: Page, breakpoint: Breakpoint) => (page.viewportSize()?.width ?? 0) >= breakpointPx(breakpoint)

/** Text of John 3:16, which some steps select (by tapping "loved": a dotted word would show its meaning instead). */
const verse16 = (page: Page) => page.locator('span[data-verse="16"]').first()

test('the list of Bibles shows covers and finds a translation by name, year or language', async ({ page }) => {
  await page.goto('./')
  // Each Bible has a cover drawn by the app: its title in its own script, abbreviation and year.
  await expect(page.locator('[data-cover="kjv"]')).toHaveText(/King James\s*KJV\s*1611/)
  await expect(page.locator('[data-cover="tamirv"]')).toContainText('இண்டியன் ரிவைஸ்டு வெர்ஸன்')
  const available = page.locator('section[aria-labelledby="versions-available"]').getByRole('listitem')
  const find = page.getByRole('searchbox', { name: 'Search available Bibles' })
  await find.fill('tamil')
  await expect(available).toHaveCount(2)
  await expect(available.first()).toContainText('Tamil Indian Revised Version')
  await find.fill('தமிழ்')
  await expect(available).toHaveCount(2)
  await find.fill('1611')
  await expect(available).toHaveCount(1)
  await expect(available).toContainText('King James Version')
  await find.fill('no such bible')
  await expect(page.getByText('No Bibles match “no such bible”.')).toBeVisible()
  await page.getByRole('button', { name: 'Show all' }).click()
  await expect(find).toHaveValue('')
  await expect.poll(() => available.count()).toBeGreaterThan(10)
})

test('download KJV, then read, search and keep notes offline', async ({ page }) => {
  await downloadKjv(page)
  await waitForServiceWorker(page)
  await goOffline(page)

  // Read: open a chapter from the address bar (the service worker serves the app).
  await page.goto('./read/kjv/jhn/3')
  await expect(page.getByRole('heading', { name: 'John 3', level: 1 })).toBeVisible()
  await expect(verse16(page)).toContainText('For God so loved the world')

  // Next chapter, across the pager.
  await page.getByRole('link', { name: /John 4/ }).first().click()
  await expect(page.getByRole('heading', { name: 'John 4', level: 1 })).toBeVisible()
  await page.goBack()

  // Verse actions: highlight, save and a note.
  await clickWord(page, 16, 'loved')
  const actions = page.getByRole('dialog', { name: 'John 3:16' })
  await expect(actions).toBeVisible()
  await actions.getByRole('button', { name: 'Yellow' }).click()
  await expect(actions.getByRole('button', { name: 'Yellow' })).toHaveAttribute('aria-pressed', 'true')
  // Tapping the same color again takes the highlight off; once more puts it back.
  await actions.getByRole('button', { name: 'Yellow' }).click()
  await expect(actions.getByRole('button', { name: 'Yellow' })).toHaveAttribute('aria-pressed', 'false')
  await expect(verse16(page)).not.toHaveClass(/bg-hl-yellow/)
  await actions.getByRole('button', { name: 'Yellow' }).click()
  await expect(actions.getByRole('button', { name: 'Yellow' })).toHaveAttribute('aria-pressed', 'true')
  await actions.getByRole('button', { name: 'Save', exact: true }).click()
  await expect(actions.getByRole('button', { name: 'Saved', exact: true })).toBeVisible()
  await actions.getByRole('button', { name: 'Note', exact: true }).click()
  await actions.getByLabel('My note').fill('Whosoever means me too.')
  await actions.getByRole('button', { name: 'Save note' }).click()
  await expect(actions.getByText('Note saved')).toBeVisible()
  await actions.getByRole('button', { name: 'Close' }).click()
  await expect(actions).toBeHidden()
  await expect(verse16(page)).toHaveClass(/bg-hl-yellow/)

  // Search, by words and by reference.
  await page.goto('./search?q=love%20God')
  // Searching all 31,102 verses can take a few seconds while other tests run alongside.
  await expect(page.getByText(/92 verses/)).toBeVisible({ timeout: 15_000 })
  await page.goto('./search?q=Ps%2023')
  await expect(page.getByRole('link', { name: /Psalm 23/ }).first()).toBeVisible()

  // Everything is still there after closing and reopening the app.
  await page.reload()
  await page.goto('./saved')
  await expect(page.getByRole('list', { name: 'Bookmarks' })).toContainText('John 3:16')
  await page.getByRole('button', { name: 'Notes' }).click()
  await expect(page.getByRole('list', { name: 'Notes' })).toContainText('Whosoever means me too.')
  await page.getByRole('button', { name: 'Highlights' }).click()
  await page.getByRole('list', { name: 'Highlights' }).getByRole('link').first().click()
  await expect(page).toHaveURL(/\/read\/kjv\/jhn\/3#v16$/)
  await expect(verse16(page)).toHaveClass(/bg-hl-yellow/)

  // Continue reading returns to the chapter last read.
  await page.goto('./')
  await expect(page.getByRole('link', { name: /Continue reading/ })).toContainText('John 3')
})

test('the reader keeps the text size, font, layout, spacing, alignment, verse lines, red letters and theme', async ({ page }) => {
  await downloadKjv(page)
  await page.goto('./read/kjv/gen/1')
  await page.getByRole('button', { name: 'Reading settings' }).click()
  // Larger screens start larger (21px from lg); a choice then sticks.
  const wide = atLeast(page, 'lg')
  await expect(page.getByText(wide ? '21 px' : '19 px')).toBeVisible()
  const size = wide ? 23 : 21
  await page.getByRole('button', { name: 'Larger text' }).click()
  await expect(page.getByText(`${size} px`)).toBeVisible()
  const relaxed = new RegExp(`^${Math.floor(2.05 * size)}\\.`)
  // Radios are visually hidden; users tap their labels.
  // Verse by verse: Genesis 1:1 and 1:2 share a paragraph, and get one each.
  const paragraphOf = (verse: number) => page.locator(`p:has(> sup#v${verse})`)
  await expect(paragraphOf(2)).toContainText('In the beginning')
  await page.locator('label', { has: page.getByRole('radio', { name: 'Verse by verse' }) }).click()
  await expect(page.getByRole('radio', { name: 'Verse by verse' })).toBeChecked()
  await expect(paragraphOf(2)).not.toContainText('In the beginning')
  // Serif (Literata) by default; Sans switches the Bible text to the app's font.
  const text = page.locator('div.font-reading, div.font-sans').filter({ has: page.locator('sup#v1') })
  await expect(text).toHaveCSS('font-family', /Literata/)
  await page.locator('label', { hasText: 'Sans' }).click()
  await expect(text).toHaveCSS('font-family', /DM Sans/)
  await expect(text).toHaveCSS('text-align', 'start')
  await page.locator('label', { hasText: 'Justified' }).click()
  await expect(text).toHaveCSS('text-align', 'justify')
  // Relaxed spacing: 2.05 x the text size.
  await page.locator('label', { hasText: 'Relaxed' }).click()
  await expect(text.locator('> div')).toHaveCSS('line-height', relaxed)
  // Lines between verses (verse by verse is on): off by default.
  await expect(paragraphOf(2)).toHaveCSS('border-bottom-width', '0px')
  await page.locator('label', { hasText: 'Lines between verses' }).click()
  await expect(paragraphOf(2)).toHaveCSS('border-bottom-width', '1px')
  await page.locator('label', { hasText: 'Words of Jesus in color' }).click()
  await expect(page.getByRole('switch', { name: /Words of Jesus in color/ })).toBeChecked()
  await page.locator('label', { hasText: 'Dark' }).click()
  await expect(page.getByRole('radio', { name: 'Dark' })).toBeChecked()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')

  await page.reload()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
  await expect(paragraphOf(2)).not.toContainText('In the beginning')
  await expect(text).toHaveCSS('font-family', /DM Sans/)
  await expect(text).toHaveCSS('text-align', 'justify')
  await expect(text.locator('> div')).toHaveCSS('line-height', relaxed)
  await page.getByRole('button', { name: 'Reading settings' }).click()
  await expect(page.getByText(`${size} px`)).toBeVisible()
  await expect(paragraphOf(2)).toHaveCSS('border-bottom-width', '1px')
  // Genesis 1 has no words of Jesus; John 3:3 does, in the dark theme's gold accent.
  await page.goto('./read/kjv/jhn/3')
  await expect(page.locator('[data-wj]').first()).toHaveCSS('color', 'rgb(240, 194, 122)')
})

test('compare is offered once a second translation is downloaded', async ({ page }) => {
  // Three downloads.
  test.setTimeout(180_000)
  await downloadKjv(page)
  await page.goto('./read/kjv/psa/23')
  await expect(page.getByRole('heading', { name: 'Psalm 23', level: 1 })).toBeVisible()
  await expect(page.getByRole('button', { name: /Compare translations/ })).toHaveCount(0)

  await page.goto('./you')
  await page.getByRole('button', { name: /^Download WEB/ }).click()
  await expect(page.getByRole('button', { name: 'Remove WEB from this device' })).toBeVisible({ timeout: 60_000 })

  await page.getByRole('button', { name: /^Download BSB/ }).click()
  await expect(page.getByRole('button', { name: 'Remove BSB from this device' })).toBeVisible({ timeout: 60_000 })

  await page.goto('./read/kjv/psa/23')
  await page.getByRole('button', { name: 'Compare translations' }).click()
  await expect(page.getByRole('button', { name: /Compare translations, on: KJV and / })).toBeVisible()

  // The translations are named once, by menus beside the heading, on every screen size.
  const names = page.getByRole('group', { name: 'Translations compared' })
  // Each place opens a menu of the downloaded translations.
  const choose = async (place: string, abbreviation: string) => {
    await names.getByRole('button', { name: new RegExp(`^${place}:`) }).click()
    await page.locator('[popover]:popover-open').getByRole('button', { name: new RegExp(`^${abbreviation}`) }).click()
  }
  await expect(names.getByRole('button', { name: /^Translation read: KJV,/ })).toBeVisible()
  await choose('Translation 2', 'WEB')
  await expect(page.getByRole('button', { name: /Compare translations, on: KJV and WEB/ })).toBeVisible()
  await expect(page.getByText('Yahweh is my shepherd')).toBeVisible()
  // The bar's translation menu gives way to the menus under the heading.
  await expect(page.getByRole('button', { name: /change translation$/ })).toHaveCount(0)
  await expect(page.getByText('The LORD is my shepherd').first()).toBeVisible()
  await expect(page.locator('article div[data-verse]').getByText('WEB', { exact: true })).toHaveCount(0)

  // A third, then no more.
  await names.getByRole('button', { name: 'Add translation' }).click()
  await expect(names.getByRole('button', { name: /^Translation 3: BSB,/ })).toBeVisible()
  const verse1 = page.locator('article div[data-verse="1"] > p')
  await expect(verse1).toHaveCount(3)
  await expect(names.getByRole('button', { name: 'Add translation' })).toHaveCount(0)
  await expect(page.getByRole('button', { name: /Compare translations, on: KJV, WEB and BSB/ })).toBeVisible()
  await expect(page.getByText('Each verse shows KJV, then WEB, then BSB.')).toBeVisible()

  // Choosing another in a place; choosing the one being read swaps them and opens that translation.
  await choose('Translation read', 'WEB')
  await expect(page).toHaveURL(/\/read\/web\/psa\/23/)
  await expect(names.getByRole('button', { name: /^Translation read: WEB,/ })).toBeVisible()
  await expect(names.getByRole('button', { name: /^Translation 2: KJV,/ })).toBeVisible()

  // Taking one away.
  await names.getByRole('button', { name: /^Translation 3: BSB,/ }).click()
  await page.locator('[popover]:popover-open').getByRole('button', { name: 'Stop comparing with BSB' }).click()
  await expect(names.getByRole('button', { name: /^Translation (read|\d):/ })).toHaveCount(2)
  await expect(verse1).toHaveCount(2)

  // A tapped verse is selected, and highlighted, in every translation shown.
  const lines = page.locator('article div[data-verse="1"] > p > span[class*="cursor-pointer"]')
  await expect(lines).toHaveCount(2)
  await page.getByText('Yahweh is my shepherd').click()
  for (const line of await lines.all()) await expect(line).toHaveClass(/underline/)
  await page.getByRole('dialog', { name: 'Psalm 23:1' }).getByRole('button', { name: 'Yellow' }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Close' }).click()
  for (const line of await lines.all()) await expect(line).toHaveClass(/bg-hl-yellow/)

  // Compare off: one translation again, chosen from the bar.
  await page.getByRole('button', { name: /^Compare translations/ }).click()
  await expect(names).toHaveCount(0)
  await expect(page.getByRole('button', { name: /^WEB, .*change translation$/ })).toBeVisible()
})

test('tablets: the verse sheet sits beside the icon rail, its actions together', async ({ page }) => {
  test.skip(!atLeast(page, 'lg'), 'Runs once, in the desktop project, made tablet-sized')
  await page.setViewportSize({ width: 1000, height: 800 })
  await downloadKjv(page)
  await page.goto('./read/kjv/jhn/3')
  await clickWord(page, 16, 'loved')
  const sheet = page.getByRole('dialog', { name: 'John 3:16' })
  const rail = await page.getByRole('navigation', { name: 'Primary' }).boundingBox()
  const box = await sheet.boundingBox()
  expect(box!.x).toBe(rail!.x + rail!.width)
  const copy = await sheet.getByRole('button', { name: 'Copy' }).boundingBox()
  const save = await sheet.getByRole('button', { name: 'Save', exact: true }).boundingBox()
  expect(save!.x + save!.width - copy!.x).toBeLessThanOrEqual(36 * 16)
})

test('a downloaded Bible takes new details by itself, and offers a corrected text', async ({ page }) => {
  await downloadKjv(page)
  // A later build gives KJV a credit line and a corrected text.
  await page.route('**/bibles/manifest.json', async (route) => {
    const response = await route.fetch()
    const manifest = await response.json()
    const kjv = manifest.translations.find((t: { id: string }) => t.id === 'kjv')
    kjv.attribution = 'Test credit line.'
    kjv.textHash = 'corrected'
    await route.fulfill({ response, json: manifest })
  })
  await page.reload()
  const notice = page.getByRole('region', { name: 'Bible update' })
  await expect(notice).toContainText('A corrected text of KJV is ready')

  // The credit line arrives without a new download.
  await page.goto('./read/kjv/jhn/1')
  await expect(page.getByText('Test credit line.')).toBeVisible()

  await page.goto('./you')
  await expect(page.getByRole('button', { name: /^Update KJV/ })).toBeVisible()
  await page.goto('./')
  await notice.getByRole('button', { name: 'Update' }).click()
  await expect(notice).toBeHidden({ timeout: 30_000 })
  await page.goto('./you')
  await expect(page.getByRole('button', { name: 'Remove KJV from this device' })).toBeVisible()
  await expect(page.getByRole('button', { name: /^Update KJV/ })).toHaveCount(0)
})

test('wide screens: chapter panel and arrow keys', async ({ page }) => {
  test.skip(!atLeast(page, 'lg'), 'Runs once, in the desktop project, made wider')
  await page.setViewportSize({ width: breakpointPx('xl'), height: 900 })
  await downloadKjv(page)
  await page.goto('./read/kjv/gen/1')
  await expect(page.getByRole('heading', { name: 'Genesis 1', level: 1 })).toBeVisible()

  // The panel beside the text: this book's chapters, and the verses marked in this chapter.
  const panel = page.getByRole('complementary', { name: 'This book and chapter' })
  await expect(panel.getByRole('link', { name: 'Genesis 1', exact: true })).toHaveAttribute('aria-current', 'page')
  await expect(panel).toContainText('Select a verse to highlight it')
  await page.locator('span[data-verse="3"]').first().click()
  const actions = page.getByRole('dialog', { name: 'Genesis 1:3' })
  await actions.getByRole('button', { name: 'Yellow' }).click()
  await actions.getByRole('button', { name: 'Close' }).click()
  await expect(panel.getByRole('button', { name: /Verse 3/ })).toBeVisible()
  await panel.getByRole('link', { name: 'Genesis 3', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Genesis 3', level: 1 })).toBeVisible()

  // The panel folds to its toggle, stays folded after a reload, and opens again.
  const panelWidth = () => panel.evaluate((aside) => Math.round(aside.getBoundingClientRect().width))
  await page.getByRole('button', { name: 'Hide chapters' }).click()
  await expect.poll(panelWidth).toBe(64)
  await expect(panel.getByRole('link', { name: 'Genesis 2', exact: true })).toBeHidden()
  await page.reload()
  await expect.poll(panelWidth).toBe(64)
  await page.getByRole('button', { name: 'Show chapters' }).click()
  await expect.poll(panelWidth).toBe(224)
  await expect(panel.getByRole('link', { name: 'Genesis 2', exact: true })).toBeVisible()

  // ← and → turn the chapter.
  await page.keyboard.press('ArrowRight')
  await expect(page.getByRole('heading', { name: 'Genesis 4', level: 1 })).toBeVisible()
  await page.keyboard.press('ArrowLeft')
  await expect(page.getByRole('heading', { name: 'Genesis 3', level: 1 })).toBeVisible()
  await page.goto('./read/kjv/gen/1')
  await expect(page.getByRole('heading', { name: 'Genesis 1', level: 1 })).toBeVisible()
  await page.keyboard.press('ArrowLeft')
  await expect(page.getByRole('heading', { name: 'Genesis 1', level: 1 })).toBeVisible()
})

test('the desktop sidebar folds to icons, and stays that way', async ({ page }) => {
  test.skip(!atLeast(page, 'lg'), 'The sidebar has labels from lg')
  await downloadKjv(page)
  const sidebar = page.getByRole('navigation', { name: 'Primary' })
  const width = () => sidebar.evaluate((nav) => Math.round(nav.getBoundingClientRect().width))
  await expect.poll(width).toBe(206)
  await page.getByRole('button', { name: 'Hide labels' }).click()
  await expect.poll(width).toBe(72)
  // Links keep their names for screen readers and still work.
  await sidebar.getByRole('link', { name: 'Search' }).click()
  await expect(page.getByRole('heading', { name: 'Find a passage' })).toBeVisible()
  await page.reload()
  await expect.poll(width).toBe(72)
  await page.getByRole('button', { name: 'Show labels' }).click()
  // The app's name leads home.
  await page.getByRole('link', { name: 'The Holy Bible' }).click()
  await expect(page.getByRole('heading', { name: 'Today' })).toBeVisible()
  await expect.poll(width).toBe(206)
})

test('wide screens: books beside their chapters, results by book, saved verses by book', async ({ page }) => {
  test.skip(!atLeast(page, 'lg'), 'Runs once, in the desktop project')
  await downloadKjv(page)

  // The books down the side, the chosen book's chapters beside them.
  await page.goto('./search')
  await expect(page.getByRole('heading', { name: 'Genesis', level: 2 })).toBeVisible()
  await page.getByRole('button', { name: 'New Testament' }).click()
  await page.getByRole('button', { name: 'Romans', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Romans', level: 2 })).toBeVisible()
  await page.getByRole('navigation', { name: 'Romans chapters' }).getByRole('link', { name: 'Romans 8' }).click()
  await expect(page.getByRole('heading', { name: 'Romans 8', level: 1 })).toBeVisible()

  // Results narrow to one book.
  await page.goto('./search?q=love%20one%20another')
  const books = page.getByRole('navigation', { name: 'Books with results' })
  await expect(books.getByRole('button', { name: /^All books/ })).toHaveAttribute('aria-pressed', 'true')
  await expect(page.getByRole('listitem').filter({ hasText: 'Romans 13:8' })).toBeVisible()
  await books.getByRole('button', { name: /^1 John/ }).click()
  const results = page.getByRole('region', { name: /verses in KJV/ }).locator('ol > li')
  await expect(results).toHaveCount(5)
  await expect(results.filter({ hasNotText: '1 John' })).toHaveCount(0)

  // Saved: the tabs with how many each holds.
  await page.goto('./read/kjv/jhn/3')
  await clickWord(page, 16, 'loved')
  await page.getByRole('button', { name: 'Save', exact: true }).click()
  await page.goto('./read/kjv/gen/1')
  await clickWord(page, 1, 'beginning')
  await page.getByRole('button', { name: 'Save', exact: true }).click()
  await page.goto('./saved')
  await expect(page.getByRole('button', { name: /^Bookmarks/ })).toHaveText('Bookmarks2')
  // Grouped by book in Bible order, each book opening and closing.
  const saved = page.getByRole('list', { name: 'Bookmarks' })
  await expect(saved.locator('summary')).toHaveText(['Genesis1', 'John1'])
  await expect(page.getByRole('list', { name: 'John' })).toContainText('John 3:16')
  await saved.locator('summary').filter({ hasText: 'Genesis' }).click()
  await expect(page.getByRole('list', { name: 'Genesis' })).toBeHidden()
})

test('Select verses ticks several verses, which are highlighted and saved together and show in Saved as one passage', async ({ page }) => {
  await downloadKjv(page)
  await page.goto('./read/kjv/jhn/3')
  await clickWord(page, 16, 'loved')
  await expect(page.getByRole('dialog', { name: 'John 3:16' })).toBeVisible()
  // Without Select verses, a tap on another verse moves to it.
  await clickWord(page, 17, 'condemn')
  await expect(page.getByRole('dialog', { name: 'John 3:17' })).toBeVisible()
  await expect(page.getByRole('checkbox')).toHaveCount(0)

  // Select verses: a checkbox on every verse, this one ticked; taps tick and untick.
  await page.getByRole('button', { name: 'Select verses' }).click()
  await expect(page.getByRole('checkbox', { name: 'Verse 17' })).toBeChecked()
  await expect(page.getByRole('checkbox', { name: 'Verse 16' })).not.toBeChecked()
  await clickWord(page, 16, 'loved')
  await page.getByRole('checkbox', { name: 'Verse 18' }).click()
  const actions = page.getByRole('dialog', { name: 'John 3:16–18' })
  await expect(actions).toBeVisible()
  await expect(actions.getByRole('tab')).toHaveCount(0)
  await clickWord(page, 18, 'condemned')
  await expect(page.getByRole('checkbox', { name: 'Verse 18' })).not.toBeChecked()
  await expect(page.getByRole('dialog', { name: 'John 3:16–17' })).toBeVisible()

  await page.getByRole('dialog').getByRole('button', { name: 'Green' }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Save', exact: true }).click()
  await expect(page.getByRole('dialog').getByRole('button', { name: 'Saved', exact: true })).toBeVisible()
  await page.getByRole('dialog').getByRole('button', { name: 'Done' }).click()
  await expect(page.getByRole('checkbox')).toHaveCount(0)
  for (const verse of [16, 17]) await expect(page.locator(`span[data-verse="${verse}"]`).first()).toHaveClass(/bg-hl-green/)
  await expect(page.locator('span[data-verse="18"]').first()).not.toHaveClass(/bg-hl-/)

  // Saved: one passage, verse under verse.
  await page.goto('./saved')
  const passage = page.getByRole('list', { name: 'John' }).getByRole('listitem')
  await expect(passage).toHaveCount(1)
  await expect(passage).toContainText('John 3:16–17')
  await expect(passage).toContainText('For God so loved the world')
  await expect(passage).toContainText('For God sent not his Son')
  await page.getByRole('button', { name: /^Highlights/ }).click()
  await expect(page.getByRole('list', { name: 'John' }).getByRole('listitem')).toContainText('John 3:16–17')
})

test('on phones the reader bar slides away while reading down, and back on scrolling up', async ({ page }) => {
  test.skip(atLeast(page, 'md'), 'The bar stays put from md up')
  await downloadKjv(page)
  await page.goto('./read/kjv/mat/5')
  await expect(page.getByRole('heading', { name: 'Matthew 5', level: 1 })).toBeVisible()
  const barTop = () => page.locator('header').first().evaluate((bar) => bar.getBoundingClientRect().top)
  await page.mouse.move(200, 400)
  for (let i = 0; i < 5; i++) await page.mouse.wheel(0, 200)
  await expect.poll(barTop).toBeLessThan(0)
  await page.mouse.wheel(0, -100)
  await expect.poll(barTop).toBe(0)
})

test('cross references download once, then list under a verse and open in the reader offline', async ({ page }) => {
  // Two downloads (KJV, then 4 MB of cross references) and an offline reload.
  test.setTimeout(180_000)
  await downloadKjv(page)
  await waitForServiceWorker(page)
  await page.goto('./read/kjv/jhn/3')
  await clickWord(page, 16, 'loved')
  const actions = page.getByRole('dialog', { name: 'John 3:16' })
  // In the panel's (and on phones the sheet's) Cross references tab.
  const tab = actions.getByRole('tab', { name: 'Cross references' })
  await tab.click()
  await actions.getByRole('button', { name: /^Download cross references/ }).click()
  await expect(actions.getByRole('link', { name: /Romans 5:8/ })).toBeVisible({ timeout: 60_000 })

  await goOffline(page)
  await page.goto('./read/kjv/jhn/3')
  await clickWord(page, 16, 'loved')
  await tab.click()
  // Strongest first, with the verse's text and the credit.
  const first = actions.getByRole('listitem').first()
  await expect(first).toContainText('Romans 5:8')
  await expect(first).toContainText('But God commendeth his love toward us')
  await expect(actions.getByRole('link', { name: /1 John 4:9–10/ })).toBeVisible()
  await expect(actions.getByText(/OpenBible\.info, CC BY 4\.0/)).toBeVisible()
  const shown = await actions.getByRole('listitem').count()
  await actions.getByRole('button', { name: /^Show all \d+/ }).click()
  await expect.poll(() => actions.getByRole('listitem').count()).toBeGreaterThan(shown)

  await actions.getByRole('link', { name: /Romans 5:8/ }).click()
  await expect(page).toHaveURL(/\/read\/kjv\/rom\/5#v8$/)
  await expect(page.getByRole('heading', { name: 'Romans 5', level: 1 })).toBeVisible()

  // Removed from Profile, the panel offers the download again.
  await page.goto('./you')
  page.once('dialog', (dialog) => void dialog.accept())
  await page.getByRole('button', { name: 'Remove cross references from this device' }).click()
  await expect(page.getByRole('button', { name: /^Download cross references/ })).toBeVisible()
})

/** Click one word inside a verse, the way a reader taps it. */
async function clickWord(page: Page, verse: number, word: string) {
  // Once the chapter is on screen (right after a navigation it may not be yet).
  await page.locator(`main span[data-verse="${verse}"]`).first().waitFor()
  // And once nothing is sliding (the verse panel moves the text over as it opens).
  await page.waitForFunction(() => document.getAnimations().every((animation) => animation.playState !== 'running'))
  const point = await page.evaluate(
    ([verse, word]) => {
      for (const span of document.querySelectorAll(`main span[data-verse="${verse}"]`)) {
        const walker = document.createTreeWalker(span, NodeFilter.SHOW_TEXT)
        for (let node = walker.nextNode(); node; node = walker.nextNode()) {
          const at = node.textContent?.indexOf(word) ?? -1
          if (at < 0) continue
          const range = document.createRange()
          range.setStart(node, at)
          range.setEnd(node, at + word.length)
          // Into the top quarter of the screen, clear of the bar and of the sheet on phones.
          window.scrollBy(0, range.getBoundingClientRect().top - innerHeight / 4)
          const box = range.getBoundingClientRect()
          const x = box.x + box.width / 2
          const y = box.y + box.height / 2
          return span.contains(document.elementFromPoint(x, y)) ? { x, y } : null
        }
      }
      return null
    },
    [String(verse), word] as const,
  )
  if (!point) throw new Error(`No visible "${word}" in verse ${verse}`)
  await page.mouse.click(point.x, point.y)
}

test('original words download once, then a tapped word shows its Greek offline', async ({ page }) => {
  test.setTimeout(180_000)
  await downloadKjv(page)
  await waitForServiceWorker(page)
  await page.goto('./you')
  await page.getByRole('button', { name: /^Download original words/ }).click()
  await expect(page.getByRole('button', { name: 'Remove original words from this device' })).toBeVisible({
    timeout: 60_000,
  })

  await goOffline(page)
  await page.goto('./read/kjv/jhn/3')
  await expect(page.getByRole('heading', { name: 'John 3', level: 1 })).toBeVisible()
  await clickWord(page, 16, 'loved')
  const actions = page.getByRole('dialog', { name: 'John 3:16' })
  // The panel opens on the Verse tab; the Words tab shows the tapped word first.
  await actions.getByRole('tab', { name: 'Words' }).click()
  const card = actions.getByRole('region', { name: 'Meaning of loved' })
  await expect(card).toContainText('ἀγαπάω')
  await expect(card).toContainText('Strong’s G25')

  // Another word in the same verse switches the card and keeps the panel open.
  await clickWord(page, 16, 'world')
  await expect(actions.getByRole('region', { name: 'Meaning of the world' })).toContainText('κόσμος')

  // Every word of the verse, with the credit.
  await actions.getByRole('button', { name: /^Show all \d+/ }).click()
  await expect(actions.getByText('μονογενής').first()).toBeVisible()
  await expect(actions.getByText(/Open Scriptures, CC BY-SA/)).toBeVisible()

  // Hebrew in the Old Testament, written right to left.
  await page.goto('./read/kjv/gen/1')
  await clickWord(page, 1, 'created')
  await page.getByRole('tab', { name: 'Words' }).click()
  const hebrew = page.getByRole('region', { name: 'Meaning of created' }).locator('[lang="he"]')
  await expect(hebrew).toHaveAttribute('dir', 'rtl')
  await expect(hebrew).toHaveText(/^[\u0590-\u05FF]+$/)
})

test('a dotted word shows its simple meaning beside it, and the verse panel’s tabs show the verse’s words', async ({ page }) => {
  // KJV, then Easton's Bible Dictionary (about 3 MB), then offline.
  test.setTimeout(180_000)
  await downloadKjv(page)
  await waitForServiceWorker(page)
  await page.goto('./read/kjv/jhn/3')
  await expect(page.getByRole('heading', { name: 'John 3', level: 1 })).toBeVisible()

  // Hard words have a faint dotted line; common old words ("whosoever") and verb forms do not.
  const begotten = page.locator('span[data-verse="16"] [data-hard]', { hasText: 'begotten' })
  await expect(begotten).toHaveCSS('text-decoration-style', 'dotted')
  await expect(page.locator('span[data-verse="16"] [data-hard]')).toHaveCount(1)

  // Tapping it shows its meaning in a popup beside it, which Escape closes.
  await clickWord(page, 16, 'begotten')
  const popup = page.getByRole('dialog', { name: 'begotten' })
  await expect(popup).toContainText('fathered; born')
  const word = await begotten.boundingBox()
  const box = await popup.boundingBox()
  expect(box!.y > word!.y + word!.height || box!.y + box!.height < word!.y).toBe(true)
  expect(box!.x).toBeGreaterThanOrEqual(0)
  expect(box!.x + box!.width).toBeLessThanOrEqual(page.viewportSize()!.width)
  await page.keyboard.press('Escape')
  await expect(popup).toBeHidden()
  await expect(page.getByRole('dialog', { name: 'John 3:16' })).toBeHidden()

  // "All words" opens the verse panel on its Words tab: the word first, then the verse's other old words.
  await clickWord(page, 16, 'begotten')
  await popup.getByRole('button', { name: 'All words' }).click()
  const actions = page.getByRole('dialog', { name: 'John 3:16' })
  await expect(actions.getByRole('tab', { name: 'Words' })).toHaveAttribute('aria-selected', 'true')
  await expect(actions.getByRole('region', { name: 'Simple meaning of begotten' })).toContainText('fathered; born')
  await expect(actions.getByRole('listitem').filter({ hasText: 'whosoever' })).toContainText('whoever')
  await expect(actions.getByRole('listitem').filter({ hasText: 'believeth' })).toContainText('believes')

  // The tabs work from the keyboard, as a tab list.
  await actions.getByRole('tab', { name: 'Words' }).focus()
  await page.keyboard.press('ArrowLeft')
  await expect(actions.getByRole('tab', { name: 'Verse' })).toBeFocused()
  await expect(actions.getByRole('group', { name: 'Highlight' })).toBeVisible()
  await page.keyboard.press('End')
  await expect(actions.getByRole('tab', { name: 'Cross references' })).toHaveAttribute('aria-selected', 'true')
  await actions.getByRole('button', { name: 'Close' }).click()

  // Any other word opens the panel on its Verse tab, as before.
  await clickWord(page, 16, 'loved')
  await expect(actions.getByRole('tab', { name: 'Verse' })).toHaveAttribute('aria-selected', 'true')
  await actions.getByRole('button', { name: 'Close' }).click()

  // More: Easton's Bible Dictionary, downloaded once, then read offline.
  await page.goto('./read/kjv/1jn/2')
  await clickWord(page, 2, 'propitiation')
  const propitiation = page.getByRole('dialog', { name: 'propitiation' })
  await propitiation.getByRole('button', { name: /More from Easton/ }).click()
  await propitiation.getByRole('button', { name: /^Download Bible dictionary/ }).click()
  await expect(propitiation.getByText(/^That by which God is rendered propitious/)).toBeVisible({ timeout: 60_000 })

  await goOffline(page)
  await page.goto('./read/kjv/1jn/2')
  await clickWord(page, 2, 'propitiation')
  await propitiation.getByRole('button', { name: /More from Easton/ }).click()
  await expect(propitiation.getByText(/^That by which God is rendered propitious/)).toBeVisible()
  await expect(propitiation.getByText(/M\. G\. Easton, Illustrated Bible Dictionary \(1897\), public domain/)).toBeVisible()

  // The dotted line can be turned off; the word still shows its meaning.
  await page.goto('./you')
  await page.locator('label', { hasText: 'Mark words with simple meanings' }).click()
  await page.goto('./read/kjv/jhn/3')
  await expect(begotten).toHaveCSS('text-decoration-line', 'none')
  await clickWord(page, 16, 'begotten')
  await expect(popup).toContainText('fathered; born')
})

test('a verse shares as a picture in the chosen style and shape, offline', async ({ page }) => {
  // Stand in for the system share sheet, which Firefox does not offer for files.
  await page.addInitScript(() => {
    Object.assign(navigator, {
      canShare: (data: ShareData) => Boolean(data.files?.length),
      share: async (data: ShareData) => {
        ;(window as unknown as { shared: string[] }).shared = (data.files ?? []).map((file) => `${file.name} ${file.type}`)
      },
    })
  })
  await downloadKjv(page)
  await waitForServiceWorker(page)
  await goOffline(page)
  await page.goto('./read/kjv/jhn/3')
  await clickWord(page, 16, 'loved')
  const actions = page.getByRole('dialog', { name: 'John 3:16' })
  await actions.getByRole('button', { name: 'Share', exact: true }).click()

  const dialog = page.getByRole('dialog', { name: 'Share John 3:16' })
  await expect(dialog.getByRole('img', { name: /For God so loved the world.*as a picture/ })).toBeVisible()
  await dialog.getByRole('button', { name: 'Midnight' }).click()
  await expect(dialog.getByRole('button', { name: 'Midnight' })).toHaveAttribute('aria-pressed', 'true')

  // Saved as a 1080 × 1080 PNG named after the verse.
  const [download] = await Promise.all([page.waitForEvent('download'), dialog.getByRole('button', { name: 'Save image' }).click()])
  expect(download.suggestedFilename()).toBe('jhn-3-16.png')
  const png = readFileSync(await download.path())
  expect(png.subarray(1, 4).toString()).toBe('PNG')
  expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([1080, 1080])

  // Story shape, then the share sheet; the choice is remembered for the next verse.
  await dialog.getByRole('button', { name: 'Story' }).click()
  await expect(dialog.getByRole('button', { name: 'Story' })).toHaveAttribute('aria-pressed', 'true')
  await dialog.getByRole('button', { name: 'Share image' }).click()
  await expect(dialog).toBeHidden()
  expect(await page.evaluate(() => (window as unknown as { shared: string[] }).shared)).toEqual(['jhn-3-16.png image/png'])
  await expect(actions).toBeVisible()

  // Escape closes the share dialog but keeps the verse selected.
  await actions.getByRole('button', { name: 'Share', exact: true }).click()
  await expect(dialog.getByRole('button', { name: 'Story' })).toHaveAttribute('aria-pressed', 'true')
  await expect(dialog.getByRole('button', { name: 'Midnight' })).toHaveAttribute('aria-pressed', 'true')
  await page.keyboard.press('Escape')
  await expect(dialog).toBeHidden()
  await expect(actions).toBeVisible()
})
