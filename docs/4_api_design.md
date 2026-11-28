# The Bible — API Design

> **Purpose:** Define how Web and Mobile communicate with the FastAPI backend.

---

# 1. API Overview

Backend:

```text
Python + FastAPI
```

Base URL:

```text
/api/v1
```

Clients:

```text
React Web
React Native Mobile
        │
        ▼
     REST API
        │
        ▼
     FastAPI
        │
        ▼
   PostgreSQL
```

The clients never access PostgreSQL directly.

---

# 2. API Principles

* [ ] RESTful API
* [ ] Version API with `/api/v1`
* [ ] JSON request/response format
* [ ] Consistent error responses
* [ ] Authentication for user-owned resources
* [ ] Validate all incoming data
* [ ] Enforce authorization on the backend
* [ ] Use pagination where collections can grow
* [ ] Design APIs with mobile/offline synchronization in mind

---

# 3. API Categories

```text
/api/v1
│
├── translations
├── books
├── chapters
├── verses
├── search
│
├── auth
│
└── me
    ├── bookmarks
    ├── highlights
    ├── notes
    ├── reading-progress
    └── sync
```

---

# 4. Bible Content APIs

Bible content is mostly read-only.

## Translations

### `GET /api/v1/translations`

Returns available Bible translations.

Example response:

```json
{
  "items": [
    {
      "id": "translation-id",
      "name": "Example Translation",
      "abbreviation": "EXT",
      "language": "en"
    }
  ]
}
```

---

## Translation Books

### `GET /api/v1/translations/{translation_id}/books`

Returns books available in a translation.

Example:

```json
{
  "items": [
    {
      "id": "book-id",
      "name": "Genesis",
      "abbreviation": "Gen",
      "testament": "OLD",
      "book_order": 1
    }
  ]
}
```

---

## Book

### `GET /api/v1/books/{book_id}`

Returns book metadata.

---

## Book Chapters

### `GET /api/v1/books/{book_id}/chapters`

Returns chapters belonging to a book.

Example:

```json
{
  "items": [
    {
      "id": "chapter-id",
      "chapter_number": 1
    },
    {
      "id": "chapter-id-2",
      "chapter_number": 2
    }
  ]
}
```

---

## Chapter

### `GET /api/v1/chapters/{chapter_id}`

Returns chapter metadata.

---

## Chapter Verses

### `GET /api/v1/chapters/{chapter_id}/verses`

Returns verses for a chapter.

Example:

```json
{
  "items": [
    {
      "id": "verse-id",
      "verse_number": 1,
      "text": "..."
    }
  ]
}
```

---

# 5. Recommended Reader Endpoint

The individual endpoints above are useful for navigation, but the mobile/web reader should not need to make many requests just to open one chapter.

Therefore add:

### `GET /api/v1/translations/{translation_id}/books/{book_id}/chapters/{chapter_number}`

Returns the complete chapter required by the reader.

Example:

```json
{
  "translation": {
    "id": "translation-id",
    "name": "Example Translation",
    "abbreviation": "EXT"
  },
  "book": {
    "id": "book-id",
    "name": "John"
  },
  "chapter": {
    "id": "chapter-id",
    "number": 3
  },
  "verses": [
    {
      "id": "verse-1",
      "number": 1,
      "text": "..."
    }
  ]
}
```

### Why?

Without this endpoint:

```text
Open John 3
    ↓
GET chapter
    ↓
GET verses
    ↓
GET translation
    ↓
GET book
```

With it:

```text
Open John 3
    ↓
GET chapter
    ↓
Render
```

Fewer requests are particularly useful for mobile.

---

# 6. Bible Reference API

The application should be able to resolve references such as:

```text
John 3:16
John 3
Genesis 1:1
```

Possible endpoint:

### `GET /api/v1/references/{reference}`

Example:

```text
GET /api/v1/references/John%203%3A16
```

Response:

```json
{
  "translation_id": "translation-id",
  "book_id": "book-id",
  "chapter_id": "chapter-id",
  "verse_id": "verse-id"
}
```

### Decision

* [ ] Finalize supported reference formats
* [ ] Define invalid-reference behavior

