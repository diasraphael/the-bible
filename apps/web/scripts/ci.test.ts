import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

const repo = resolve(import.meta.dirname, '../../..')

describe('CI', () => {
  it('runs the end-to-end tests in the Playwright image that matches @playwright/test', () => {
    const lock = JSON.parse(readFileSync(resolve(repo, 'apps/web/package-lock.json'), 'utf8'))
    const version: string = lock.packages['node_modules/@playwright/test'].version
    const workflow = readFileSync(resolve(repo, '.github/workflows/ci.yml'), 'utf8')
    expect(workflow).toContain(`image: mcr.microsoft.com/playwright:v${version}-noble`)
  })
})
