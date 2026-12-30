# The Bible

A simple Bible app that works offline. Download a translation once, then read it
without internet. v1 is an installable web app (PWA); iOS and Android come later.

**Status:** steps 1-11 of the
[implementation plan](docs/5_implementation.md) are built and deployed to
https://diasraphael.github.io/the-bible/. Left for v1: checking on real phones ([docs/6_phone-checklist.md](docs/6_phone-checklist.md)).

## Features so far

- **First-run download:** choose one of 54 Bibles in 31 languages (nine public-domain English; Tamil, Hindi, Malayalam,
  Telugu, Kannada, Marathi, Gujarati, Bengali, Punjabi, Odia, Assamese and Nepali; Chinese, Vietnamese
  and Tagalog; Spanish, French, German, Portuguese, Italian, Dutch and Ukrainian; Swahili, Yoruba, Igbo
  and Hausa; and, right to left, Arabic, Persian, Urdu and Kurdish), filtered by
  language, see a progress bar in MB, cancel or retry. The file is checked book by book before anything
  is saved.
- **Reader:** chapters with paragraphs, indented poetry, headings and psalm
  titles; "Find a passage" book and chapter picker; previous / next across
  books; switch translation; adjustable text size; serif (Literata) or sans font; paragraphs or verse by verse; compact, normal or relaxed line spacing; left or justified (hyphenated); optional lines between verses; words of Jesus in the brand color. On phones the reader bar slides away while reading down.
- **Big screens:** from 1120 px the text is a size larger (21 px) unless you chose a size, and arrows in
  the margins and the ← / → keys turn the chapter; from 1440 px a chapter list sits beside the text and
  folds to its toggle; the sidebar folds to icons. Both folds animate and are remembered.
- **Themes:** light (cream) and dark (midnight), or follow the device.
- **Manage Bibles:** the Profile tab lists downloaded translations, their size,
  and lets you remove one or download another. Credit lines and book names stay up to date by
  themselves; when a Bible's text is corrected, You and Today offer an Update. Each Bible has a small
  cover drawn by the app (its title in its own script, abbreviation and year), and a search box finds
  one by name, year or language, typed in English or in the language itself (`tamil`, `தமிழ்`, `1611`).
  The covers are not publishers' covers: those belong to the publishers, and each translation is
  printed with many.
- **Indian languages:** each Bible's own book names everywhere, and word and reference search in its
  language (`யோவான் 3:16`, `यूहन्ना 3:16`, `1 थिस्स 4`).
- **Today:** Continue reading (back to the exact verse) and a verse of the
  day you can bookmark or share; an update notice when a downloaded Bible's text is corrected. On wide
  screens two columns, with your recently saved verses.
- **Search:** references (`John 3:16`, `jn 3`, `Genesis`) jump to the
  passage; words (`love God`) list matching verses, offline. On wide screens the books sit beside the
  chosen book's chapters, and results come with a list of the books they are in, with counts, to
  narrow them to one book.
- **Verse actions:** tap a verse to highlight it (four colors), copy or
  share it with its reference, save it, or write a note. Bottom sheet on
  phones (beside the icon rail on tablets), side panel on desktop.
- **Share as a picture:** Share (in the verse panel and on Today) shows the verse as an image in the
  app's fonts and colours: cream, midnight or wine, square for posts or 9:16 for stories. Share it
  through the phone's share sheet, save it, or share the text instead. Bibles under CC BY-SA carry
  their credit line on the picture.
- **Simple meanings of hard words:** in English Bibles, old and church words ("begat", "wist",
  "propitiation") have a faint dotted line. Tap one to see its plain meaning in a small popup beside
  it, with "More" from Easton's Bible Dictionary and buttons into the verse panel. About 760 words
  and 1,250 old verb forms ("loveth": loves) ship with the app; common ones ("thou", "unto") and verb
  forms have no line but are explained in the Words tab. The line can be turned off in reading
  settings ("Mark words with simple meanings"); the words still explain themselves when tapped.
  Words whose old meaning differs from today's ("prevent": go before) are only marked in the older
  Bibles.