---

# 7. Search API

### `GET /api/v1/search`

Query parameters:

```text
q
translation_id
page
limit
```

Example:

```text
GET /api/v1/search?q=love&translation_id=translation-id
```

Response:

```json
{
  "items": [
    {
      "verse_id": "verse-id",
      "book": "John",
      "chapter": 3,
      "verse": 16,
      "text": "..."
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 20,
    "total": 42
  }
}
```

### Search requirements

* [ ] Search text
* [ ] Search selected translation
* [ ] Support Bible references
* [ ] Return relevant verse information
* [ ] Open result in reader
* [ ] Handle no results
* [ ] Handle invalid search input

---

# 8. Authentication APIs

## Register

### `POST /api/v1/auth/register`

Request:

```json
{
  "email": "user@example.com",
  "password": "..."
}
```

Response:

```json
{
  "user": {
    "id": "user-id",
    "email": "user@example.com"
  }
}
```

---

## Login

### `POST /api/v1/auth/login`

Request:

```json
{
  "email": "user@example.com",
  "password": "..."
}
```

Response:

```json
{
  "access_token": "...",
  "token_type": "bearer"
}
```

The exact authentication mechanism is still a decision.

---

## Logout

### `POST /api/v1/auth/logout`

Invalidates the appropriate session/token depending on the authentication strategy.

---

## Password Reset

### `POST /api/v1/auth/password-reset`

Initiates password-reset flow.

---

## Current User

### `GET /api/v1/me`

Returns the authenticated user.

---

## Delete Account

### `DELETE /api/v1/me`

Deletes or anonymizes the user's account and associated personal data according to the application's data-retention policy.

---

# 9. Bookmarks API

All bookmark endpoints require authentication.

## List

### `GET /api/v1/me/bookmarks`

Returns the user's bookmarks.

Support pagination:

```text
?page=1&limit=20
```

---

## Create

### `POST /api/v1/me/bookmarks`

Request:

```json
{
  "verse_id": "verse-id"
}
```

Response:

```json
{
  "id": "bookmark-id",
  "verse_id": "verse-id",
  "created_at": "..."
}
```

---

## Delete

### `DELETE /api/v1/me/bookmarks/{bookmark_id}`

Removes a bookmark.

---

# 10. Highlights API

## List

### `GET /api/v1/me/highlights`

---

## Create

### `POST /api/v1/me/highlights`

Request:

```json
{
  "verse_id": "verse-id",
  "color": "yellow"
}
```

---

## Update

### `PATCH /api/v1/me/highlights/{highlight_id}`

Request:

```json
{
  "color": "blue"
}
```

---

## Delete

### `DELETE /api/v1/me/highlights/{highlight_id}`

---

# 11. Notes API

## List

### `GET /api/v1/me/notes`

---

## Create

### `POST /api/v1/me/notes`

Request:

```json
{
  "verse_id": "verse-id",
  "content": "My note..."
}
```

---

## Update

### `PATCH /api/v1/me/notes/{note_id}`

Request:

```json
{
  "content": "Updated note..."
}
```

---

## Delete

### `DELETE /api/v1/me/notes/{note_id}`

---

# 12. Reading Progress API

## Get

### `GET /api/v1/me/reading-progress`

Returns the user's current reading position.

Example:

```json
{
  "translation_id": "translation-id",
  "book_id": "book-id",
  "chapter_id": "chapter-id",
  "updated_at": "..."
}
```

---

## Update

### `PUT /api/v1/me/reading-progress`

Request:

```json
{
  "translation_id": "translation-id",
  "book_id": "book-id",
  "chapter_id": "chapter-id"
}
```

---

# 13. Offline Download APIs

Bible content itself is mostly read-only, so mobile can download a complete supported translation.

## Download Metadata

### `GET /api/v1/translations/{translation_id}/download`

Returns information required by the mobile app to download the translation.

Example:

```json
{
  "translation_id": "translation-id",
  "version": "1.0",
  "size_bytes": 123456789,
  "checksum": "...",
  "download_url": "...",
  "expires_at": "..."
}
```

The exact download mechanism will be decided later.

---

