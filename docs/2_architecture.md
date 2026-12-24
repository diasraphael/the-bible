# The Bible — Architecture

> **Purpose:** Describe how the Web, Mobile, API, database, offline storage, and synchronization fit together.

> **v1 scope (built):** v1 is only the web app (PWA) in `apps/web`, with **no backend**. Bible text is static JSON served from GitHub Pages and stored in IndexedDB (Dexie); user data stays on the device. The FastAPI API, PostgreSQL, sync and the React Native app below describe the full design and come **after v1**. See `5_implementation.md` → Key Decisions for v1.

---

# 1. Architecture Overview

The Bible application uses a **monorepo** containing:

* React Web application
* React Native + Expo mobile application
* Python + FastAPI backend
* Shared TypeScript packages
* Infrastructure configuration

```text
                         ┌──────────────────┐
                         │   React Web      │
                         │   TypeScript     │
                         └────────┬─────────┘
                                  │
                                  │ HTTPS
                                  │
                         ┌────────▼─────────┐
                         │   FastAPI API    │
                         │     Python       │
                         └────────┬─────────┘
                                  │
                         ┌────────▼─────────┐
                         │   PostgreSQL     │
                         └──────────────────┘


                         ┌──────────────────┐
                         │ React Native     │
                         │ Expo + TypeScript │
                         └────────┬─────────┘
                                  │
                    ┌─────────────┴─────────────┐
                    │                           │
                 Online                      Offline
                    │                           │
                    ▼                           ▼
              FastAPI API                 Local Database
                    │                           │
                    └─────────────┬─────────────┘
                                  │
                                  ▼
                             Synchronization
```

---

# 2. Repository Architecture

```text
bible-app/
│
├── apps/
│   ├── web/                    # React web application
│   └── mobile/                 # React Native + Expo
│
├── services/
│   └── api/                    # Python FastAPI
│
├── packages/
│   ├── api-client/             # Shared API client
│   ├── shared-types/           # Shared TypeScript types
│   └── utils/                  # Shared utilities
│
├── infrastructure/
│   ├── docker/
│   └── database/
│
├── docs/
│
├── docker-compose.yml
├── package.json
└── README.md
```

The repository is a **monorepo**, but each application/service remains independently deployable.

---

# 3. Frontend Architecture

## Web

```text
apps/web/

React
  │
  ├── Pages / Routes
  ├── Components
  ├── Features
  ├── State
  ├── API Client
  └── Utilities
```

The web application communicates with FastAPI through HTTPS.

The web app should not access PostgreSQL directly.

```text
React Web
    │
    ▼
FastAPI
    │
    ▼
PostgreSQL
```

---

# 4. Mobile Architecture

```text
apps/mobile/

React Native + Expo
        │
        ├── Screens
        ├── Components
        ├── State
        ├── API Client
        ├── Local Database
        ├── Offline Manager
        └── Sync Manager
```

The mobile application has an additional local-data layer because Bible reading must work without internet access.

---

# 5. Backend Architecture

The backend is a Python FastAPI application.

```text
services/api/

app/
├── main.py
│
├── api/
│   └── v1/
│
├── core/
│
├── database/
│
├── models/
│
├── schemas/
│
└── services/
```

### Responsibilities

### `api/`

HTTP endpoints.

Example:

```text
GET /api/v1/bible/{translation}/{book}/{chapter}
```

### `services/`

Business logic.

Example:

```text
bible_service.py
bookmark_service.py
note_service.py
```

### `models/`

Database models.

### `schemas/`

API request/response models.

### `database/`

Database connection and configuration.

### `core/`

Application configuration and security-related functionality.

---

# 6. Backend Request Flow

A typical request should flow through:

```text
Client
  │
  ▼
API Route
  │
  ▼
Schema Validation
  │
  ▼
Service / Business Logic
  │
  ▼
Database
  │
  ▼
Service
  │
  ▼
Response Schema
  │
  ▼
Client
```

The API route should remain thin.

Business rules should live in the service layer rather than being scattered throughout route handlers.

---

# 7. Database Architecture

PostgreSQL is the primary server database.

Core Bible data:

```text
translations
books
chapters
verses
```

User data:

```text
users
bookmarks
highlights
notes
reading_progress
```

Conceptually:

```text
Translation
    │
    ▼
  Verse
    ▲
    │
 Chapter
    ▲
    │
  Book


User
 │
 ├── Bookmark ──► Verse
 ├── Highlight ─► Verse
 ├── Note ──────► Verse
 └── Reading Progress
```

