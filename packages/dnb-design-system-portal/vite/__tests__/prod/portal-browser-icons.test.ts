import { describe, it, expect } from 'vitest'
import { readdirSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import path from 'node:path'

const directory = path.dirname(fileURLToPath(import.meta.url))
const portalIcons = path.resolve(directory, '../../../static/dnb')
const packageIcons = path.resolve(
  directory,
  '../../../../dnb-eufemia/assets/browser/dnb'
)

// Files in static/dnb that belong to the Portal only
const portalOnly = ['README.md', 'og-image.png']

describe('Portal DNB browser icons', () => {
  // The Portal serves its own copy of the DNB favicon set at /dnb/.
  // It must stay equal to the set in @dnb/eufemia, or it drifts when the
  // logo changes (as it did when #11770 updated the package set).
  // Dotfiles (like .DS_Store from macOS Finder) are not icons.
  const files = readdirSync(portalIcons).filter(
    (file) => !file.startsWith('.') && !portalOnly.includes(file)
  )

  it('has a copy of each icon the Portal uses', () => {
    expect(files).toEqual(
      expect.arrayContaining([
        'apple-touch-icon.png',
        'favicon.ico',
        'favicon-32x32.png',
      ])
    )
  })

  it.each(files)('%s is equal to the @dnb/eufemia file', (file) => {
    const portalFile = readFileSync(path.resolve(portalIcons, file))
    const packageFile = readFileSync(path.resolve(packageIcons, file))
    expect(portalFile.equals(packageFile)).toBe(true)
  })
})
