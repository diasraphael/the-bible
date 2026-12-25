# The Bible

A simple Bible app that works offline. Download a translation once, then read it
without internet. v1 is an installable web app (PWA); iOS and Android come later.

**Status:** steps 1-11 of the
[implementation plan](docs/5_implementation.md) are built and deployed to
https://diasraphael.github.io/the-bible/. Left for v1: checking on real phones.

## Features so far

- **First-run download:** choose one of 11 Bibles (nine public-domain English, two Tamil), filtered by
  language, see a progress bar in MB, cancel or retry. The file is checked book by book before anything
  is saved.
- **Reader:** chapters with paragraphs, indented poetry, headings and psalm
  titles; "Find a passage" book and chapter picker; previous / next across
  books; switch translation; adjustable text size; serif (Literata) or sans font; paragraphs or verse by verse; compact, normal or relaxed line spacing; left or justified (hyphenated); optional lines between verses; words of Jesus in the brand color. On phones the reader bar slides away while reading down.
- **Themes:** light (cream) and dark (midnight), or follow the device.
- **Manage Bibles:** the You tab lists downloaded translations, their size,
  and lets you remove one or download another. Credit lines and book names stay up to date by
  themselves; when a Bible's text is corrected, You and Today offer an Update.
- **Tamil:** Tamil book names everywhere, Tamil word and reference search (`யோவான் 3:16`).
- **Today:** Continue reading (back to the exact verse) and a verse of the
  day you can bookmark or share.
- **Search:** references (`John 3:16`, `jn 3`, `Genesis`) jump to the
  passage; words (`love God`) list matching verses, offline.
- **Verse actions:** tap a verse to highlight it (four colors), copy or
  share it with its reference, save it, or write a note. Bottom sheet on
  phones, side panel on desktop.
- **Cross references:** a one-time 4 MB download (OpenBible.info, CC BY 4.0) lists related verses
  under the selected verse, strongest first, with their text in the Bible being read; each opens in
  the reader. In the side panel on desktop, behind a "Cross references" row on phones.
- **Compare translations:** with two translations downloaded, show each verse
  in both, one under the other.
- **Saved:** bookmarks, highlights and notes in one place, each opening its
  verse.
- **Remembers your place:** Read reopens the last chapter and verse you read.
- **Works offline and installs like an app:** the app shell is cached by a
  service worker; an offline label, an update prompt and an "Add to Home
  Screen" hint (important on iPhone, where Safari otherwise may clear data).

## Tech worth knowing

| What | Used for |
| ---- | -------- |
| **Vite + React 19 + TypeScript** | The web app (`apps/web`) |
| **Tailwind CSS v4** | Styling. Design tokens live in `@theme` (`src/styles/index.css`); dark mode overrides the same variables |
| **React Router** | Pages and reader URLs such as `/read/kjv/jhn/3` |
| **Dexie (IndexedDB)** | The on-device database: Bible text, reading position, highlights, bookmarks, notes (`src/db/`). User records are sync-ready (UUID, `updatedAt`, soft delete) |
| **dexie-react-hooks** | `useLiveQuery`: screens update by themselves when the database changes |
| **USFX → JSON pipeline** | `npm run build:bibles` converts the public-domain eBible.org sources in `data/sources/` into one JSON file per translation plus a manifest, and fails the build on missing books, chapters or verses (`apps/web/scripts/`) |
| **Streamed download** | `fetch` + `ReadableStream` for byte-level progress; the whole translation is validated, then stored in one transaction, so an interrupted download leaves nothing behind |
| **vite-plugin-pwa (Workbox)** | Service worker that precaches the app shell (not the Bible files) and the web app manifest; icons generated from one SVG with `@vite-pwa/assets-generator` |
| **Vitest + fake-indexeddb** | Unit tests, including the database in Node |
| **Playwright + axe-core** | End-to-end tests against the built app and its service worker: download, go offline, read, search, highlight, note, reload; plus WCAG 2.2 AA scans of every screen in both themes |
| **GitHub Actions** | Lint, build, unit and e2e tests on every pull request |
| **oxlint** | Linting |

Translations, all public domain worldwide (each source's copyright page is in `data/sources/<id>/copr.htm`):

| | Translation | Notes |
|---|---|---|
| **KJV** | King James Version (1769) | In the UK the Crown holds printing patents |
| **WEB** | World English Bible Classic | Modern English, the "Yahweh" edition |
| **BSB** | Berean Standard Bible | Modern English; dedicated to the public domain in 2023 |
| **ASV** | American Standard Version (1901) | |
| **RV** | Revised Version (1885/1895) | Apocrypha not included |
| **YLT** | Young's Literal Translation (1898) | Word-for-word |
| **DBY** | Darby Translation (1890) | |
| **WBS** | Webster Bible (1833) | KJV in American English |
| **GNV** | Geneva Bible (1599) | Original spelling |

Bible in Basic English is left out: it is public domain only in the United States.

Other languages:

| | Translation | Licence |
|---|---|---|
| **IRV** | Tamil Indian Revised Version (2017, 2019) | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/), © Bridge Connectivity Solutions, from eBible.org |
| **TCV** | Tamil Contemporary Version (2005, 2020, 2022), modern Tamil | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/), © Biblica, Inc., from eBible.org. A changed copy may not use the Biblica® trademark, so the app names it without it |

A CC BY-SA Bible is free to share but must carry its credit and licence, so the reader shows them under
every chapter. Footnotes and book introductions are left out; the wording is unchanged. Book names come from
the translation's `BookNames.xml`, and search accepts them ("யோவான் 3:16", "1 கொரி 13").

## Run it

```sh
cd apps/web
npm install
npm run dev      # builds the Bible files, then starts Vite on http://localhost:5173
npm test
npx playwright install firefox  # once, for the e2e tests (macOS 12: prefix PLAYWRIGHT_HOST_PLATFORM_OVERRIDE=mac14)
npm run test:e2e # builds, then runs Playwright (Firefox) against the production build
npm run build
npm run preview  # the built app with its service worker, on http://localhost:4173
```

## Deploy

GitHub Pages, at https://diasraphael.github.io/the-bible/. Every merge to
`main` runs `.github/workflows/deploy.yml`: it builds with
`BASE_PATH=/the-bible/` (the app lives under the repo's name) and copies
`index.html` to `404.html`, so reader links open directly on a first visit.
To test the deployed site: `E2E_BASE_URL=https://diasraphael.github.io/the-bible/ npx playwright test`.

## Docs

[Requirements](docs/1_product-requirements.md) ·
[Architecture](docs/2_architecture.md) ·
[Database](docs/3_database_design.md) ·
[API](docs/4_api_design.md) ·
[Implementation plan](docs/5_implementation.md)

## Local setup

The [dotfiles](https://github.com/diasraphael/dotfiles) repository installs the
development environment: Homebrew, `git`, `gh`, Cursor, and Node via NVM.

### GitHub CLI

```sh
gh pr create --title "Add initial readme"   # create a PR
gh pr merge 3 --merge --delete-branch       # merge and delete the branch
```