The detailed schema belongs in:

```text
docs/database-design.md
```

---

# 8. Bible Content Architecture

Bible content is treated differently from user-generated data.

## Bible Content

Mostly:

> Read-only

Examples:

* Translation
* Book
* Chapter
* Verse

## User Content

Mutable:

* Bookmarks
* Highlights
* Notes
* Reading progress

This distinction is important for offline architecture.

```text
                  Application Data
                         │
             ┌───────────┴───────────┐
             │                       │
             ▼                       ▼
        Bible Content            User Data
        Mostly Read-only          Changes Often
             │                       │
             ▼                       ▼
       Local Storage              Local Storage
             │                       │
             │                       ▼
             │                    Sync API
             │                       │
             │                       ▼
             │                   PostgreSQL
             │
             └── No sync required
                 for unchanged content
```

---

# 9. Offline Architecture

Offline support is primarily a **mobile requirement**.

The mobile application maintains a local database.

```text
                    Mobile App
                        │
             ┌──────────┴──────────┐
             │                     │
             ▼                     ▼
        Local Database          FastAPI API
             │                     │
             │                     ▼
             │                 PostgreSQL
             │
             ▼
       Offline Reading
```

When there is no internet:

```text
Mobile
   │
   ▼
Local Database
   │
   ▼
Display Bible
```

The application should not require an API request for every verse or chapter once the relevant translation has been downloaded.

---

# 10. Bible Download Flow

```text
User selects translation
          │
          ▼
Check availability/license
          │
          ▼
Download translation
          │
          ▼
Validate downloaded data
          │
          ▼
Store locally
          │
          ▼
Mark translation as available offline
```

The user should be able to:

* See download progress
* Pause/cancel where supported
* Retry failed downloads
* Delete downloaded translations
* See available local translations

---

# 11. Online / Offline Reading Strategy

When opening a chapter:

```text
              Open Chapter
                   │
                   ▼
          Is content local?
              /       \
            Yes        No
             │          │
             ▼          ▼
        Read Local    Request API
                           │
                           ▼
                     Store locally
                           │
                           ▼
                         Read
```

This allows the same reading experience whether the user is online or offline.

---

# 12. User Data Synchronization

User data uses a **local-first approach on mobile**.

Example:

```text
User highlights verse
        │
        ▼
Save locally
        │
        ├──────────── Internet available
        │                       │
        │                       ▼
        │                  Sync with API
        │                       │
        │                       ▼
        │                  PostgreSQL
        │
        └──────────── No Internet
                         │
                         ▼
                   Keep local change
                         │
                         ▼
                  Sync when online
```

---

# 13. Synchronization Rules

The system must handle:

* Offline-created records
* Offline edits
* Deleted records
* Duplicate synchronization
* Multiple devices
* Failed synchronization
* Retry after network failure

### Initial conflict strategy

For the MVP:

> **Last-write-wins**

The latest valid update wins when the same user record is changed from multiple devices.

The exact implementation should be documented in:

```text
docs/decisions/offline-sync.md
```

---

# 14. API Architecture

All public API endpoints use versioning:

```text
/api/v1/
```

Examples:

```text
GET    /api/v1/translations
GET    /api/v1/bible/{translation}/{book}/{chapter}

GET    /api/v1/search

POST   /api/v1/auth/register
POST   /api/v1/auth/login

GET    /api/v1/me/bookmarks
POST   /api/v1/me/bookmarks
DELETE /api/v1/me/bookmarks/{id}

GET    /api/v1/me/highlights
POST   /api/v1/me/highlights
PATCH  /api/v1/me/highlights/{id}
DELETE /api/v1/me/highlights/{id}

GET    /api/v1/me/notes
POST   /api/v1/me/notes
PATCH  /api/v1/me/notes/{id}
DELETE /api/v1/me/notes/{id}
```

The detailed API contract belongs in:

```text
docs/api-design.md
```

---

# 15. Shared Packages

The Web and Mobile applications use TypeScript.

Shared packages may contain:

```text
packages/
├── api-client/
├── shared-types/
└── utils/
```

## `shared-types`

Common TypeScript types used by Web and Mobile.

Example:

```text
Verse
Book
Chapter
Translation
Bookmark
Highlight
Note
```

## `api-client`

Common API communication logic.

Both clients should use the same API contract.

