import { describe, expect, it } from 'vitest'
import { applySourceFixes } from './source-fixes.ts'

describe('applySourceFixes', () => {
  const xml = '<c id="22" /><q style="q1">A Psalm of David.</q><q style="q1"><v id="1" />My God</q>'

  it('makes each fix in order', () => {
    const fixed = applySourceFixes(xml, [
      { find: '<q style="q1">A Psalm of David.</q>', replace: '<d style="d">A Psalm of David.</d>', why: 'title as poetry' },
      { find: 'My God', replace: 'My God, my God', why: 'second fix sees the first' },
    ])
    expect(fixed).toBe('<c id="22" /><d style="d">A Psalm of David.</d><q style="q1"><v id="1" />My God, my God</q>')
  })

  it('keeps $ in the replacement as written', () => {
    expect(applySourceFixes('a', [{ find: 'a', replace: '$&$1', why: 'dollar' }])).toBe('$&$1')
  })

  it('makes a pattern fix everywhere it matches, with its groups', () => {
    const titles = '<p><v id="1" />Psalm of David.</p> O LORD.</p><p><v id="1" />Psalm of Asaph.</p> O God.</p>'
    const fix = { pattern: '<p><v id="1" />([^<]*)</p> ', replace: '<d>$1</d><p><v id="1" />', count: 2, why: 'titles in verse 1' }
    expect(applySourceFixes(titles, [fix])).toBe('<d>Psalm of David.</d><p><v id="1" />O LORD.</p><d>Psalm of Asaph.</d><p><v id="1" />O God.</p>')
    expect(() => applySourceFixes(titles, [{ ...fix, count: 3 }])).toThrow(/"titles in verse 1" matches 2 times, not 3/)
  })

  it('refuses a fix that matches nothing or more than once', () => {
    expect(() => applySourceFixes(xml, [{ find: 'Selah', replace: '', why: 'missing' }])).toThrow(/"missing" matches 0 times/)
    expect(() => applySourceFixes(xml, [{ find: '<q style="q1">', replace: '', why: 'twice' }])).toThrow(/"twice" matches 2 times/)
  })
})
