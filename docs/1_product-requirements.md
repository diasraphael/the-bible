# The Bible — MVP Requirements

> **Purpose:** 
> Check this file to see what we are building, what is done, what decisions remain, and what comes next.

> **v1 scope (built):** v1 is an installable, offline-first **web app (PWA)**, live at https://diasraphael.github.io/the-bible/. It reads 54 Bibles in 31 languages offline (nine public-domain English translations; twenty-one in twelve Indian and Nepali languages under CC BY-SA 4.0; Bibles in Chinese, Vietnamese, Tagalog, Spanish, French, German, Portuguese, Italian, Dutch, Ukrainian, Swahili, Yoruba, Igbo and Hausa, public domain or under CC BY / CC BY-SA; and, laid out right to left, Arabic, Persian, Urdu and Kurdish), searches, keeps highlights, bookmarks and notes on the device, and compares translations. Accounts, sync across devices, reading plans, audio and the iOS/Android apps come **after v1**. See `5_implementation.md` → Key Decisions for v1.

---

# 1. Goal

Build a simple, modern Bible application for:

* Web
* iOS
* Android

Users should be able to:

* Read the Bible
* Search Scripture
* Save bookmarks, highlights, and notes
* Continue reading across devices
* Download supported translations for offline reading

---

# 2. MVP Features

## Bible Content

### Translation

* [ ] Choose initial Bible translation
* [ ] Confirm copyright/license
* [ ] Confirm permission for:

  * [ ] Displaying text
  * [ ] Search indexing
  * [ ] Offline downloads
  * [ ] Mobile distribution
  * [ ] Local caching

### Content Structure

* [ ] Support translations
* [ ] Support books
* [ ] Support chapters
* [ ] Support verses
* [ ] Support translation metadata

### Bible Formatting

Bible content must support more than plain text.

Consider:

* [ ] Paragraph breaks
* [ ] Section headings
* [ ] Poetry and indentation
* [ ] Italics
* [ ] Words of Christ / red-letter text, if supported by the source
* [ ] Other translation-specific formatting

### Content Import

* [ ] Select a reliable Bible data source
* [ ] Select a supported import format
* [ ] Preserve required formatting during import
* [ ] Avoid manually parsing unreliable text or scraped documents

> The exact import format and database representation will be documented in `database-design.md`.

---

## Bible Reading

Users can:

* [ ] Select translation
* [ ] Select book
* [ ] Select chapter
* [ ] Read verses
* [ ] Go to previous chapter
* [ ] Go to next chapter
* [ ] Continue reading

### Reader Preferences

* [ ] Adjust font size
* [ ] Support light mode
* [ ] Support dark mode or system theme
* [ ] Maintain readable typography

---

## Search

Users can:

* [ ] Search Bible text
* [ ] Search within a selected translation
* [ ] Search by Bible reference
* [ ] Show matching verses
* [ ] Open search results in the Bible reader
* [ ] Handle invalid references
* [ ] Show "no results" state

Examples:

* `love`
* `love God`
* `John 3:16`
* `John 3`
* `Genesis`

### Offline Search

* [ ] Search downloaded translations offline on mobile

---

## Authentication

Users can:

* [ ] Register
* [ ] Login
* [ ] Logout
* [ ] Reset password
* [ ] Delete account
* [ ] Delete associated personal data

Passwords must never be stored as plain text.

---

## Personal Library

Users need a single place to access saved content.

* [ ] View bookmarks
* [ ] View highlights
* [ ] View notes
* [ ] Open the original verse from saved content

---

## Bookmarks

Users can:

* [ ] Bookmark a verse
* [ ] Remove bookmark
* [ ] View all bookmarks
* [ ] Open verse from bookmark

### MVP Rule

* One bookmark per user per verse

---

## Highlights

Users can:

* [ ] Highlight a verse
* [ ] Choose from predefined colors
* [ ] Remove a highlight
* [ ] View highlighted verses

### Important Decision

Before database implementation, define:

