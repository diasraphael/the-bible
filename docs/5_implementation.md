# The Bible — Implementation Plan, v1 Offline-First

> **Purpose:** Step-by-step plan for building the first version.
> Tick the boxes as we go. If a step changes, edit it here first.

---

# 1. v1 Goal

> A user opens the app with internet, downloads one Bible translation, and from then on reads it **fully offline**.

```text
First open (online)
      │
      ▼
Choose translation  ──►  Download  ──►  Stored on device
                                              │
                                              ▼
                       Read / Search / Highlight / Bookmark / Note
                                   (no internet needed)
```

v1 has **no backend, no login and no sync**. Everything lives on the device.
This is a deliberate narrowing of `1_product-requirements.md` and `2_architecture.md`; see section 3.

---

# 2. Design

Screens are in `docs/design/`.

| Screen                          | File                                     |
| ------------------------------- | ---------------------------------------- |
| Today (phone)                   | `design/phone-today.png`                 |
| Reader + verse actions sheet    | `design/phone-reader-verse-actions.png`  |
| Search / book + chapter picker  | `design/phone-search-books.png`          |
| Responsive 390 phone            | `design/responsive-390-phone.png`        |
| Responsive 834 tablet           | `design/responsive-834-tablet.png`       |
| Responsive 1280 desktop         | `design/responsive-1280-desktop.png`     |

![Reader desktop](design/responsive-1280-desktop.png)

### Design tokens (from the "Bible App Design" canvas)

Light mode uses the design's **light** (cream) theme, not its white option. Dark mode uses its **midnight** theme. The You tab has a **Theme** setting: System (follows the device, the default), Light or Dark. It is kept in `localStorage` rather than the database so it applies before the first paint, without a flash (`src/features/theme/`).

