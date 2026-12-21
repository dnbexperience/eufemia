import { describe, it, expect } from 'vitest'
import { readdirSync, readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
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

// Size and hash, so a failure shows how the two files differ
function describeFile(file: string) {
  const content = readFileSync(file)
  const hash = createHash('sha256').update(content).digest('hex')
  return `${content.length} bytes, sha256 ${hash}`
}

describe('Portal DNB browser icons', () => {
  // The Portal serves its own copy of the DNB favicon set at /dnb/.
  // It must stay equal to the set in @dnb/eufemia, or it drifts when the
  // logo changes (as it did when #11770 updated the package set).
  // Dotfiles (like .DS_Store from macOS Finder) are not icons.
  const files = readdirSync(portalIcons).filter(
    (file) => !file.startsWith('.') && !portalOnly.includes(file)
  )

  it('has the icons the Portal links or serves at public URLs', () => {
    expect(files).toEqual(
      expect.arrayContaining([
        // Linked in the page head (vite/client/index.html)
        'apple-touch-icon.png',

        // Used by the Avatar, Badge and Image demos
        'android-chrome-192x192.png',
        'safari-pinned-tab.svg',

        // Not linked by the Portal, but public URLs that others may use
        'favicon.ico',
        'favicon-32x32.png',
      ])
    )
  })

  it.each(files)('%s is equal to the @dnb/eufemia file', (file) => {
    expect(describeFile(path.resolve(portalIcons, file))).toBe(
      describeFile(path.resolve(packageIcons, file))
    )
  })
})
