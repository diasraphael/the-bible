/**
 * Corrections to a source's markup, made before it is parsed: a psalm title tagged as a line of
 * poetry, or an empty verse marker left between chapters. The source files stay as published.
 * Each fix must match exactly as often as it says (once, unless `count` is given), so a new
 * source file cannot be changed somewhere unexpected.
 */
export type SourceFix = {
  /** What is wrong in the source, for the next person to read the list. */
  why: string
  /** `$1` and the like in `replace` stand for `pattern`'s groups; with `find` they are kept as written. */
  replace: string
} & (
  | { /** Exact text in the source. */ find: string }
  | {
      /** A regular expression, for the same mistake made many times ("s" flag: `.` matches newlines). */
      pattern: string
      /** How many times it must match. */
      count: number
    }
)

/** The source with every fix made, or an error naming the first fix that does not match as expected. */
export function applySourceFixes(xml: string, fixes: SourceFix[]): string {
  let result = xml
  for (const fix of fixes) {
    const expected = 'find' in fix ? 1 : fix.count
    const matches = 'find' in fix ? result.split(fix.find).length - 1 : [...result.matchAll(new RegExp(fix.pattern, 'gs'))].length
    if (matches !== expected) throw new Error(`source fix "${fix.why}" matches ${matches} times, not ${expected === 1 ? 'once' : expected}`)
    result = 'find' in fix ? result.replace(fix.find, () => fix.replace) : result.replace(new RegExp(fix.pattern, 'gs'), fix.replace)
  }
  return result
}