- **The verse panel's tabs:** Verse (highlight, copy, note, share, save), Words and Cross references,
  on desktop and in the phone sheet. Tapping a verse opens Verse; a popup's "All words" opens Words.
- **Words:** the tapped word first (its simple meaning, then its Hebrew or Greek), the verse's other
  hard words, then all its words in the original.
- **Bible dictionary:** a one-time 3 MB download of Easton's Bible Dictionary (1897, public domain,
  3,960 articles), offered under "More" and in Profile → Study.
- **Cross references:** a one-time 4 MB download (OpenBible.info, CC BY 4.0) lists related verses
  for the selected verse, strongest first, with their text in the Bible being read; each opens in
  the reader. In the panel's Cross references tab.
- **Words in the original:** a one-time 8 MB download (Strong's dictionaries) lists the Hebrew or
  Greek word behind each word of the selected verse: the word, how it sounds, its meaning and how the
  KJV renders it. Tap a word in the text to see its own card in the Words tab. It works in every
  translation (the words are matched through the KJV's Strong's numbers, so their English is the
  KJV's). For a word's meaning in another language, press and hold it (or
  double-click it) and choose the device's Look Up.
- **Compare translations:** with two translations downloaded, show each verse
  in both, one under the other on phones and side by side on wide screens (1440 px and up, while no
  verse is selected, so the columns never get cramped).
- **Saved:** bookmarks, highlights and notes in one place, each opening its
  verse. On wide screens the three lists sit down the side with their counts, and the verses show as
  cards in two columns.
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
| **Dexie (IndexedDB)** | The on-device database: Bible text, cross references, reading position, highlights, bookmarks, notes (`src/db/`). User records are sync-ready (UUID, `updatedAt`, soft delete). Schema changes are new `db.version(n)` steps (version 2 added `crossReferences`, version 3 `originalWords` and `lexicon`, version 4 `dictionary`), so existing data is kept |
| **dexie-react-hooks** | `useLiveQuery`: screens update by themselves when the database changes |
| **USFX → JSON pipeline** | `npm run build:bibles` converts the eBible.org sources in `data/sources/` (gzipped USFX, read with `sax` and `node:zlib`) into one JSON file per translation plus a manifest, and fails the build on missing books, chapters or verses (`apps/web/scripts/`). It rebuilds only when a source or script changed |
| **Cross-reference pipeline** | The same build turns OpenBible.info's tab-separated file (`data/sources/cross-references/`) into `cross-references.json`: every reference checked against KJV's verse counts, sorted by readers' votes, each verse stored as one number (book × 1,000,000 + chapter × 1,000 + verse) to keep the file small |
| **Manifest + `textHash`** | `manifest.json` lists each download with its size, licence and credit, and a SHA-256 `textHash` of its file. At start the app refreshes credit lines and book names from it, and offers an Update when a downloaded file's hash changed |
| **Streamed download** | `fetch` + `ReadableStream` for byte-level progress; the whole translation is validated, then stored in one transaction, so an interrupted download leaves nothing behind |
| **localStorage** | Small UI choices that are not user data: theme, text size, reading settings, folded sidebar and chapter panel (`src/lib/stored-choice.ts`) |
| **Canvas 2D** | Verse pictures (`src/features/share/verse-image.ts`): drawn in the browser, offline, after `document.fonts.load`; the text shrinks to fit. Shared with the Web Share API's `files` where the device supports it, otherwise saved as a PNG |
| **CSS transitions** | The sidebar and chapter panel fold by animating `grid-template-columns` and width; turned off for people who ask for reduced motion |
| **lucide-react** | Icons |
| **Fontsource** | Literata and DM Sans, bundled so they work offline |
| **vite-plugin-pwa (Workbox)** | Service worker that precaches the app shell (not the Bible files) and the web app manifest; icons generated from one SVG with `@vite-pwa/assets-generator` |
| **Vitest + fake-indexeddb** | Unit tests, including the database in Node |
| **Playwright + axe-core** | End-to-end tests against the built app and its service worker, at phone (390 px) and desktop (1280 px) sizes: download, go offline, read, search, highlight, note, cross references, original words, word meanings and the dictionary, the verse panel's tabs, reload, folding panels; plus WCAG 2.2 AA scans of every screen in both themes |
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
| **HIRV** | Hindi Indian Revised Version (2017–2019) | CC BY-SA 4.0, © Bridge Connectivity Solutions, from eBible.org |
| **HCV** | Hindi Contemporary Version (1978–2019), modern Hindi | CC BY-SA 4.0, © Biblica, Inc., from eBible.org; named without the Biblica® trademark |
| **MIRV** | Malayalam Indian Revised Version (2017, 2019) | CC BY-SA 4.0, © Bridge Communication Systems, from eBible.org |
| **MSV** | Sathyavedapusthakam, the 1910 Malayalam Bible in today's spelling | CC BY-SA 4.0, © 2015 The Free Bible Foundation, from eBible.org. The 1910 text is public domain; this modern-spelling edition is CC BY-SA |
| **MCV** | Malayalam Contemporary Version (1997–2020), modern Malayalam | CC BY-SA 4.0, © Biblica, Inc., from eBible.org; named without the Biblica® trademark |
| **TEIRV** | Telugu Indian Revised Version (2017, 2019) | CC BY-SA 4.0, © Bridge Connectivity Solutions, from eBible.org |
| **TECV** | Telugu Contemporary Version (1976–2024), modern Telugu | CC BY-SA 4.0, © Biblica, Inc., from eBible.org; named without the Biblica® trademark |
| **KIRV** | Kannada Indian Revised Version (2017, 2019) | CC BY-SA 4.0, © Bridge Connectivity Solutions, from eBible.org |
| **KCV** | Kannada Contemporary Version (1999–2022), modern Kannada | CC BY-SA 4.0, © Biblica, Inc., from eBible.org; named without the Biblica® trademark |
| **MRIRV** | Marathi Indian Revised Version (2017, 2019) | CC BY-SA 4.0, © Bridge Connectivity Solutions, from eBible.org |
| **MRCV** | Marathi Contemporary Version (1978–2024), modern Marathi | CC BY-SA 4.0, © Biblica, Inc., from eBible.org; named without the Biblica® trademark |
| **GIRV** | Gujarati Indian Revised Version (2019) | CC BY-SA 4.0, © Bridge Connectivity Solutions, from eBible.org |
| **BIRV** | Bengali Indian Revised Version (2018, 2019) | CC BY-SA 4.0, © Bridge Connectivity Solutions, from eBible.org |
| **BCV** | Bengali Contemporary Version (2007–2019), modern Bengali | CC BY-SA 4.0, © Biblica, Inc., from eBible.org; named without the Biblica® trademark |
| **PIRV** | Punjabi Indian Revised Version (2017, 2019) | CC BY-SA 4.0, © Bridge Connectivity Solutions, from eBible.org |
| **OIRV** | Odia Indian Revised Version (2017–2021) | CC BY-SA 4.0, © Bridge Connectivity Solutions, from eBible.org |
| **RV1909** | Reina-Valera 1909, Spanish | Public domain |
| **LSG** | Louis Segond 1910, French | Public domain. Numbers psalm titles as verse 1, as French Bibles do, so its Psalms' verse numbers run one or two ahead of the KJV's |
| **LUT** | Luther Bible 1912, German | Public domain |
| **BPM** | Bíblia Portuguesa Mundial, Brazilian Portuguese | Public domain. A draft that eBible.org is still revising |
| **AIRV** | Assamese Indian Revised Version (2017, 2018) | CC BY-SA 4.0, © Bridge Connectivity Solutions, from eBible.org |
| **NPCV** | Nepali Contemporary Version (1998–2024), modern Nepali | CC BY-SA 4.0, © Biblica, Inc., from eBible.org; named without the Biblica® trademark |
| **NULB** | Nepali Unlocked Literal Bible (2019) | CC BY-SA 4.0, © Door43 World Missions Community, from eBible.org |
| **CCBS** / **CCBT** | Chinese Contemporary Bible, simplified and traditional characters (1979–2023) | CC BY-SA 4.0, © Biblica, Inc., from eBible.org; named without the Biblica® trademark. Isaiah 38:21–22, which it sets between verses 6 and 7, are shown at the end of the chapter |
| **VIE1925** | Vietnamese Bible 1925 (Cadman) | Public domain |
| **VCB** | Vietnamese Contemporary Bible (1982–2015) | CC BY-SA 4.0, © Biblica, Inc., from eBible.org; named without the Biblica® trademark |
| **TULB** | Tagalog Unlocked Literal Bible (2018) | CC BY-SA 4.0, © Door43 World Missions Community, from eBible.org |
| **NENO** | Swahili Contemporary Version, Neno (1984–2015) | CC BY-SA 4.0, © Biblica, Inc., from eBible.org; named without the Biblica® trademark |
| **RIV** | Riveduta 1927, Italian (Luzzi) | Public domain |
| **DIO** | Diodati 1885, Italian | Public domain |
| **NLD1917** | De Heilige Schrift 1917, Dutch | Public domain |
| **UKRK** | Kulish Bible (1905), Ukrainian | Public domain |
| **YOCV** | Yoruba Contemporary Bible (2009, 2017) | CC BY-SA 4.0, © Biblica, Inc., from eBible.org; named without the Biblica® trademark |
| **IGCV** | Igbo Contemporary Bible (1980–2020) | CC BY-SA 4.0, © Biblica, Inc., from eBible.org; named without the Biblica® trademark |
| **HACV** | Hausa Contemporary Bible (2009, 2020) | CC BY-SA 4.0, © Biblica, Inc., from eBible.org; named without the Biblica® trademark |
| **BES** | Biblia en Español Sencillo (2026), simple Spanish | Public domain (AudioBiblia.org) |
| **SCH1951** | Schlachter Bible 1951, German | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), © 1951 Genfer Bibelgesellschaft, from eBible.org |
| **AVD** | Arabic Van Dyck Bible (1865) | Public domain. Three lines in Nehemiah 7–8 and Jeremiah 39 that repeat the verse before (or note a verse range) before verse 1 are left out |
| **NAV** | Arabic New Version, Ketab El Hayat (1988–2012) | CC BY-SA 4.0, © Biblica, Inc., from eBible.org; named without the Biblica® trademark |
| **PCB** | Persian Contemporary Bible (1995–2022) | CC BY-SA 4.0, © Biblica, Inc., from eBible.org; named without the Biblica® trademark. It often joins verses: the reader shows one range, "3–5" |
| **UCV** | Urdu Contemporary Version (1999–2024) | CC BY-SA 4.0, © Biblica, Inc., from eBible.org; named without the Biblica® trademark |
| **KSS** | Kurdish Sorani Standard Version (2020), Central Kurdish | CC BY-SA 4.0, © Biblica, Inc., from eBible.org; named without the Biblica® trademark |

None of eBible.org's Bibles in these Indian languages is public domain; these are the freely licensed
ones. The Easy-to-Read Version is left out: it may not be redistributed. The Russian Synodal Bible
(public domain) waits for verse-number mapping: it numbers the Psalms as the Greek Bible does, so its
Psalm 23 is the KJV's Psalm 24, and comparing or opening a reference would show the wrong psalm.
Also left out: the Polish Updated Gdańsk Bible and the Contemporary Zulu Bible (CC BY-ND: no changes
allowed), the Indonesian AYT (non-commercial use only), the Chinese Union Version with New Punctuation
(eBible.org lists it as public domain, but the 1988 punctuated edition is claimed by its publishers), and
the Korean 1910 Bible (its file is missing 1 Peter 5), the Arabic Good News Bible and the Urdu Geo
Humwatan (CC BY-NC-ND), and, until verse numbers can be mapped, the Old Persian Version (its verse
numbers differ from the KJV's in 21 chapters). The Modern Hebrew Bible is left out too: eBible.org calls
it public domain and credits Franz Delitzsch, but he translated only the New Testament, and nothing says
where its Old Testament text comes from.

Many Bibles join some verses into one ("Genesis 5:3–5"): the reader shows the range as one number, and a
link to a verse inside it opens at the range.

Arabic, Persian, Urdu and Kurdish Bibles read right to left: the reader, compare, the verse panel, search
results, Saved, Today and the share picture lay their text out that way, with the rest of the app left to
right. Their text is a size larger, since the system font that shows it is small next to Literata, and
search ignores vowel marks and alef forms, so "محبت" finds "مَحَبّت" and "الله" finds "ٱللهُ".

A CC BY-SA Bible is free to share but must carry its credit and licence, so the reader shows them under
every chapter. Footnotes, cross references set inside the text and book introductions are left out; the
wording is unchanged. Book names come from the translation's `BookNames.xml` (the plain name, not headings
such as "the Gospel written by John"), and search accepts them ("யோவான் 3:16", "1 கொரி 13", "यूहन्ना 3:16").

Study data:

| | Source | Licence |
|---|---|---|
| **Cross references** | [OpenBible.info](https://www.openbible.info/labs/cross-references/), mostly the Treasury of Scripture Knowledge, ranked by readers' votes | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The credit and links are shown under every list |
| **Words in the original** | Strong's Greek (1890) and Hebrew (1894) dictionaries, digital text by [Open Scriptures](https://github.com/openscriptures/strongs); matched through the Strong's numbers in [eBible.org](https://ebible.org/)'s KJV | Dictionaries public domain; Open Scriptures' JSON [CC BY-SA](https://creativecommons.org/licenses/by-sa/3.0/). The credit and links are shown under every list |
| **Bible dictionary** | M. G. Easton, *Illustrated Bible Dictionary* (1897), from [CrossWire's SWORD module](https://www.crosswire.org/sword/modules/ModInfo.jsp?modName=Easton) (text from CCEL); the module's files are kept unchanged in `data/sources/easton/` | Public domain ("Public Domain -- Copy Freely"). The credit is shown under every article |
| **Simple meanings** | Written for this app (`data/sources/hard-words.json`) | Public domain |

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

## Accounts and sync (optional)

Without any setup the app keeps everything on the device, as before. Signing in keeps
highlights, bookmarks, notes and reading positions in the account, on every device.

There is no users table of our own: The Bible uses the accounts (Supabase's `auth.users`) of
the Supabase project made for [Roots](https://github.com/diasraphael/roots), so one account
works in every app. The apps share the `diasraphael.github.io` origin and keep the session in
the same place (`roots.auth`), so signing in to one signs in to all of them on that browser.

1. In that project, run `supabase/schema.sql` in the SQL editor. It adds four tables
   (`bible_highlights`, `bible_bookmarks`, `bible_notes`, `bible_reading_progress`) with
   row-level security, so each person reads and writes only their own rows. Safe to run again.
2. In **Authentication → URL Configuration**, add the redirect URLs
   `https://diasraphael.github.io/the-bible/**` and `http://localhost:5173/**` (sign-in links
   bring people back to You).
3. For development, put the project's URL and anon key in `apps/web/.env.local`
   (`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, the same values as Roots). For the deployed
   site, add the same two names as GitHub Actions **variables** of this repository. Both values
   are public by design; row-level security protects the data.

How sync works (`src/sync/`): every change on the device is marked as not yet sent. While
signed in, the app sends those changes and fetches what changed elsewhere: on sign-in, on start,
on coming back online or to the app, a few seconds after a change, and every few minutes. Each
mark is one row per verse (per Bible for reading positions); the latest change wins, and a
removal is kept as a row with `deleted_at` so other devices learn of it. On a device's first
sign-in, what it already had is added to the account. Signing out removes the account's data
from the device; it stays in the account.

## Deploy

GitHub Pages, at https://diasraphael.github.io/the-bible/. Every merge to
`main` runs `.github/workflows/deploy.yml`: it builds with
`BASE_PATH=/the-bible/` (the app lives under the repo's name) and copies
`index.html` to `404.html`, so reader links open directly on a first visit. Accounts work on
the deployed site once the repository has the `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`
variables (see above).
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