* [ ] Are highlights limited to a single verse?
* [ ] Can users highlight multiple consecutive verses?
* [ ] Can highlights overlap?
* [ ] Are partial-verse selections supported?

### Initial Recommendation

For the simplest MVP:

> Highlight one complete verse at a time.

Support for verse ranges and partial selections can be added later.

---

## Notes

Users can:

* [ ] Add a note to a verse
* [ ] Edit a note
* [ ] Delete a note
* [ ] View notes
* [ ] Open the associated verse

### MVP Decision

* [ ] Decide whether a user can have one or multiple notes per verse

### Initial Recommendation

> One note per user per verse.

This simplifies synchronization and the initial database model.

---

## Continue Reading

The app remembers where the user was reading.

* [ ] Remember last opened book
* [ ] Remember last opened chapter
* [ ] Optionally remember reading position
* [ ] Sync reading position for authenticated users

The UI should display:

> **Continue Reading**

Full Bible completion statistics are not part of the MVP.

---

# 3. Offline Mobile

Offline reading is a core mobile feature.

Users can:

* [ ] Download a supported translation
* [ ] View download progress
* [ ] Read downloaded content without internet
* [ ] Search downloaded content offline
* [ ] View downloaded translations
* [ ] Delete downloaded translations
* [ ] Manage local storage

### Offline Personal Data

Users should be able to create and modify while offline:

* [ ] Bookmarks
* [ ] Highlights
* [ ] Notes
* [ ] Reading position

---

# 4. Synchronization

When internet becomes available:

* [ ] Sync local changes
* [ ] Sync bookmarks
* [ ] Sync highlights
* [ ] Sync notes
* [ ] Sync reading progress
* [ ] Prevent duplicate records

### Sync Conflict Handling

Before implementation:

* [ ] Define conflict resolution strategy

Example situation:

```text
Phone offline:
Edit note

Web:
Edit same note

Phone reconnects
        ↓
Which version wins?
```

### Initial MVP Recommendation

> Last updated version wins.

The exact implementation will be documented in the architecture and database design.

---

# 5. Cross-Device Support

Authenticated users should access personal data across:

* [ ] Web
* [ ] iOS
* [ ] Android

Personal data includes:

* Bookmarks
* Highlights
* Notes
* Reading position

---

# 6. User Experience

The application must handle:

* [ ] Loading states
* [ ] Empty states
* [ ] Error states
* [ ] Offline state
* [ ] Download status
* [ ] Sync status
* [ ] Failed request retry

Examples:

* No search results
* No bookmarks
* No notes
* No internet
* Failed download
* Sync pending

---

# 7. Accessibility

The application should support:

* [ ] Adjustable text size
* [ ] Screen readers
* [ ] Sufficient color contrast
* [ ] Accessible navigation
* [ ] Touch-friendly controls
* [ ] Do not rely only on color to communicate important information

---

# 8. Privacy & Security

Requirements:

* [ ] Store passwords securely
* [ ] Protect authentication tokens
* [ ] Define user data ownership
* [ ] Support account deletion
* [ ] Delete associated personal data when required
* [ ] Define data retention policy
* [ ] Create a privacy policy before launch

---

# 9. Platforms

| Platform | Requirement                          |
| -------- | ------------------------------------ |
| Web      | Bible reading and user features      |
| iOS      | Bible reading, offline support, sync |
| Android  | Bible reading, offline support, sync |

---

# 10. Current Phase

## 🟡 Planning

### Current Tasks

* [ ] Finalize MVP requirements
* [ ] Choose initial Bible translation
* [ ] Verify translation licensing
* [ ] Define domain model
* [ ] Define Bible content import strategy
* [ ] Define highlight model
* [ ] Define note model
* [ ] Define sync conflict strategy

### Next

* [ ] Create architecture document
* [ ] Design database
* [ ] Design API
* [ ] Create repository
* [ ] Setup development environment

---

# 11. Development Roadmap

