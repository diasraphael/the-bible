import { describe, expect, it } from 'vitest'
import { books } from './books.ts'
import { chapterTitle, nextChapter, parseChapterRef, passageTitle, previousChapter, readerPath, verseRuns, versesTitle, verseTitle, type ChapterRef } from './navigation.ts'

describe('chapter navigation', () => {
  it('moves within a book and across book boundaries', () => {
    expect(nextChapter({ bookId: 'GEN', chapter: 1 })).toEqual({ bookId: 'GEN', chapter: 2 })
    expect(nextChapter({ bookId: 'GEN', chapter: 50 })).toEqual({ bookId: 'EXO', chapter: 1 })
    expect(nextChapter({ bookId: 'MAL', chapter: 4 })).toEqual({ bookId: 'MAT', chapter: 1 })
    expect(previousChapter({ bookId: 'EXO', chapter: 1 })).toEqual({ bookId: 'GEN', chapter: 50 })
    expect(previousChapter({ bookId: 'MAT', chapter: 1 })).toEqual({ bookId: 'MAL', chapter: 4 })
  })

  it('stops at Genesis 1 and Revelation 22', () => {
    expect(previousChapter({ bookId: 'GEN', chapter: 1 })).toBeNull()
    expect(nextChapter({ bookId: 'REV', chapter: 22 })).toBeNull()
  })

  it('visits all 1,189 chapters once, from Genesis 1 to Revelation 22', () => {
    const visited: ChapterRef[] = []
    for (let ref: ChapterRef | null = { bookId: 'GEN', chapter: 1 }; ref; ref = nextChapter(ref)) visited.push(ref)
    expect(visited).toHaveLength(1189)
    expect(visited).toHaveLength(books.reduce((sum, book) => sum + book.chapters, 0))
    expect(visited.at(-1)).toEqual({ bookId: 'REV', chapter: 22 })

    const backwards: ChapterRef[] = []
    for (let ref: ChapterRef | null = visited.at(-1)!; ref; ref = previousChapter(ref)) backwards.push(ref)
    expect(backwards.reverse()).toEqual(visited)
  })
})

describe('reader URLs', () => {
  it('round-trips a chapter through its path', () => {
    expect(readerPath('kjv', { bookId: '1JN', chapter: 4 })).toBe('/read/kjv/1jn/4')
    expect(parseChapterRef('1jn', '4')).toEqual({ bookId: '1JN', chapter: 4 })
  })

  it('rejects unknown books and chapters out of range', () => {
    expect(parseChapterRef('xyz', '1')).toBeNull()
    expect(parseChapterRef('gen', '51')).toBeNull()
    expect(parseChapterRef('gen', '0')).toBeNull()
    expect(parseChapterRef('gen', '1.5')).toBeNull()
    expect(parseChapterRef('gen', undefined)).toBeNull()
  })
})

describe('verseTitle', () => {
  it('names a verse, or the range of a combined verse, in the translation\'s language', () => {
    expect(verseTitle({ bookId: 'JHN', chapter: 3, verse: 16 })).toBe('John 3:16')
    expect(verseTitle({ bookId: 'PSA', chapter: 1, verse: 1, through: 2 })).toBe('Psalm 1:1–2')
    expect(verseTitle({ bookId: 'PSA', chapter: 1, verse: 2, through: 2 })).toBe('Psalm 1:2')
    expect(verseTitle({ bookId: 'JHN', chapter: 3, verse: 16 }, { JHN: 'யோவான்' })).toBe('யோவான் 3:16')
  })
})

describe('passageTitle', () => {
  it('names a verse, a passage, one running into the next chapter, and one into the next book', () => {
    expect(passageTitle({ bookId: 'JHN', chapter: 3, verse: 16 })).toBe('John 3:16')
    expect(passageTitle({ bookId: 'PRO', chapter: 8, verse: 22 }, { bookId: 'PRO', chapter: 8, verse: 30 })).toBe('Proverbs 8:22–30')
    expect(passageTitle({ bookId: 'GEN', chapter: 1, verse: 31 }, { bookId: 'GEN', chapter: 2, verse: 3 })).toBe('Genesis 1:31–2:3')
    expect(passageTitle({ bookId: 'LEV', chapter: 27, verse: 34 }, { bookId: 'NUM', chapter: 1, verse: 1 })).toBe('Leviticus 27:34–Numbers 1:1')
  })
})

describe('chapterTitle', () => {
  it('names a single psalm "Psalm"', () => {
    expect(chapterTitle({ bookId: 'PSA', chapter: 23 })).toBe('Psalm 23')
    expect(chapterTitle({ bookId: 'SNG', chapter: 2 })).toBe('Song of Solomon 2')
  })
})

describe('versesTitle', () => {
  it('joins runs of neighbouring verses', () => {
    expect(versesTitle({ bookId: 'GEN', chapter: 5 }, [5, 1, 2, 3, 7, 8])).toBe('Genesis 5:1–3, 5, 7–8')
    expect(versesTitle({ bookId: 'GEN', chapter: 5 }, [1, 2, 3, 4, 5])).toBe('Genesis 5:1–5')
    expect(versesTitle({ bookId: 'PSA', chapter: 23 }, [4])).toBe('Psalm 23:4')
  })

  it('finds runs', () => {
    expect(verseRuns([3, 1, 2, 5, 5])).toEqual([[1, 3], [5, 5]])
    expect(verseRuns([])).toEqual([])
  })
})
