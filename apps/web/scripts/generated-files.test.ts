import { existsSync, readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { expect, it } from 'vitest'
import type { Manifest } from '../src/features/bible/types.ts'
import { validateTranslation } from '../src/features/download/validate.ts'

const generated = resolve(dirname(fileURLToPath(import.meta.url)), '../public/bibles')

// The app runs this same check on every download, so the build output must pass it.
it.skipIf(!existsSync(resolve(generated, 'manifest.json')))('generated translation files match the manifest', () => {
  const manifest: Manifest = JSON.parse(readFileSync(resolve(generated, 'manifest.json'), 'utf8'))
  for (const translation of manifest.translations) {
    const data: unknown = JSON.parse(readFileSync(resolve(generated, translation.file), 'utf8'))
    expect(validateTranslation(data, translation)).toEqual([])
  }
})