## Phase 1 — Planning

* [ ] Finalize MVP
* [ ] Choose translation
* [ ] Verify licensing
* [ ] Define domain model
* [ ] Define offline strategy
* [ ] Define sync strategy

## Phase 2 — Foundation

* [ ] Create monorepo
* [ ] Setup React web
* [ ] Setup React Native + Expo
* [ ] Setup FastAPI
* [ ] Setup PostgreSQL
* [ ] Setup local development environment

## Phase 3 — Bible Content

* [ ] Design Bible database
* [ ] Select content import format
* [ ] Import Bible content
* [ ] Preserve required Bible formatting
* [ ] Build Bible API
* [ ] Build Bible reader

## Phase 4 — Core Features

* [ ] Bible navigation
* [ ] Search
* [ ] Bookmarks
* [ ] Highlights
* [ ] Notes
* [ ] Continue reading
* [ ] Reader preferences

## Phase 5 — Authentication & Sync

* [ ] Authentication
* [ ] User data storage
* [ ] Account deletion
* [ ] Cross-device synchronization
* [ ] Sync conflict handling

## Phase 6 — Offline

* [ ] Local mobile database
* [ ] Translation downloads
* [ ] Download management
* [ ] Offline reading
* [ ] Offline search
* [ ] Offline personal data
* [ ] Synchronization

## Phase 7 — Launch

* [ ] Testing
* [ ] Error monitoring
* [ ] Production deployment
* [ ] Privacy policy
* [ ] Security review
* [ ] Accessibility review
* [ ] Apple App Store release
* [ ] Google Play release

---

# 12. Not in MVP

* Audio Bible
* AI Bible assistant
* Reading plans
* Devotionals
* Social/community features
* Public comments
* Advanced Bible study tools
* Greek/Hebrew tools
* Complex Bible completion statistics
* Subscriptions

---

# 13. Key Technical Decisions

Current decisions:

* Frontend: React + TypeScript
* Mobile: React Native + Expo + TypeScript
* Backend: Python + FastAPI
* Database: PostgreSQL
* Repository: Monorepo
* Web and mobile use the same backend API
* Mobile supports offline reading

Still to decide:

* [ ] Initial Bible translation
* [ ] Bible data source
* [ ] Import format
* [ ] Authentication approach
* [ ] Local mobile database
* [ ] Search implementation
* [ ] Offline synchronization implementation
* [ ] Exact highlight behavior

---

# 14. MVP Definition of Done

The MVP is complete when a user can:

* [ ] Read the Bible on Web
* [ ] Read the Bible on iOS
* [ ] Read the Bible on Android
* [ ] Adjust reading preferences
* [ ] Search Bible text
* [ ] Search by reference
* [ ] Create an account
* [ ] Login securely
* [ ] Delete their account
* [ ] Bookmark verses
* [ ] Highlight verses
* [ ] Add and manage notes
* [ ] Access saved content in a Personal Library
* [ ] Continue reading
* [ ] Download supported translations
* [ ] Read downloaded content offline
* [ ] Search downloaded content offline
* [ ] Sync personal data across devices
* [ ] Handle basic offline and error states
* [ ] Meet basic accessibility requirements
* [ ] Deploy the web application
* [ ] Publish to the Apple App Store
* [ ] Publish to Google Play

## This is the approach I recommend

Keep this file as your **daily project dashboard**:

```text
docs/
├── product-requirements.md   ← Your daily compass
├── architecture.md           ← System design
├── database-design.md        ← Database details
├── api-design.md             ← API contracts
├── roadmap.md                ← Detailed engineering tasks
└── decisions/
    ├── bible-content.md
    └── offline-sync.md
```

### Your `product-requirements.md` should ideally be readable in 1–2 minutes.

When you return to the project after a few days, you can immediately see:

```text
Where am I?
     ↓
Current Phase

What am I doing?
     ↓
Current Task

What comes next?
     ↓
Next

How much is left?
     ↓
Development Roadmap
```