```text
             FastAPI
                │
                ▼
           OpenAPI Schema
                │
          ┌─────┴─────┐
          ▼           ▼
         Web        Mobile
```

Where practical, TypeScript API types/client code should be generated or derived from the FastAPI OpenAPI specification rather than manually maintaining duplicate definitions.

---

# 16. Authentication

Authentication is handled through the API.

```text
Web / Mobile
      │
      ▼
Authentication API
      │
      ▼
User Identity
      │
      ▼
Authenticated API Requests
```

Authentication implementation details will be decided separately.

The clients should never access the database directly.

---

# 17. Search Architecture

Search has two contexts.

### Online

```text
Web / Mobile
     │
     ▼
FastAPI
     │
     ▼
Search system
```

### Offline Mobile

```text
Mobile
   │
   ▼
Local Bible Database
   │
   ▼
Local Search
```

The search implementation should provide the same user-facing behavior as much as practical in both modes.

The exact search technology will be decided after the Bible content model is finalized.

---

# 18. Error Handling

Every client should handle:

* Network failure
* API errors
* Authentication errors
* Empty results
* Invalid Bible references
* Download failures
* Synchronization failures
* Local database errors

The UI should provide appropriate:

* Loading state
* Empty state
* Error state
* Retry action
* Offline state

---

# 19. Security Boundaries

The architecture follows this rule:

```text
Web ──────┐
          │
Mobile ───┼──► FastAPI ───► PostgreSQL
          │
          └──── Never directly access DB
```

PostgreSQL should not be exposed directly to Web or Mobile clients.

User-specific data must be authorized on the backend.

A user must only be able to access their own:

* Bookmarks
* Highlights
* Notes
* Reading progress

---

# 20. Deployment Architecture

Initial production architecture:

```text
                    Internet
                       │
              ┌────────┴────────┐
              │                 │
              ▼                 ▼
          Web Hosting       Mobile Stores
              │             iOS / Android
              │
              ▼
          FastAPI API
              │
              ▼
          PostgreSQL
```

The exact cloud providers are intentionally not decided yet.

---

# 21. Development Environment

Local development should support:

```text
React Web
React Native
FastAPI
PostgreSQL
```

Docker may be used to simplify local infrastructure.

Example:

```text
docker-compose.yml

PostgreSQL
FastAPI dependencies / supporting services
```

The frontend applications can run through their normal JavaScript/Expo development tooling.

---

# 22. Architecture Principles

### 1. One backend

Web and Mobile use the same API.

### 2. One source of truth

PostgreSQL is the server-side source of truth for synchronized user data.

### 3. Offline-first mobile

The mobile app should remain useful without internet.

### 4. API boundary

Clients communicate with the backend through the API, never directly with PostgreSQL.

### 5. Shared contracts

Web and Mobile should consume the same API contract.

### 6. Separate concerns

Keep:

```text
UI
↓
API
↓
Business Logic
↓
Database
```

separate.

### 7. Don't over-engineer the MVP

Start with a modular monolith rather than multiple backend microservices.

---

# 23. Current Architecture Decisions

| Area                          | Decision                      |
| ----------------------------- | ----------------------------- |
| Repository                    | Monorepo                      |
| Web                           | React + TypeScript            |
| Mobile                        | React Native + Expo           |
| Backend                       | Python + FastAPI              |
| Database                      | PostgreSQL                    |
| API                           | REST + `/api/v1`              |
| Bible content                 | Server + mobile local storage |
| Mobile offline                | Supported                     |
| User sync                     | Supported                     |
| Sync strategy                 | Local-first mobile            |
| Initial conflict strategy     | Last-write-wins               |
| Backend architecture          | Modular monolith              |
| Direct DB access from clients | No                            |

---

# 24. Decisions Still Required

Before implementation of the affected areas:

* [ ] Choose Bible translation
* [ ] Confirm licensing
* [ ] Choose Bible content source
* [ ] Choose import format
* [ ] Define Bible formatting model
* [ ] Choose authentication approach
* [ ] Choose mobile local database
* [ ] Choose search implementation
* [ ] Define highlight data model
* [ ] Define offline sync details
* [ ] Define deployment provider
* [ ] Define backup strategy
* [ ] Define monitoring/error reporting

---

# 25. Architecture Status

**Current status:** 🟡 Draft

The architecture should evolve as we make the decisions above.

Do not introduce additional infrastructure or services unless a real product requirement requires them.
