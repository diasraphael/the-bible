# The Bible — Database Design

> **Purpose:** Define the data model, relationships, constraints, and important database decisions before implementation.

---

# 1. Database

**Primary database:** PostgreSQL

The database contains two major categories:

```text
Bible Content
    ├── translations
    ├── books
    ├── chapters
    └── verses

User Data
    ├── users
    ├── bookmarks
    ├── highlights
    ├── notes
    └── reading_progress
```

Bible content is primarily **read-only**.

User data is **created and modified by users** and must synchronize across devices.

---

# 2. Entity Relationship

```text
Translation
    │
    │ 1:N
    ▼
  Verse ◄──────── Chapter
    ▲                 ▲
    │                 │
    │               Book
    │
    ├──── Bookmark ───── User
    │
    ├──── Highlight ──── User
    │
    └──── Note ───────── User


User
 │
 └──── Reading Progress
```

---

# 3. Translations

### `translations`

Stores information about each Bible translation.

| Column       | Type          | Notes                 |
| ------------ | ------------- | --------------------- |
| id           | UUID / BIGINT | Primary key           |
| name         | VARCHAR       | Full name             |
| abbreviation | VARCHAR       | KJV, etc.             |
| language     | VARCHAR       | Language code         |
| copyright    | TEXT          | Copyright information |
| license      | TEXT          | License information   |
| is_active    | BOOLEAN       | Available to users    |
| created_at   | TIMESTAMP     | Created time          |

### Requirements

* [ ] Support multiple translations
* [ ] Store licensing metadata
* [ ] Allow translations to be enabled/disabled
* [ ] Do not distribute a translation without required permission

---

# 4. Books

### `books`

Represents Bible books.

| Column       | Type          | Notes         |
| ------------ | ------------- | ------------- |
| id           | UUID / BIGINT | Primary key   |
| name         | VARCHAR       | Genesis       |
| abbreviation | VARCHAR       | Gen           |
| testament    | VARCHAR       | OLD / NEW     |
| book_order   | INTEGER       | Display order |

Example:

```text
Genesis → OLD → 1
Exodus  → OLD → 2
Matthew → NEW → 40
```

### Constraints

```text
book_order > 0
name NOT NULL
```

---

# 5. Chapters

### `chapters`

Represents chapters belonging to a book.

| Column         | Type          | Notes          |
| -------------- | ------------- | -------------- |
| id             | UUID / BIGINT | Primary key    |
| book_id        | FK            | → books.id     |
| chapter_number | INTEGER       | Chapter number |

Relationship:

```text
Book
 │
 ├── Chapter 1
 ├── Chapter 2
 └── Chapter 3
```

### Constraint

```text
UNIQUE(book_id, chapter_number)
```

---

# 6. Verses

### `verses`

Represents a verse belonging to a chapter and translation.

| Column         | Type          | Notes             |
| -------------- | ------------- | ----------------- |
| id             | UUID / BIGINT | Primary key       |
| translation_id | FK            | → translations.id |
| chapter_id     | FK            | → chapters.id     |
| verse_number   | INTEGER       | Verse number      |
| text           | TEXT          | Verse content     |

### Constraint

```text
UNIQUE(translation_id, chapter_id, verse_number)
```

This allows:

```text
Genesis 1:1
    ├── Translation A
    ├── Translation B
    └── Translation C
```

---

# 7. Bible Formatting

A Bible verse should **not necessarily be treated as plain text only**.

Depending on the translation/source, we may need:

* Paragraph breaks
* Section headings
* Poetry
* Indentation
* Italicized text
* Red-letter text
* Footnotes
* Cross references

### Initial design

Keep the canonical verse text in:

```text
verses.text
```

Additional formatting should be represented separately if required by the selected content source.

Possible future model:

```text
verse_elements
    │
    ├── text
    ├── heading
    ├── paragraph
    ├── poetry
    └── note
```

### Decision

* [ ] Finalize formatting model after choosing the Bible source/import format

Do not over-design this before knowing the actual source format.

---

# 8. Users

### `users`

Stores application users.

| Column        | Type      | Notes                          |
| ------------- | --------- | ------------------------------ |
| id            | UUID      | Primary key                    |
| email         | VARCHAR   | Unique                         |
| password_hash | TEXT      | Never store plaintext password |
| display_name  | VARCHAR   | Optional                       |
| created_at    | TIMESTAMP | Created time                   |
| updated_at    | TIMESTAMP | Updated time                   |

