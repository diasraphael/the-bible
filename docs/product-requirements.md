# The Bible — MVP

## Goal

Build a simple Bible app for **Web, iOS, and Android**.

Users should be able to read the Bible, search Scripture, save personal content, and read downloaded Bible translations offline.

---

# MVP Features

## 1. Bible Reading

* [ ] Select translation
* [ ] Select book
* [ ] Select chapter
* [ ] Read verses
* [ ] Previous/next chapter

## 2. Search

* [ ] Search Bible text
* [ ] Search by reference (example: John 3:16)
* [ ] Open verse from search results

## 3. Authentication

* [ ] Register
* [ ] Login
* [ ] Logout
* [ ] Password reset

## 4. Personal Features

* [ ] Bookmark verses
* [ ] Highlight verses
* [ ] Add notes
* [ ] Edit notes
* [ ] Delete notes
* [ ] Reading progress

## 5. Offline Mobile

* [ ] Download Bible translation
* [ ] Read downloaded Bible offline
* [ ] Store bookmarks offline
* [ ] Store highlights offline
* [ ] Store notes offline
* [ ] Sync changes when online

## 6. Cross-Device Sync

* [ ] Sync bookmarks
* [ ] Sync highlights
* [ ] Sync notes
* [ ] Sync reading progress

---

# Platforms

| Platform | Status        |
| -------- | ------------- |
| Web      | ⬜ Not Started |
| iOS      | ⬜ Not Started |
| Android  | ⬜ Not Started |

---

# Current Phase

## 🟡 Planning

### Current Task

* [ ] Finalize MVP
* [ ] Choose Bible translation for MVP
* [ ] Verify Bible translation licensing
* [ ] Design domain model
* [ ] Design database
* [ ] Design API

### Next

* [ ] Create monorepo
* [ ] Setup FastAPI
* [ ] Setup PostgreSQL
* [ ] Setup React web
* [ ] Connect React to FastAPI

---

# Development Roadmap

## Phase 1 — Foundation

* [ ] Create repository
* [ ] Setup monorepo
* [ ] Setup FastAPI
* [ ] Setup PostgreSQL
* [ ] Setup React web
* [ ] Setup React Native + Expo
* [ ] Setup local development environment

## Phase 2 — Bible Content

* [ ] Import Bible content
* [ ] Bible database schema
* [ ] Bible API
* [ ] Bible reader

## Phase 3 — Core Features

* [ ] Navigation
* [ ] Search
* [ ] Bookmarks
* [ ] Highlights
* [ ] Notes
* [ ] Reading progress

## Phase 4 — Authentication & Sync

* [ ] Authentication
* [ ] User data storage
* [ ] Cross-device synchronization

## Phase 5 — Offline

* [ ] Local mobile database
* [ ] Translation downloads
* [ ] Offline reading
* [ ] Offline synchronization

## Phase 6 — Launch

* [ ] Production deployment
* [ ] Testing
* [ ] Privacy requirements
* [ ] Apple App Store release
* [ ] Google Play release

---

# Not in MVP

* Audio Bible
* AI Bible assistant
* Reading plans
* Devotionals
* Social/community features
* Advanced Bible study tools
* Subscriptions

---

# Important Decisions

* Frontend: React + TypeScript
* Mobile: React Native + Expo + TypeScript
* Backend: Python + FastAPI
* Database: PostgreSQL
* Repository: Monorepo
* Mobile supports offline reading
* Web and mobile use the same backend API

---

# Definition of Done

The MVP is complete when a user can:

* [ ] Read the Bible on Web
* [ ] Read the Bible on iOS
* [ ] Read the Bible on Android
* [ ] Search Scripture
* [ ] Create an account
* [ ] Bookmark verses
* [ ] Highlight verses
* [ ] Add notes
* [ ] Continue reading
* [ ] Read downloaded content offline
* [ ] Sync personal data across devices
* [ ] Publish the app to the App Store
* [ ] Publish the app to Google Play

## This is the approach I recommend

Keep this file as your **daily project dashboard**:

```text
docs/
├── product-requirements.md  ← Open this frequently
├── database-design.md       ← Open when working on database
├── api-design.md            ← Open when working on API
├── architecture.md          ← Open when making architecture decisions
└── decisions/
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

