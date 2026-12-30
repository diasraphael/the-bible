import { describe, expect, it } from 'vitest'
import { countByBook, highlightParts, prepare, searchVerses, termsOf, wordsOf } from './text-search.ts'

const verses = prepare([
  { bookId: 'GEN', chapter: 1, verse: 1, text: 'In the beginning God created the heaven and the earth.' },
  { bookId: 'DEU', chapter: 6, verse: 5, text: 'And thou shalt love the LORD thy God with all thine heart.' },
  { bookId: 'PSA', chapter: 23, verse: 1, text: "The LORD's my shepherd; I shall not want." },
  { bookId: 'JHN', chapter: 3, verse: 16, text: 'For God so loved the world, that he gave his only begotten Son.' },
  { bookId: 'JHN', chapter: 21, verse: 15, text: 'Simon, son of Jonas, lovest thou me more than these? He put on a glove.' },
])

const refs = (query: string) => searchVerses(verses, query).map((v) => `${v.bookId} ${v.chapter}:${v.verse}`)

describe('searchVerses', () => {
  it('finds a word and the words that start with it, in Bible order', () => {
    expect(refs('love')).toEqual(['DEU 6:5', 'JHN 3:16', 'JHN 21:15'])
  })

  it('requires every word, in any order', () => {
    expect(refs('love God')).toEqual(['DEU 6:5', 'JHN 3:16'])
    expect(refs('God love')).toEqual(['DEU 6:5', 'JHN 3:16'])
  })

  it('ignores case and punctuation, and keeps apostrophes inside words', () => {
    expect(refs('lord')).toEqual(['DEU 6:5', 'PSA 23:1'])
    expect(refs("LORD's")).toEqual(['PSA 23:1'])
    expect(refs('shepherd;')).toEqual(['PSA 23:1'])
  })

  it('returns nothing for an empty query or no match', () => {
    expect(refs('   ')).toEqual([])
    expect(refs('elephant')).toEqual([])
  })
})

describe('helpers', () => {
  it('counts matches per book, in Bible order', () => {
    expect(countByBook(searchVerses(verses, 'lov'))).toEqual([
      { bookId: 'DEU', count: 1 },
      { bookId: 'JHN', count: 2 },
    ])
  })

  it('splits words and terms', () => {
    expect(wordsOf("The LORD's day, 2nd")).toEqual(['the', "lord's", 'day', '2nd'])
    expect(termsOf('Love love GOD')).toEqual(['love', 'god'])
  })

  it('marks the matching words for highlighting', () => {
    expect(highlightParts('For God so loved the world', ['love', 'god'])).toEqual([
      { text: 'For ', match: false },
      { text: 'God', match: true },
      { text: ' so ', match: false },
      { text: 'loved', match: true },
      { text: ' the world', match: false },
    ])
  })
})

describe('Tamil words', () => {
  it('keeps vowel signs inside words, so Tamil words are found whole', () => {
    expect(wordsOf('தேவன் உலகத்தில் அன்புகூர்ந்தார்')).toEqual(['தேவன்', 'உலகத்தில்', 'அன்புகூர்ந்தார்'])
    const verses = prepare([{ bookId: 'JHN', chapter: 3, verse: 16, text: 'தேவன் உலகத்தில் அன்புகூர்ந்தார்' }])
    expect(searchVerses(verses, 'அன்பு')).toHaveLength(1)
  })
})

describe('Chinese, written without spaces', () => {
  const verses = prepare([
    { bookId: 'JHN', chapter: 3, verse: 16, text: '“上帝那么爱世人，甚至将祂独一的儿子赐给他们，' },
    { bookId: 'PSA', chapter: 23, verse: 1, text: '耶和华是我的牧者，我必不致缺乏。' },
    { bookId: 'GEN', chapter: 1, verse: 1, text: '太初，上帝创造了天地。' },
  ])

  it('finds a term anywhere in the verse, not only at the start of a clause', () => {
    expect(searchVerses(verses, '上帝').map((v) => v.bookId)).toEqual(['JHN', 'GEN'])
    expect(searchVerses(verses, '牧者').map((v) => v.bookId)).toEqual(['PSA'])
    expect(searchVerses(verses, '上帝 天地').map((v) => v.bookId)).toEqual(['GEN'])
  })

  it('highlights each place the term is found', () => {
    expect(highlightParts('太初，上帝创造了天地。', ['上帝', '天地'])).toEqual([
      { text: '太初，', match: false },
      { text: '上帝', match: true },
      { text: '创造了', match: false },
      { text: '天地', match: true },
      { text: '。', match: false },
    ])
  })
})

describe('Arabic, Persian and Urdu, written with vowel marks', () => {
  const verses = prepare([
    { bookId: 'JHN', chapter: 3, verse: 16, text: 'کیونکہ خُدا نے دُنیا سے اِس قدر مَحَبّت کی' },
    { bookId: 'GEN', chapter: 1, verse: 1, text: 'فِي ٱلْبَدْءِ خَلَقَ ٱللهُ ٱلسَّمَاوَاتِ وَٱلْأَرْضَ.' },
  ])

  it('finds words typed without the marks, and any form of alef', () => {
    expect(searchVerses(verses, 'محبت').map((v) => v.bookId)).toEqual(['JHN'])
    expect(searchVerses(verses, 'الله').map((v) => v.bookId)).toEqual(['GEN'])
    expect(searchVerses(verses, 'والأرض').map((v) => v.bookId)).toEqual(['GEN'])
  })

  it('highlights the word as it is written, marks and all', () => {
    expect(highlightParts('اِس قدر مَحَبّت کی', ['محبت'])).toEqual([
      { text: 'اِس قدر ', match: false },
      { text: 'مَحَبّت', match: true },
      { text: ' کی', match: false },
    ])
  })
})