### Constraints

```text
UNIQUE(email)
email NOT NULL
```

Authentication-specific fields may change depending on the authentication provider.

---

# 9. Bookmarks

### `bookmarks`

Connects a user to a verse.

| Column     | Type      | Notes        |
| ---------- | --------- | ------------ |
| id         | UUID      | Primary key  |
| user_id    | FK        | → users.id   |
| verse_id   | FK        | → verses.id  |
| created_at | TIMESTAMP | Created time |

### Constraint

```text
UNIQUE(user_id, verse_id)
```

A user can bookmark a verse only once.

---

# 10. Highlights

### `highlights`

Stores a user's highlight on a verse.

| Column     | Type      | Notes           |
| ---------- | --------- | --------------- |
| id         | UUID      | Primary key     |
| user_id    | FK        | → users.id      |
| verse_id   | FK        | → verses.id     |
| color      | VARCHAR   | Highlight color |
| created_at | TIMESTAMP | Created time    |
| updated_at | TIMESTAMP | Updated time    |

### MVP

A highlight applies to a complete verse.

```text
User
 │
 └── Highlight
       │
       ├── verse_id
       └── color
```

### Constraint

```text
UNIQUE(user_id, verse_id)
```

### Future

If partial selections or overlapping highlights are introduced, this model will need to change.

Possible future fields:

```text
start_offset
end_offset
```

This is intentionally not part of the initial MVP.

---

# 11. Notes

### `notes`

Stores private user notes attached to verses.

| Column     | Type      | Notes        |
| ---------- | --------- | ------------ |
| id         | UUID      | Primary key  |
| user_id    | FK        | → users.id   |
| verse_id   | FK        | → verses.id  |
| content    | TEXT      | User note    |
| created_at | TIMESTAMP | Created time |
| updated_at | TIMESTAMP | Updated time |

### MVP Decision

One note per user per verse.

```text
UNIQUE(user_id, verse_id)
```

This can be changed later if multiple notes per verse are required.

Notes are private by default.

---

# 12. Reading Progress

### `reading_progress`

Stores the user's current reading position.

| Column         | Type      | Notes             |
| -------------- | --------- | ----------------- |
| id             | UUID      | Primary key       |
| user_id        | FK        | → users.id        |
| translation_id | FK        | → translations.id |
| book_id        | FK        | → books.id        |
| chapter_id     | FK        | → chapters.id     |
| updated_at     | TIMESTAMP | Last update       |

### Constraint

For MVP:

```text
UNIQUE(user_id)
```

This represents the user's current **Continue Reading** location.

Future versions may support separate progress for:

* Different translations
* Multiple reading plans
* Detailed reading history

---

# 13. Bible Content vs User Data

This distinction is important.

### Bible Content

```text
translations
books
chapters
verses
```

Properties:

* Mostly read-only
* Can be downloaded
* Can be cached
* Does not require user synchronization

### User Data

```text
users
bookmarks
highlights
notes
reading_progress
```

Properties:

* User-specific
* Mutable
* Must be synchronized
* Must be protected by authorization

---

# 14. Offline Mobile Data

The mobile application will maintain a local database.

It should contain local copies of:

```text
Bible Content
    ├── translations
    ├── books
    ├── chapters
    └── verses

User Data
    ├── bookmarks
    ├── highlights
    ├── notes
    └── reading_progress
```

The local database is **not the server source of truth**.

For authenticated user data:

```text
Mobile Local DB
       │
       ▼
   Sync Queue
       │
       ▼
    FastAPI
       │
       ▼
  PostgreSQL
```

---

# 15. Synchronization Metadata

Offline synchronization requires enough information to determine what changed.

User-owned local records should eventually include fields such as:

```text
created_at
updated_at
deleted_at
sync_status
```

Example:

```text
sync_status:
    pending
    synced
    failed
```

### Important

Hard deletion can make synchronization difficult.

For synchronized records, we should consider **soft deletion**:

```text
deleted_at = timestamp
```

instead of immediately removing the record.

The exact sync implementation belongs in:

```text
docs/decisions/offline-sync.md
```

---

# 16. IDs

Use UUIDs for user-owned entities:

```text
users
bookmarks
highlights
notes
reading_progress
```