# 14. Mobile Synchronization API

Synchronization is different from normal CRUD APIs.

The mobile application may have changes waiting locally:

```text
Bookmark created
Note edited
Highlight changed
Reading position updated
```

When the device reconnects:

```text
Local Database
      │
      ▼
 Sync Queue
      │
      ▼
   Sync API
      │
      ▼
 PostgreSQL
```

---

# 15. Sync Push

### `POST /api/v1/sync`

The client sends local changes.

Example:

```json
{
  "device_id": "device-id",
  "changes": [
    {
      "entity": "note",
      "operation": "upsert",
      "id": "note-id",
      "updated_at": "...",
      "data": {
        "verse_id": "verse-id",
        "content": "Updated note"
      }
    }
  ]
}
```

Possible operations:

```text
upsert
delete
```

---

# 16. Sync Response

The server returns the result of processing changes.

Example:

```json
{
  "accepted": [
    "note-id"
  ],
  "rejected": [],
  "changes": []
}
```

If the server detects a conflict, the response should provide enough information for the client to resolve it.

---

# 17. Sync Pull

The client also needs changes made by other devices.

Possible endpoint:

### `GET /api/v1/sync?since={cursor}`

Example:

```json
{
  "changes": [
    {
      "entity": "bookmark",
      "operation": "upsert",
      "id": "bookmark-id",
      "updated_at": "...",
      "data": {}
    }
  ],
  "next_cursor": "..."
}
```

The cursor allows the client to ask:

> "Give me changes since my last synchronization."

---

# 18. Sync Strategy

Initial MVP:

```text
Mobile
  │
  ├── Local change
  │
  ▼
Local DB
  │
  ▼
Sync Queue
  │
  ▼
POST /sync
  │
  ▼
Server
  │
  ▼
PostgreSQL
```

Then:

```text
GET /sync?since=cursor
        │
        ▼
Download server changes
        │
        ▼
Update local DB
```

### Conflict strategy

Initial MVP:

> Last-write-wins.

The server should use a reliable server-side timestamp/version strategy rather than trusting an arbitrary client timestamp alone.

---

# 19. Idempotency

Offline clients may retry requests.

Example:

```text
Mobile
  │
  ▼
POST bookmark
  │
Network fails
  │
 ▼
Retry
```

The API must not accidentally create duplicate records.

Database constraints such as:

```text
UNIQUE(user_id, verse_id)
```

provide an important layer of protection.

For synchronization operations, we should also consider an idempotency mechanism.

### Decision

* [ ] Define idempotency strategy for sync operations

---

# 20. Pagination

Collections should use pagination where they can grow.

Examples:

```text
GET /me/bookmarks?page=1&limit=20

GET /me/notes?page=1&limit=20

GET /search?q=love&page=1&limit=20
```

For synchronization, use a cursor rather than ordinary page numbers.

---

# 21. API Error Format

All errors should have a consistent structure.

Example:

```json
{
  "error": {
    "code": "RESOURCE_NOT_FOUND",
    "message": "Verse not found"
  }
}
```

Possible codes:

```text
VALIDATION_ERROR
UNAUTHORIZED
FORBIDDEN
RESOURCE_NOT_FOUND
CONFLICT
RATE_LIMITED
INTERNAL_ERROR
```

Clients should use `code` for programmatic handling.

The message is intended for debugging/UI mapping and should not contain sensitive information.

---

# 22. HTTP Status Codes

Use standard HTTP status codes.

```text
200 OK
201 Created
204 No Content

400 Bad Request
401 Unauthorized
403 Forbidden
404 Not Found
409 Conflict
422 Validation Error
429 Too Many Requests

500 Internal Server Error
```

---

# 23. Authentication & Authorization

Public endpoints:

```text
GET translations
GET books
GET chapters
GET verses
GET search
```

Authenticated endpoints:

```text
/me/*
/sync
```

The backend must verify that a user owns the requested resource.

For example:

```text
GET /me/notes/123
```

must never return another user's note.

---

# 24. API Versioning

All public endpoints begin with:

```text
/api/v1
```

Future breaking changes can use:

```text
/api/v2
```