| Token            | Light                   | Dark (midnight)         |
| ---------------- | ----------------------- | ----------------------- |
| Background       | cream `#FAF7F0`         | `#0F1420`               |
| Surface / cards  | darker cream `#F2EDE2`  | `#18202F`               |
| Lines            | `#E4DDCE`               | `#2A3447`               |
| Text             | `#1E1A14`               | `#EEF0F5`               |
| Muted text       | `#6B6354`               | `#A9B2C6`               |
| Brand / accent   | deep maroon `#832732`   | gold `#F0C27A`          |
| Accent tint      | `#EBDDC9`               | `#2B3248`               |
| Section label    | gold/brown `#8A5A0B`, uppercase | `#F0C27A`       |
| Highlight colors | gold `#F6E7B8`, sage `#CFE6CD`, sky `#CDE1F5`, rose `#F5CFD3` | to define |
| Font             | DM Sans                 |                         |
| App name         | The Bible (the design's "Selah" is not used) |   |

### Layout rule

| Width         | Navigation                          | Reader                                  |
| ------------- | ----------------------------------- | --------------------------------------- |
| Phone (<640)  | Bottom tab bar                      | Single column, verse actions bottom sheet |
| Tablet (~834) | Narrow icon rail                    | Single column                           |
| Desktop (1280)| Full sidebar                        | Reader + right panel (verse actions, notes) |

### Design vs. MVP scope

| In design              | v1?        | Note                                              |
| ---------------------- | ---------- | ------------------------------------------------- |
| Today: Continue Reading| Yes        | Local reading position                            |
| Today: Verse of the Day| Yes        | Small bundled list, picked by date, works offline |
| Read, book/chapter picker | Yes     |                                                   |
| Search                 | Yes        | Reference + text, offline                         |
| Highlight (4 colors)   | Yes        | One whole verse at a time                         |
| Bookmark / Save        | Yes        |                                                   |
| Notes                  | Yes        | One note per verse                                |
| Copy / Share           | Yes        | Clipboard + Web Share API                         |
| Compare (KJV + WEB)    | Later in v1| Needs a second download, see step 10              |
| Cross references       | Yes (after plan) | OpenBible.info, CC BY 4.0, see section 6a   |
| Words in the original  | Yes (after plan) | Strong's, Open Scriptures CC BY-SA, see section 6a |
| Simple meanings, dictionary | Yes (after plan) | Our own list; Easton's (1897), public domain, see section 6a |
| Plans tab              | No         | "Reading plans" are Not in MVP. Hide or placeholder |
| Audio (headphones)     | No         | "Audio Bible" is Not in MVP. Hide the icon        |
| You tab                | Yes (small)| Downloads, storage, theme, text size              |
| Accounts, sync         | Yes (after plan) | Shared Supabase accounts (Roots), see section 6a |

---

# 3. Key Decisions for v1

These change the earlier docs. Confirm before step 1.

### D1. Platform: web PWA first

We already have a Vite + React app in `apps/web`. v1 is an **installable, offline-capable web app (PWA)**.
The design's responsive screens (390 / 834 / 1280) map directly onto it.

React Native + Expo (the `Native` screens) comes **after** v1, reusing the data model, the TypeScript logic and the design tokens.

### D2. No backend in v1

Bible text is **static JSON files** served as assets, then copied into the browser's database.

```text
Build time:  source data ──► script ──► one JSON file per translation
Run time:    browser ──► fetch JSON ──► IndexedDB ──► read offline
```

FastAPI and PostgreSQL come with accounts and sync, not with offline reading.

### D3. Local database: IndexedDB through Dexie

* Storage for Bible text and user data.
* Same table shape as the server design in `3_database_design.md`, so syncing later is additive.

### D4. First translations: KJV and WEB

Both are shown in the design and both are public domain, so display, download, caching and store distribution are not blocked by licensing.
**Still to verify:** exact source and license wording for the files we use (`1_product-requirements.md` → Translation checklist).

**Since then:** the rule is that only translations anyone may use freely, without asking permission, are added. That means either public domain worldwide, or an open license whose conditions the app meets. There are now 54, all from eBible.org, each with its copyright page saved in `data/sources/<id>/copr.htm` (README → Translations):
* Public domain: KJV, WEB, BSB, ASV, RV, YLT, Darby, Webster, Geneva. Bible in Basic English is left out: it is public domain only in the US.
* CC BY-SA 4.0: Tamil IRV (Bridge Connectivity Solutions) and Tamil TCV (Biblica). Every chapter shows their credit line with Source and License links, and says what changed (footnotes and introductions left out) and that the licensor does not endorse it. TCV is named without the Biblica® trademark, as its license requires for a changed copy.
* Since then: Hindi, Malayalam, Telugu, Kannada, Marathi, Gujarati, Bengali, Punjabi and Odia under CC BY-SA 4.0 (IRV and Contemporary Versions, credited the same way), and Spanish, French, German and Portuguese in the public domain (see Key Decisions → More languages).
* Not allowed: the Bible Society of India Tamil versions and the Tamil Easy-to-Read Version (its license forbids hosting on a server and any change).

### D5. Search: in the browser

Reference parser for `John 3:16`, `John 3`, `Genesis`, and a small full-text index (MiniSearch or FlexSearch, to be chosen in step 8) built from the downloaded translation.

### D6. User data is sync-ready from day one

Every user record gets `id` (UUID), `updatedAt`, `deletedAt` (soft delete), so last-write-wins sync can be added later without migrating.

### D7. Styling: Tailwind CSS v4

Tailwind with the Vite plugin. Design tokens live in `@theme` in `src/styles/index.css` and become utilities (`bg-canvas`, `text-accent`, `text-title`, `rounded-lg`).
Tailwind is web-only: the later Expo app reuses the token **values**, not the CSS.

---

# 4. Known Risks

| Risk | Mitigation |
| ---- | ---------- |
| **iOS Safari can evict site data** if the site is unused for about a week, unless installed to the Home Screen | Request persistent storage; prompt "Add to Home Screen"; detect missing data and offer re-download |
| Download interrupted | One file of about 1.3 MB gzipped, so a retry is cheap. Nothing is marked downloaded until the whole file is validated and stored |
| Corrupt / partial data | Validate book, chapter and verse counts against the manifest before marking "downloaded" |
| Parsing a 5 MB file blocks the page briefly (about 50 ms for `JSON.parse`) | Acceptable. If it ever shows, parse in a Web Worker |
| Offline first load fails | Service worker precaches the app shell; test with network off |

---

# 5. Step-by-Step Plan

Each step ends with a **Done when** check. Do them in order.

## Step 0 — Confirm decisions

* [x] Agree D1–D6 (and D7)
* [x] Confirm KJV + WEB source and license text (eBible.org, see Step 2 notes; UK printing note for KJV still open)
* [x] Decide what happens to Plans tab and Audio icon: hidden in v1
* [x] Update `1_product-requirements.md` and `2_architecture.md` to mention the v1 narrowing

**Done when:** decisions are written down here.

---

## Step 1 — App foundation  (built, visual check pending)

* [x] Tailwind CSS v4 (`@tailwindcss/vite`) with design tokens in `@theme` (color, radius, type, breakpoints), light theme first (`src/styles/index.css`)
* [x] Load DM Sans, self-hosted through `@fontsource-variable/dm-sans` (latin + latin-ext only, so it works offline)
* [x] Add a router (React Router)
* [x] Folder structure (folders are added as each step needs them):

```text
apps/web/src/
├── app/            # app.tsx (routes), app-shell.tsx (navigation + layout)
├── components/     # shared UI: page-title.tsx now; Button, Chip, Sheet, Card later
├── features/
│   ├── today/
│   ├── reader/
│   ├── search/
│   ├── library/    # "Saved": highlights, bookmarks, notes
│   └── you/        # downloads, storage, preferences
│   # added later: bible/ (data access), download/ (first-run flow)
├── db/             # Dexie schema, repositories (step 3)
└── styles/         # index.css (Tailwind import, @theme tokens, base styles)
```

* [x] Responsive navigation: bottom tabs (phone) → icon rail (`md`, 48rem) → sidebar with brand (`lg`, 70rem)
* [x] Placeholder screens: Today, Read, Search, Saved, You

Notes:

* The tabs are **Today, Read, Search, Saved, You**. The design's Plans tab is left out (reading plans are not in the MVP) and Saved from the desktop design takes its place on phone, so all sizes share one list.
* Navigation state uses `aria-current="page"` (set by React Router) as the styling hook, so the active tab is also exposed to screen readers. The page opts into OS text scaling with `<meta name="text-scale">` where supported, and the root font size is left alone.
* Colors are estimated from the screenshots. Replace with exact values if you have the source design.
* Dark theme tokens come with the reader preferences in step 6.

**Done when:** you can navigate all tabs at 390, 834 and 1280 widths and it looks like the design shell.

---

## Step 2 — Bible data pipeline  (built)

* [x] Source: **eBible.org USFX** (structured XML) for KJV and WEB. No scraping, no hand parsing of text. The files are **vendored** in `data/sources/` (gzipped, about 6 MB) with their copyright pages, because eBible republishes the files periodically and builds must be reproducible. `data/sources/translations.json` holds the metadata, license note and source URL/date per translation (now 11 translations, see D4).
* [x] Converter: `apps/web/scripts/usfx.ts` (parser) and `build-bibles.ts` (build + validation). Run `npm run build:bibles`; `dev` and `build` run it first, and it skips work when sources and scripts are unchanged.
* [x] Output (git-ignored, generated into `apps/web/public/bibles/`):

```text
public/bibles/
├── manifest.json   # translations, license, source, file name, size in bytes, expected book/chapter/verse counts
├── kjv.json        # whole translation: { id, books: [ { id, chapters } ] }
└── web.json
```

* [x] One file per translation (about 5 MB, about 1.3 MB gzipped on the wire): one request, one progress bar, no partial state to repair. The manifest has the exact byte size so step 4 can show progress while the response streams in.
* [x] Data model (`src/features/bible/types.ts`): a chapter is a list of **blocks** (`p`, `q1`-`q3` poetry, `li`, `d` psalm superscription, `s` heading, `sp`, `b` stanza break). Text is plain strings plus `{ t, i, wj }` runs (italic = words added by translators, `wj` = words of Jesus) and `{ v }` verse markers. A verse is whatever follows its marker, so it can span several poetry lines. `versesOf(chapter)` flattens to plain verses for search, copy and compare.

```text
{"k":"q1","c":[{"v":1},"The LORD ",{"t":"is","i":1}," my shepherd; I shall not want."]}
```

* [x] Book list (`src/features/bible/books.ts`): id, name, testament, chapter count for the 66 books.
* [x] Validation, build fails on any of these: all 66 books present, chapter counts per book, chapters in order, verses numbered 1..N without gaps, no empty verses (except WEB's known omissions), no scripture text outside a verse, unknown XML elements, verse ranges. KJV must total exactly 31,102 verses.
* [x] Tests: `npm test` (parser and `versesOf`).

Results:

| Translation | Verses | Size | Gzipped |
| ----------- | ------ | ---- | ------- |
| KJV | 31,102 | 5.1 MB | about 1.4 MB |
| WEB | 31,103 | 4.9 MB | about 1.3 MB |

Notes and decisions:

* **Left out on purpose:** footnotes, Strong's numbers, Apocrypha, book introductions. They can be added later without changing the model for verses. (Cross references and Strong's numbers came later as separate downloads, see section 6a.)
* **WEB omitted verses.** Five verses are empty in WEB because it follows the older manuscripts: Luke 17:36, Acts 8:37, 15:34, 24:7, Romans 16:25. The reader should show them as omitted, not as an error.
* **Versification differs in Romans.** WEB places the closing doxology at the end of chapter 14 (14:24-26) and KJV at the end of chapter 16 (16:25-27). Romans 14 has 23 verses in KJV and 26 in WEB, Romans 16 has 27 and 25. The compare view (step 10) must match verses by chapter and verse and tolerate gaps.
* **Edition.** WEB is **World English Bible Classic** (eBible.org `eng-web`, the 2020 stable text), which reads "Yahweh is my shepherd" as in the design. The "Updated" edition (`engwebp`, "The LORD is my shepherd") was used at first and replaced.
* **Licensing.** Both are public domain. WEB: the name is a trademark of eBible.org, so do not change the words and still call it WEB (dropping notes is fine). KJV: outside the UK it is free; inside the UK the Crown's letters patent cover **printing**, not apparently digital use, but check this before a UK store release.
* **Offline caching.** `public/bibles` is about 10 MB. The service worker (step 5) must **not** precache it, because step 4 downloads one translation on demand.
* **Updating a source.** Download the new `*_usfx.zip` from eBible.org, gzip the `.xml` into `data/sources/<id>/`, update `source.date` in `translations.json`, run `npm run build:bibles`. Validation shows what changed.

**Done when:** `npm run build:bibles` produces files and the validation passes for both translations. ✅

---

## Step 3 — Local database  (built)

* [x] Add Dexie (`dexie`; `fake-indexeddb` for tests)
* [x] Tables (`src/db/database.ts`):

```text
translations     id, name, abbreviation, status, downloadedAt, version
chapters         [translationId+bookId+chapter], blocks      (formatted text, for the reader)
verses           [translationId+bookId+chapter+verse], text  (plain text, for search, copy, compare)
readingProgress  id, translationId (unique), bookId, chapter, verse, updatedAt, deletedAt
highlights       id, [bookId+chapter+verse] (unique), color, updatedAt, deletedAt
bookmarks        id, [bookId+chapter+verse] (unique), updatedAt, deletedAt
notes            id, [bookId+chapter+verse] (unique), body, updatedAt, deletedAt
settings         key, value
```

* [x] Repository functions so UI never calls Dexie directly:
  * `src/db/bible-store.ts`: `storeTranslation`, `deleteTranslation`, `listTranslations`, `getTranslation`, `getChapter`, `getChapterVerses`
  * `src/db/user-store.ts`: `saveHighlight` / `removeHighlight` / `getChapterHighlights`, `saveBookmark` / `removeBookmark` / `getChapterBookmarks` / `listBookmarks`, `saveNote` / `removeNote` / `getNote` / `getChapterNotes` / `listNotes`, `saveReadingProgress` / `getLastReadingProgress`, `getSetting` / `setSetting`
* [x] Highlights, bookmarks and notes are keyed to book/chapter/verse, **not** to a translation, so they follow the user when they switch translation
* [x] Tests: `src/db/db.test.ts` (runs on `fake-indexeddb` in Node)

Notes and decisions:
* **Whole translation in one transaction.** `storeTranslation` writes chapters, verses and the translation record together and replaces any earlier copy, so a failed or interrupted write leaves the old state. `version` stores the manifest's `generatedFrom` hash, so step 4 can tell when a newer edition is available.
* **One per verse.** A verse has at most one highlight, one bookmark and one note (unique index). Removing one sets `deletedAt`; adding it again revives the same record with the same `id`, so a later sync sees one record per verse. An empty note counts as removing it.
* **Highlights have no `translationId`.** The earlier draft had an optional one; it was dropped to match the rule above.
* **One reading position per translation.** "Continue reading" uses the most recent one across translations.
* **Timestamps** are epoch milliseconds. **Ids** use `crypto.randomUUID()`, which needs a secure context (HTTPS or localhost).

**Done when:** unit tests write and read a chapter and a bookmark. ✅

---

## Step 4 — First-run and download  (built, browser check pending)

The core of v1.

```text
Open app
   │
   ▼
Any translation downloaded? ──Yes──► Today
   │ No
   ▼
Welcome screen: "Download a Bible to read offline"
   │
   ▼
Online? ──No──► "Connect to the internet to download" + retry
   │ Yes
   ▼
Choose translation (KJV / WEB, size shown)
   │
   ▼
Download one file, progress bar
   │
   ▼
Validate ──fail──► Delete partial data, retry download
   │ ok
   ▼
Mark downloaded ──► Today
```

* [x] Welcome / choose translation screen (`src/features/download/welcome-page.tsx`), shown instead of the app while no translation is on the device. It uses the design's **"Bible versions" sheet** (translation picker option B, `bible-versions.tsx`): "On this device" and "Available" lists, each translation with its license and size and a Download button. The design's version search is left out. Since there are more translations, each has a one-line description, and language chips (All · English · தமிழ்) filter the Available list
* [x] Fetch `manifest.json`, then the translation file as a stream, with progress against `bytes`; parse, validate and store it in one database transaction (`download.ts`)
* [x] Progress in MB (`2.1 of 5.1 MB`), Cancel, and Try again on failure. Offline shows "Connect to the internet to download a translation" and retries by itself when the connection returns
* [x] No partial resume: nothing is written until the whole file has arrived and passed validation, so an interrupted download leaves no data and simply starts again. There is no `downloading` status to clean up on the next launch
* [x] Validate books, chapters and verses per book and the verse total against the manifest (`validate.ts`), then store with status `downloaded`
* [x] Request persistent storage after the first successful download
* [x] You tab: Bibles section with the same list: downloaded translations with size and Remove (highlights, bookmarks and notes are kept), and the others to download. Removing the last translation goes back to the welcome screen
* [x] Downloads run outside React (`download-manager.ts`), so one keeps going while you move between tabs
* [x] Tests: `download.test.ts` (validation, including the real generated files; streamed download with progress; dropped connection, damaged file and cancel store nothing)

**Done when:** you can download KJV, kill the tab mid-download, reopen, restart the download and finish, with no leftover partial data.

---

## Step 5 — Offline app shell (PWA)  (built, browser check pending)

* [x] `vite-plugin-pwa` (Workbox `generateSW`) and app manifest: name The Bible, short name Bible, cream theme and background color, standalone
* [x] Icons: `public/icon.svg` (the open book in cream on maroon). `npm run icons` generates the favicon, PWA icons (64, 192, 512, maskable 512) and the Apple touch icon (`pwa-assets.config.ts`). Replaces Vite's default favicon
* [x] Precache the app shell and fonts: 18 files, about 480 KB. `public/bibles/` is **not** precached (it is downloaded on demand into IndexedDB), and navigations to `/bibles/` never get the app page
* [x] Updates wait for the user: "A new version of the app is ready. Reload / Later". First install shows "The app is ready to work offline" (`src/features/pwa/update-prompt.tsx`)
* [x] Offline indicator: "Offline. Downloaded Bibles still work." above every page (`offline-badge.tsx`)
* [x] "Add to Home Screen" hint on Today and You (`install-hint.tsx`): an Install app button where the browser offers it (Chrome, Edge, Android), step-by-step text on iPhone and iPad Safari, nothing once installed or dismissed
* The service worker only runs in a production build: test with `npm run build && npm run preview` (http://localhost:4173), not `npm run dev`

**Done when:** with the network turned off in DevTools, a hard reload still opens the app and shows downloaded content.

---

## Step 6 — Reader  (built, browser check pending)

* [x] Chapter view from the local DB (`src/features/reader/`): book eyebrow, chapter title ("Psalm 23", "Genesis 1"), paragraphs, poetry lines indented by level, section headings, psalm titles, italics for words the translators added, small verse numbers (each with an `id`, e.g. `#v16`). DM Sans at the design's 19px / 1.75
* [x] URLs: `/read/kjv/jhn/3`. `/read` reopens the last reading position, else Genesis 1 (KJV if downloaded)
* [x] Book + chapter picker: the design's "Find a passage" dialog, with Old / New Testament and a book list that opens to a chapter grid. Opened from the passage button in the top bar or the middle of the chapter bar
* [x] Previous / next chapter: the design's joined chapter bar, crossing book boundaries (Malachi 4 → Matthew 1), stopping at Genesis 1 and Revelation 22
* [x] Translation switcher: the KJV chip opens a menu of downloaded translations (same chapter in the other one) and "Add translation" (→ You)
* [x] `Aa` panel: text size (16-30px, 7 steps) and the System / Light / Dark theme. Text size is kept in `localStorage`, like the theme
* [x] States: chapter not found, translation not on this device (with a link to download it or read in another), chapter missing from the database
* [x] Save reading position when the chapter changes (verse 1 for now; per-verse position while scrolling comes later)
* [x] Tests: `navigation.test.ts` walks all 1,189 chapters forwards and backwards

Notes:
* The KJV's 1769 paragraph marks (¶, 2,970 of them) are removed by the converter (`scripts/usfx.ts`), so they appear nowhere: not in the reader, search or copied text.
* Words of Jesus are stored (`wj`); coloring them is an option in Reading settings (see section 6a).
* The `Aa` button is now a gear ("Reading settings") with more reading options (section 6a).
* Highlights, bookmarks, notes and verse actions are step 9; Compare is step 10.

**Done when:** Genesis 1 through Revelation 22 can be read offline, with correct next/previous.

---

## Step 7 — Today screen  (built, browser check pending)

Follows the design's "Native · Today" screen: date, Today title, a settings button (→ You).

* [x] Continue Reading card from `readingProgress`: "Psalm 23", "King James Version · Verse 4", Resume. Opens the reader at that verse (`/read/kjv/psa/23#v4`). New users get "Start reading · Genesis 1"
* [x] Reading position is now per verse: the reader saves the verse at the top of the screen once scrolling stops (`src/features/reader/reading-position.ts`), and `#vN` in a reader URL opens the chapter at that verse
* [x] Verse of the Day from a bundled list of **366** well-known verses (`src/features/today/verse-of-the-day.ts`), one for each date of the year (29 February included), so the same date shows the same verse every year and nothing repeats within a year. Lamentations 3:23 on 1 January, Luke 2:10 on 25 December; never two days in a row from the same book. Changes at local midnight and is shown in the translation the user reads. Tests check every verse has text in every translation. A translation that combines a daily verse with the one before it (TCV joins Psalm 1:1–2) shows that verse, labelled with the range. Tapping the verse opens it in the reader
* [x] Bookmark (toggles, saved as a normal bookmark) and Share (Web Share API, else copy to clipboard) on that card
* [x] The Add to Home Screen hint stays below the cards

**Done when:** closing and reopening the app shows "Continue Reading — Psalm 23 · Verse 4" correctly.

---

## Step 8 — Search  (built, browser check pending)

The Search tab is the design's "Find a passage": one box for references and words; with nothing typed it shows the Old / New Testament book list (shared with the reader's picker, `src/features/reader/book-list.tsx`). The query is in the URL (`/search?q=love`), so Back returns to the results.

* [x] Reference parser (`src/features/search/reference.ts`): `John 3:16`, `John 3`, `jn 3`, `Genesis`, `Ps 23`, `1 Cor 13:4`, `I John 4.8`, `Matt. 5:9`, `John 3:16-18` (opens at 16). Full names, USFM ids, common short forms and unambiguous prefixes. Invalid references explain themselves: "John has 21 chapters.", "John 3 has 36 verses."
* [x] A reference shows a "Go to" card (with the verse text for a verse) that opens the reader at that verse
* [x] Full-text search **without a library or stored index** (decision D5): the translation's 31,000 verses are read from IndexedDB once per session, split into words and kept in memory (`searchable.ts`); each search scans them (about 10-25 ms for the whole KJV). Simpler than MiniSearch / FlexSearch and nothing to keep in step with downloads
* [x] Matching: every word must appear, in any order; a word matches words starting with it ("love" finds loved, loveth, lovest, not glove); case and punctuation ignored. Results in Bible order, with matches highlighted; 50 at a time with "Show more"
* [x] Searches the translation the user reads, with a KJV / WEB switch when both are downloaded
* [x] No-results state ("No verses in KJV contain …. Check the spelling, or try fewer words.")
* [x] Tests: reference parsing, matching and highlighting, Bible order from the database, and the whole KJV ("love" 442 verses, "love God" 92)

**Done when:** searching `love`, `love God`, `John 3:16`, `Genesis` works with airplane mode on.

---

## Step 9 — Highlights, bookmarks, notes  (built, browser check pending)

Highlights, bookmarks and notes belong to a verse, not a translation (`VerseRef`), so they show in KJV and WEB alike.

* [x] Tap a verse (or press its number, which is a button for keyboard users) to open the actions; tap it again, press Close or Escape to clear. Not modal: tapping another verse moves the selection. Bottom sheet on phone (the page scrolls the verse above it), panel on the right from `lg` with the verse text (`src/features/reader/verse-actions.tsx`)
* [x] Each verse's text is split into runs tagged `data-verse` (`verse-parts.ts`), so a verse over several poetry lines highlights and selects as one
* [x] Highlight: yellow, green, blue, pink + remove, one verse at a time. Dark mode uses darker, muted versions of the four colors (`--color-hl-*` in `index.css`)
* [x] Copy with the reference (“…” John 3:16 (KJV)); Share uses the Web Share API and falls back to copy (`src/features/bible/share-verse.ts`, also used by Today)
* [x] Save (bookmark) toggle; saved verses and verses with notes are marked next to the verse number
* [x] Note editor, one note per verse; saving an empty note deletes it
* [x] Saved tab (`/saved`): Bookmarks, Highlights, Notes, newest first, each showing the verse in the translation being read and opening it in the reader at that verse
* [x] Tests: verse splitting, chapter markup (highlights over several lines, selection, marks), listing highlights and notes, reading several verses at once

**Done when:** all of the above works offline and survives reload.

---

## Step 10 — Compare translations  (built, browser check pending)

* [x] Download WEB as a second translation (already possible from the You tab since step 4)
* [x] Compare mode in the reader: each verse in the translation being read, with the other under it, labelled KJV / WEB as in the design (`src/features/reader/compare-text.tsx`). Tapping either line opens the verse actions; highlights, bookmarks and notes show on the first line
* [x] Only offered when 2+ translations are downloaded: the compare button (two columns) appears in the reader bar next to the translation
* [x] The choice is kept in localStorage (`compare.ts`) and follows a translation switch (reading WEB compares with KJV). Switching compare on or off stays on the verse being read
* [x] Verses are paired by number; the one difference between KJV and WEB (the doxology at Romans 16:25-27 in KJV is 14:24-26 in WEB) shows "Not in … at this verse number" on the empty side
* [x] Tests: choosing the partner translation, pairing verses, compare markup

**Done when:** with KJV and WEB downloaded, compare shows both per verse offline; with one, the button is not shown.

---

## Step 11 — Polish and release  (built; deploy and real-device check pending)

* [x] Every screen checked in a browser (Playwright Firefox screenshots, phone and desktop, light and dark). Fixed: the bottom tab bar could be painted over by verse numbers; tab page titles and layout now match; the verse actions sheet scrolls the verse into view when the note editor opens
* [x] Empty / loading / error states against requirements section 6: no search results, no bookmarks / highlights / notes, no internet (offline label; "Connect to the internet to download a translation" with retry), failed download (message and Try again), loading lists and chapters. Sync status waits for sync (after v1)
* [x] Accessibility pass: axe-core (WCAG 2.2 AA) on every screen in both themes, in the e2e tests. Fixed: two buttons whose names did not include their visible text (translation menu, chapter pager). Every token pair checked for contrast; muted text darkened slightly (#665e50) to pass on the accent tint. Highlights and marks never rely on color alone (check mark on the chosen color, icons for saved and notes)
* [x] Tests: Playwright e2e against the production build and its service worker (`npm run test:e2e`): download KJV, go offline, read, page chapters, highlight, save, note, search by words and reference, reload, Saved tab, continue reading; text size and theme survive reload; compare after downloading WEB. Firefox, at phone and desktop widths
* [x] CI: GitHub Actions runs lint, build, unit tests and e2e on every pull request (`.github/workflows/ci.yml`)
* [x] Deploy the web app to **GitHub Pages** at `diasraphael.github.io/the-bible/` (decided after trying Cloudflare, whose Workers setup was too fiddly). `.github/workflows/deploy.yml` builds with `BASE_PATH=/the-bible/` (Vite base, router basename, manifest scope, service worker rules) and copies `index.html` to `404.html` for direct links. Needs a public repo (free plan) and Pages source set to GitHub Actions
* [ ] Verify on real iPhone and Android: install, download, airplane mode

**Done when:** the v1 Definition of Done below passes.

---

# 6. v1 Definition of Done

A new user can:

* [ ] Open the app online and download KJV
* [ ] Turn off the internet and read any chapter
* [ ] Navigate books and chapters, adjust text size and theme
* [ ] Search by reference and by words, offline
* [ ] Highlight, bookmark and add notes, offline
* [ ] Close and reopen the app and continue where they left off
* [ ] Delete a downloaded translation and download another
* [ ] Use the app on phone, tablet and desktop widths

---

# 6a. Built after the plan

Added after the v1 steps above, each in its own pull request:

* **Readability** (Reading settings, the gear in the reader and on Today): Literata serif or DM Sans; paragraphs or verse by verse, with optional lines between verses; left or justified; compact, normal or relaxed line spacing; words of Jesus in the brand color; line length follows text size; verse numbers in a margin; softer text in dark mode; on phones the top bar hides while reading down
* **More translations**: the seven other public-domain English Bibles, then Tamil IRV and TCV, with each Bible's own book names in the reader, book list, Today, Saved, Search and shared verses. Search reads Tamil words and Tamil references (`யோவான் 3:16`). See D4 for the license rules
* **Credit lines** for CC BY-SA translations under every chapter, with Source and License links
* **Updates for downloaded Bibles**: the manifest gives each translation a `textHash`. When the app starts online, it brings downloaded Bibles' names, credit lines, links and book names up to date without a new download. A changed text shows "Update available" in You → Bibles and a notice on Today. Bibles downloaded before this change get their own hash only if they came from the same build; otherwise no update is offered for them
* **Bible list**: a line about each translation, and language chips
* **Share a verse as a picture**: Share opens a dialog with the verse drawn on a canvas (1080 × 1080, or 1080 × 1920 for stories) in Literata or DM Sans (the reader's font choice) and the app's colours: cream, midnight or wine. The verse shrinks from 64 px (76 px for stories) until it fits, with an ellipsis as a last resort; the reference, the app's name and, for CC BY-SA Bibles, a credit line ("Hindi Indian Revised Version · © Bridge Connectivity Solutions · CC BY-SA 4.0") go under it. "Share image" uses the Web Share API with a PNG file where `navigator.canShare({ files })` allows (phones); "Save image" downloads it; "Share as text" is the old behaviour. Style and shape are remembered
* **Words in the original**: Strong's Greek (1890) and Hebrew (1894) dictionaries, public domain, from Open Scriptures' JSON (CC BY-SA; no version is named, so the credit links CC BY-SA 3.0 and `word-study.json` says why). `data/sources/strongs/` keeps both files (gzipped). `scripts/word-study.ts` reads the Strong's tags (`<w s="G25">`) in eBible.org's KJV USFX, skipping the Apocrypha, and `build-bibles.ts` writes `word-study.json`: each verse's `[number, KJV English]` pairs plus one `[lemma, transliteration, meaning, KJV renderings]` entry per number used (14,056 words for 31,099 verses; 7.7 MB, about 2 MB gzipped). The build fails if an Old Testament verse points at Greek, or the other way round, or if more than 20 numbers are missing from the dictionaries. It is an optional download in You → Study or from the verse panel, stored in Dexie's `originalWords` and `lexicon` tables (database version 3), with its own `textHash`. Because verses line up by number, the same list shows under every translation; outside English a note says the English words are the KJV's. Tapping a word in the reader selects its verse and finds the word under the tap (`caretPositionFromPoint`, else `caretRangeFromPoint`); a card for it sits above the list when its KJV English matches. Tapping another word in the same verse switches the card, the same word or the verse number clears the selection, and a double-click is left alone so the browser can select the word. That keeps the device's own Look Up (press and hold, or double-click, then Look Up) working for meanings in every language, which the panel points to outside English
* **Search and Saved on wide screens** (`lg`, 70rem and up; phones and tablets keep one column): both pages widen to Today's 64rem. Search with nothing typed shows `BookBrowser` (`src/features/search/book-browser.tsx`): the testament's books in a pinned list on the left, the chosen book's chapters in a large grid on the right, starting at the book being read. Word results get a pinned "Books with results" list with counts (`countByBook`); choosing a book narrows the results, and "All books" brings them back. Saved puts its three tabs down the side with an icon and a count, and shows the verses as cards in two columns, five lines each. `useBreakpoint('lg')` (`src/lib/use-media-query.ts`) picks the Search layouts; Saved needs only `lg:` classes
* **One set of breakpoints**: three, and every page switches at the first two. md 48rem: icon rail; dialogs centred; the verse sheet starts beside the rail with its content kept to 36rem. lg 70rem: sidebar; verse panel; tab pages and the welcome page in two columns (You with Bibles beside reading settings); the reader's margin arrows and 21 px default text. xl 90rem, only in the reader, for what needs the most room: the chapter panel and compare's two columns. The verse panel takes the room of both, and of the margin arrows, so with a verse selected the reader is one plain column. `sm` and `2xl` are switched off. The names and values live in `src/lib/breakpoints.ts` and in `--breakpoint-*` in `index.css`; a unit test keeps them equal, code uses `mediaQuery()` / `useBreakpoint()`, and the end-to-end tests size windows with `breakpointPx()`. Every tab page and the welcome page share one frame (`pageFrame` in `src/components/page.tsx`). From lg the reader keeps to the same 64rem frame: the toolbar's buttons line up with the tab pages' content, the margin arrows sit in 2.5rem gutters (the tab pages' side padding), and the chapter panel is 14rem, so the text, both arrows and the panel fit. The toolbar's popovers open under their buttons (`usePopoverBelow`) instead of at the screen's edge
* **Finding a Bible, and covers**: the Available list (welcome page and You) has a search box. `matchesTranslation` (`src/features/download/find-translation.ts`) needs every typed word to start a word of the abbreviation, name, description, license or language name, the last in English and in the language itself (`Intl.DisplayNames`), so `tamil`, `தமிழ்` and `1611` all work; Latin accents are ignored, Indic vowel signs kept. It combines with the language chips, and "Show all" clears both when nothing matches. Each row has a cover drawn by the app (`BibleCover`): cloth in a colour chosen per Bible (`cover-colour.ts`, so Bibles in one language differ), a short title in the Bible's own script, the abbreviation and the year in gold. The title and year are `cover` in `translations.json`, taken from each Bible's eBible copyright page and description; they reach downloaded Bibles through `applyManifest`, so covers show offline. They are not `textHash` inputs, so adding them offers no Update. Publishers' covers are not used: the open licenses cover the text, not cover art or brands, and each translation is printed with many covers
* **Hindi, Malayalam and Telugu**: seven more Bibles from eBible.org, all CC BY-SA 4.0 (none of eBible.org's Bibles in these languages is public domain; the Easy-to-Read Version is left out because it may not be redistributed). Hindi IRV and Contemporary Version; Malayalam IRV, Sathyavedapusthakam 1910 (modern spelling) and Contemporary Version; Telugu IRV and Contemporary Version. The Biblica ones are named without the Biblica® trademark, as the license asks for a changed copy. The parser learned their markup: table rows (census lists in Joshua, Ezra, Nehemiah) become list lines with cells joined by " — "; a psalm's closing note (`qd`) is a title line; list and letter openings (`lh`, `lf`, `po`) after a verse stay in that verse; the Hindi IRV's bracketed cross references (`bdit`) are left out. `bookNameField`, `bookNamesFromLong` and `bookNameFixes` in `translations.json` pick plain book names, since BookNames.xml's `long` is a heading in these translations
* **More languages**: thirteen more Bibles from eBible.org. Under CC BY-SA 4.0: the Indian Revised Version in Kannada, Marathi, Gujarati, Bengali, Punjabi and Odia (Bridge Connectivity Solutions), and the Contemporary Version in Kannada, Marathi and Bengali (Biblica, named without the Biblica® trademark). Public domain: Reina-Valera 1909 (Spanish), Louis Segond 1910 (French), Luther 1912 (German) and the Bíblia Portuguesa Mundial (Brazilian Portuguese, a draft eBible.org is still revising). Louis Segond numbers psalm titles as verse 1, as French Bibles do; like the Geneva Bible's small differences, its verses keep the source's numbers. The Russian Synodal Bible is left out for now: it numbers the Psalms (and a few other chapters) as the Greek Bible does, so it needs a verse-number map before compare, references and the verse of the day can use it. `sourceFixes` in `translations.json` (`scripts/source-fixes.ts`) corrects a source's markup before parsing, each fix with a reason and an exact match count: in the Bengali IRV five title and heading lines tagged as poetry; in Reina-Valera 1909 the psalm titles written inside verse 1 (124, one pattern) and twelve empty verse markers left between chapters where that edition numbers a verse differently (Jonah 1:17 is its 2:1). The source files stay as published. With fifteen languages the language chips are one row that scrolls sideways (swiped on phones, a thin scrollbar on wide screens), so they no longer push the list down
* **Still more languages**: eighteen more Bibles from eBible.org, each licence read on its copyright page. CC BY-SA 4.0: Assamese IRV; Nepali Contemporary Version and Unlocked Literal Bible (Door43); Chinese Contemporary Bible in simplified and traditional characters (`zh-Hans`, `zh-Hant`, so each gets its own language chip); Vietnamese Contemporary Bible; Tagalog Unlocked Literal Bible (Door43); Swahili (Neno), Yoruba, Igbo and Hausa Contemporary Versions (Biblica). Public domain: Vietnamese 1925, Riveduta 1927 and Diodati 1885 (Italian), De Heilige Schrift 1917 (Dutch), the Kulish Bible (Ukrainian), Biblia en Español Sencillo. CC BY 4.0: Schlachter 1951 (German). Left out: Polish UBG and Zulu 2024 (CC BY-ND), Indonesian AYT (non-commercial), the Chinese Union Version with New Punctuation (its 1988 edition is claimed by its publishers, whatever eBible.org's label says) and Korean 1910 (1 Peter 5 is missing). The parser learned Biblica's newer markup: proper names (`pn`) and table line-break hints (`optionalLineBreak`) keep their text, the comma between two footnote callers (`fm`) and editors' notes between verses (`iex`) go with the footnotes, and the people's answer after a verse (`pmr`, "Amen!" in Deuteronomy 27) stays in that verse. Source fixes: the Chinese texts set Isaiah 38:21–22 between verses 6 and 7, so they are moved back to the chapter's end (the credit note says so); two of Diodati's oracle titles in Isaiah are set as titles. Book names: Italian's capitals and headings become plain names in the translation's spelling, Vietnamese 1925's "I Giăng" becomes "1 Giăng" and the Nepali ULB's Devanagari digits become ASCII ones, so reference search reads them. Word search finds a term written in Chinese characters anywhere in a verse, since Chinese puts no spaces between words (`text-search.ts`), and `versesOf` joins Chinese poetry lines without the space it puts between other lines
* **Right-to-left Bibles**: five more from eBible.org. Public domain: the Arabic Van Dyck Bible (1865). CC BY-SA 4.0 (Biblica, named without the trademark): the Arabic New Version (Ketab El Hayat), the Persian Contemporary Bible, the Urdu Contemporary Version and the Kurdish Sorani Standard Version. Left out: the Arabic Good News Bible and the Urdu Geo Humwatan (CC BY-NC-ND), the Old Persian Version (its verse numbers differ from the KJV's in 21 chapters, and verse numbers are not mapped yet), and the Modern Hebrew Bible (Delitzsch; public domain, but where its Old Testament text comes from needs checking, and its book names are partly machine-made). The parser now reads a verse range with a direction mark in it ("3\u200f-5", Persian and Urdu), drops Biblica's inline cross references (`rq`), and numbers the rest of a combined verse that ends its chapter (the Persian CV joins verses often, as in Genesis 5:3–5 and Joshua 12:9–24). Source fixes: three lines of the Van Dyck that repeat the verse before (or note "to verse 73") before verse 1 of Nehemiah 7–8 and Jeremiah 39 are left out; a psalm title (Urdu Psalm 69) and an opening "Hallelujah!" (Kurdish Psalm 136) set as poetry become title lines. In the app, `languageProps(language)` (`text-direction.ts`) gives every element that holds a translation's text its `lang` and `dir`: the reader (with the book name's row, so it starts on the right), each compared line in its own direction, the verse panel, search results, Saved, Today and cross references. The UI around them stays left to right; the reader already used logical (start/end) spacing, and "left" alignment is now `text-start`. The share picture draws the verse in the translation's direction (`ctx.direction`). CSS: letter spacing (small-caps labels) is off for Arabic script, which joins its letters, and slanted (italic) titles are upright; the reader sets Arabic-script text 15% larger (`--script-scale`), since the system font standing in for Literata looks small, and scales compared lines in the other script back. Search folds Arabic-script vowel marks, the stretching line and alef forms on both sides (`fold` in `text-search.ts`), so "محبت" finds "مَحَبّت" and highlights it as written
* **Combined verses and Indian-script labels**: a verse range in the source ("3-5") is kept as a marker with its last number (`{ v: 3, to: 5 }`); the numbers it covers still follow as empty verses, so verse numbering and verse counts are unchanged. `versePartsOf` shows the range once ("3–5", `aria-label` "Verses 3–5", acting as its first verse) and puts a hidden link target for each covered number right after it, so "#v4" lands on the range; `verseBlocksOf` keeps covered numbers in the range's paragraph. Many Bibles have them (141 in each Chinese CCB, 165 in the Telugu CV, 1,626 in the Persian CV); the build reports them apart from verses that are really empty. Letter spacing is now off for every Indian script the app has (Kannada, Marathi, Gujarati, Bengali, Punjabi, Odia, Assamese and Nepali joined Tamil, Hindi, Malayalam and Telugu). The Modern Hebrew Bible stays out: its source page credits Delitzsch, who translated only the New Testament, and does not say where the Old Testament text comes from. `docs/6_phone-checklist.md` lists what to try on real phones
* **Simple meanings of hard words**: `data/sources/hard-words.json`, written for this app. `quiet`: common old words (thou, hath, unto): no line, but explained. `words`: hard words in any English Bible. `senses`: words whose old meaning is not today's (prevent, conversation, meat), only in the Bibles listed in `oldBibles`. `verbs`: 1,253 old forms (loveth → loves, knowest → (you) know), found once by a script from the KJV-era Bibles' words that the modern ones (WEB, BSB) never use, with the modern form picked from the modern Bibles' words, then checked by hand; also quiet and old-Bibles-only. Each entry is `[forms, meaning, Easton's headword]`. `build-bibles.ts` fails if a form is listed twice, a form is in none of the Bibles it applies to, or a linked headword is not in the dictionary (`scripts/hard-words.ts`). The app loads the list as its own precached chunk (about 20 KB gzipped) the first time an English Bible is read (`useHardWords`). `ChapterText` wraps the non-quiet words of verse text in `<span data-hard>` (through `HardWordsContext`), and the "Mark words with simple meanings" setting only adds the `word-marks` class that draws the faint dotted accent line, closer to the text than the selected verse's grey one. The tap handler now also gives the tapped word's box (`Range.getClientRects`). The reader shows a popup for a non-quiet hard word (`WordPopup`: below the word, or above it with no room, always on screen; Escape, a tap outside, scrolling or resizing closes it); any other tap selects the verse as before. The popup has the meaning, one line about the original word when downloaded, "More" (Easton's article, or its download), and "Verse tools" / "All words" into the panel. Compare mode and other languages have no popups
* **The verse panel's tabs**: Verse, Words, Cross references (a WAI-ARIA tab list: arrows, Home, End). The reader keeps the tab with the selection: a new verse opens on Verse, another word of the same verse keeps the tab, and the popup's buttons open the tab they name. Words (`VerseWords`) shows the tapped word's simple meaning, the verse's other hard words (all of them, quiet ones too, so nothing is popup-only) and the original words. The phone fold-outs for original words and cross references went, since the tabs keep the sheet small
* **Bible dictionary**: Easton's Illustrated Bible Dictionary (1897), public domain, from CrossWire's SWORD module (version 2.0.1, text from CCEL; its configuration says "Public Domain -- Copy Freely"). `data/sources/easton/` keeps the module's four files and configuration unchanged; `scripts/easton.ts` reads the compressed zLD format (index, keys, zlib blocks) and keeps each entry's title and paragraphs as plain text (references kept as their words; some of the module's reference targets are wrong, so they are not links). The three headwords listed twice (Hail, Kadesh, Salmon) are joined. `dictionary.json` holds 3,960 entries by lookup key (`dictionaryKey`: lower case, hyphens as spaces): 2.7 MB. An optional download in You → Study and under "More", stored in Dexie's `dictionary` table (database version 4), with its own `textHash`
* **Accounts and sync** (instead of FastAPI, see D2): the user's apps share one account system, the Supabase project made for Roots, so there is no users table here: rows point at Supabase's `auth.users`. `supabase/schema.sql` adds `bible_highlights`, `bible_bookmarks`, `bible_notes` (one row per person and verse) and `bible_reading_progress` (per person and Bible), with row-level security limiting every read and write to the owner, no deletes (removals are rows with `deleted_at`), size checks, and a trigger that ignores a write older than the stored row (by `updated_at`, the device's time of the change) and stamps `synced_at` (the server's clock) on every kept one. The session lives in `localStorage` under `roots.auth`, the same key as Roots: both apps are on the diasraphael.github.io origin, so a sign-in or sign-out in one is one in both (the app follows `storage` events). Supabase's code loads only when a session is stored, a sign-in link was opened, or the form is used. `signedOut` is only certain when no session is stored, so an expired session offline keeps the person signed in and their data on the device. Sync (`src/sync/sync.ts`): `user-store.ts` marks each change `dirty` and announces it; `syncOnce` pushes dirty records (clearing the mark only if the record did not change meanwhile), then pulls rows by `synced_at` since the last look minus 10 seconds, applying a row only if it is newer, matching records by verse or Bible rather than id. `claimDevice` makes the device's data the account's on sign-in: data from no account is marked dirty and so merged; another account's is cleared first. `releaseDevice` clears it on sign-out. `sync-runner.ts` syncs on sign-in, start, `online`, coming back to the tab, 3 seconds after a change and every 5 minutes, one run at a time. You has the Account section (email and password, create account, or an emailed sign-in link, as in Roots; then sync status, Sync now, Sign out, with a warning if changes could not be sent). Without `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in the build, the section is hidden and the app is as before
* **Cross references**: from OpenBible.info (CC BY 4.0, mostly the Treasury of Scripture Knowledge, with readers' votes). `data/sources/cross-references/` keeps the source file (gzipped); `build-bibles.ts` checks every reference against KJV's verse counts, drops ones readers voted below 1, sorts each verse's list by votes and writes `cross-references.json` (341,506 references for 29,320 verses; 4.3 MB, about 1.3 MB gzipped). A verse is one number (book × 1,000,000 + chapter × 1,000 + verse); a passage is its first verse followed by its last one negated. It is an optional download in You → Study or from the verse panel, stored in Dexie's `crossReferences` table (database version 2), and works with any translation: the list shows each reference in the Bible being read. The credit line sits under the list. It has its own `textHash`, so a changed file offers an Update

---

# 7. After v1

In rough order:

1. ~~Accounts + FastAPI + PostgreSQL, sync of highlights/bookmarks/notes/position~~ Built with Supabase instead, see section 6a
2. Expo mobile app reusing the data model, logic and tokens, with SQLite as the local database
3. Reading plans, audio (currently Not in MVP)
