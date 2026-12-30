/** Languages written right to left, by their primary subtag (BCP 47). */
const rightToLeft = new Set(['ar', 'fa', 'ur', 'he', 'ckb', 'ps', 'sd', 'ug', 'yi', 'dv', 'syr'])

/** The direction a language is written in: `rtl` for Arabic, Persian, Urdu, Hebrew, Kurdish (Sorani) and the like. */
export function textDirection(language: string | undefined): 'rtl' | 'ltr' {
  const primary = language?.toLowerCase().split('-')[0]
  return primary && rightToLeft.has(primary) ? 'rtl' : 'ltr'
}

/**
 * `lang` and `dir` for an element that holds a translation's text. The direction is always given,
 * so an English line inside a right-to-left one (compare mode) is laid out left to right again.
 */
export function languageProps(language: string | undefined): { lang: string | undefined; dir: 'rtl' | 'ltr' } {
  return { lang: language, dir: textDirection(language) }
}