Do not introduce breaking changes into `v1` without a migration strategy.

---

# 25. Caching

Bible content is mostly immutable.

This makes it a good candidate for caching.

Potentially cache:

```text
translations
books
chapters
Bible content
```

User-specific data should not be treated as publicly cacheable.

Caching strategy will be decided during deployment/performance work.

---

# 26. Rate Limiting

Public APIs should eventually have rate limits.

Especially:

```text
Authentication
Search
Sync
```

### Decision

* [ ] Define rate limits before production launch

---

# 27. API Security Rules

The API must:

* [ ] Validate input
* [ ] Authenticate protected endpoints
* [ ] Authorize user-owned resources
* [ ] Never expose passwords
* [ ] Never expose password hashes
* [ ] Avoid leaking sensitive user information
* [ ] Protect against excessive requests
* [ ] Use HTTPS in production

---

# 28. API Documentation

FastAPI automatically provides OpenAPI documentation.

Development:

```text
/docs
```

The generated OpenAPI schema becomes the contract between:

```text
FastAPI
   │
   ▼
OpenAPI
   │
   ├── Web
   └── Mobile
```

Where practical, shared TypeScript API types/client code should be generated from this contract.

---

# 29. API → Database Relationship

The API should not expose the database structure directly.

For example:

```text
Database:

verses
    translation_id
    chapter_id
    verse_number
    text
```

does not mean the API response must expose exactly those fields.

Instead:

```text
Database
   ↓
Service
   ↓
Response Schema
   ↓
API
```

This gives us freedom to change the database without unnecessarily breaking clients.

---

# 30. API Development Order

Build the API in this order:

## Phase 1 — Bible Content

* [ ] Translations
* [ ] Books
* [ ] Chapters
* [ ] Verses
* [ ] Chapter reader endpoint

## Phase 2 — Search

* [ ] Text search
* [ ] Reference search

## Phase 3 — Authentication

* [ ] Register
* [ ] Login
* [ ] Current user
* [ ] Logout
* [ ] Password reset
* [ ] Account deletion

## Phase 4 — Personal Data

* [ ] Bookmarks
* [ ] Highlights
* [ ] Notes
* [ ] Reading progress

## Phase 5 — Offline

* [ ] Translation download metadata
* [ ] Sync push
* [ ] Sync pull
* [ ] Conflict handling
* [ ] Idempotency

---

# 31. Current API Decisions

| Area                   | Decision                   |
| ---------------------- | -------------------------- |
| Protocol               | HTTPS                      |
| Style                  | REST                       |
| Format                 | JSON                       |
| Version                | `/api/v1`                  |
| Backend                | FastAPI                    |
| Documentation          | OpenAPI                    |
| Authentication         | TBD                        |
| Bible content          | Mostly read-only           |
| User data              | Authenticated              |
| Search                 | Online + mobile offline    |
| Sync                   | Cursor-based               |
| Conflict strategy      | Last-write-wins            |
| Pagination             | Page-based for collections |
| Sync pagination        | Cursor-based               |
| API → DB direct access | No                         |

---

# 32. Decisions Still Required

Before implementation:

* [ ] Choose authentication mechanism
* [ ] Finalize Bible content endpoint shape
* [ ] Finalize Bible formatting response
* [ ] Define reference parser behavior
* [ ] Choose search technology
* [ ] Define download mechanism
* [ ] Define sync payload format
* [ ] Define sync conflict response
* [ ] Define idempotency strategy
* [ ] Define rate limits
* [ ] Define API caching strategy
* [ ] Define exact error codes

---

# 33. API Definition of Done

The API design is ready for implementation when:

* [ ] All MVP resources have endpoints
* [ ] Request schemas are defined
* [ ] Response schemas are defined
* [ ] Authentication boundaries are defined
* [ ] Authorization rules are defined
* [ ] Error format is defined
* [ ] Pagination is defined
* [ ] Bible reader flow is defined
* [ ] Search flow is defined
* [ ] Offline download flow is defined
* [ ] Sync flow is defined
* [ ] Conflict handling is defined
* [ ] Idempotency is defined
* [ ] OpenAPI will be the API contract