Bible content IDs may use either UUIDs or integers depending on the import format and performance requirements.

### Decision

* [ ] Finalize ID strategy before migrations

The important requirement is that local/offline records can be created safely without ID collisions.

---

# 17. Foreign Keys

Relationships should use database foreign keys.

Examples:

```text
chapters.book_id
    → books.id

verses.chapter_id
    → chapters.id

verses.translation_id
    → translations.id

bookmarks.user_id
    → users.id

bookmarks.verse_id
    → verses.id

highlights.user_id
    → users.id

highlights.verse_id
    → verses.id

notes.user_id
    → users.id

notes.verse_id
    → verses.id
```

---

# 18. Delete Rules

We need explicit delete behavior.

Examples:

```text
Delete User
    ↓
Delete / anonymize personal data
    ├── bookmarks
    ├── highlights
    ├── notes
    └── reading_progress
```

Bible content should not be deleted because a user account is deleted.

### Decision

* [ ] Define exact cascade/soft-delete strategy before migrations

---

# 19. Indexing

Indexes will be required for frequently accessed data.

Initial candidates:

```text
users.email

chapters(book_id, chapter_number)

verses(translation_id, chapter_id, verse_number)

bookmarks(user_id)

highlights(user_id)

notes(user_id)

reading_progress(user_id)
```

Search-specific indexes will depend on the final search implementation.

---

# 20. Bible Reference

A Bible reference consists of:

```text
Translation
Book
Chapter
Verse
```

Example:

```text
KJV
John
3
16
```

The database should allow the API to efficiently resolve:

```text
John 3:16
```

to the correct verse for a selected translation.

---

# 21. Data Ownership

### Public/shared data

```text
Bible translations
Books
Chapters
Verses
```

### Private user data

```text
Bookmarks
Highlights
Notes
Reading Progress
```

Backend authorization must ensure:

```text
User A
    ↓
Can access
    ↓
Only User A's private data
```

---

# 22. Data Integrity

The database should protect against:

* Duplicate bookmarks
* Duplicate highlights
* Duplicate notes
* Duplicate chapters
* Duplicate verses
* Invalid foreign keys
* Invalid chapter numbers
* Invalid verse numbers
* Orphaned records

Application validation should complement database constraints rather than replace them.

---

# 23. Migration Strategy

Database changes must be managed through migrations.

Example:

```text
Migration 001
    ↓
Create translations
    ↓
Create books
    ↓
Create chapters
    ↓
Create verses
    ↓
Create users
    ↓
Create user features
```

Never modify production database structure manually without recording the change in the migration system.

---

# 24. Current Database Model

```text
┌─────────────────┐
│  translations   │
└────────┬────────┘
         │
         │
┌────────▼────────┐
│     verses      │
└────────┬────────┘
         │
         │
┌────────▼────────┐
│    chapters     │
└────────┬────────┘
         │
         │
┌────────▼────────┐
│      books      │
└─────────────────┘


┌─────────────────┐
│      users      │
└───────┬─────────┘
        │
   ┌────┼─────┬─────────────┐
   │    │     │             │
   ▼    ▼     ▼             ▼
Bookmark Highlight Note   Reading
                          Progress
   │    │     │             │
   └────┴─────┴─────────────┘
                │
                ▼
              Verse
```

---

# 25. Decisions Still Required

Before implementing the database:

* [ ] Choose Bible translation
* [ ] Confirm licensing
* [ ] Choose Bible content source
* [ ] Choose import format
* [ ] Finalize Bible formatting model
* [ ] Decide UUID vs integer strategy for Bible content
* [ ] Finalize highlight behavior
* [ ] Finalize note behavior
* [ ] Finalize soft-delete strategy
* [ ] Finalize offline sync metadata
* [ ] Finalize search strategy
* [ ] Review indexes after query design

---

# 26. Database Definition of Done

The database design is ready for implementation when:

* [ ] All MVP entities are defined
* [ ] Relationships are defined
* [ ] Primary keys are defined
* [ ] Foreign keys are defined
* [ ] Unique constraints are defined
* [ ] Delete behavior is defined
* [ ] Indexes are defined
* [ ] Offline requirements are accounted for
* [ ] Synchronization metadata is defined
* [ ] Bible formatting requirements are understood
* [ ] Translation licensing requirements are understood
* [ ] Migration strategy is defined
