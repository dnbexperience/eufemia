// @vitest-environment node

import { readFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import * as sass from 'sass'
import {
  compileFontTestStyles,
  fontTestStyleEntries,
} from './fontTestStyles'

const repoRoot = path.resolve(__dirname, '../../../../..')
const sourceRoot = path.resolve(__dirname, '../..')

function readPushPathFilters() {
  const lines = readFileSync(
    path.join(repoRoot, '.github/workflows/font-compatibility.yml'),
    'utf8'
  ).split('\n')
  const patterns: string[] = []

  for (const line of lines.slice(lines.indexOf('    paths:') + 1)) {
    if (line.trimStart().startsWith('#')) {
      continue
    }

    const match = line.match(/^ {6}- '(.+)'$/)
    if (!match) {
      break
    }

    patterns.push(match[1])
  }

  return patterns
}

// GitHub path filters: `**` matches across directories, `*` within one
function toRegExp(pattern: string) {
  const source = pattern
    .split('**')
    .map((part) =>
      part
        .split('*')
        .map((text) => text.replace(/[.+?^${}()|[\]\\]/g, '\\$&'))
        .join('[^/]*')
    )
    .join('.*')
    .replace(/\/\.\*\//g, '/(?:.*/)?')

  return new RegExp(`^${source}$`)
}

describe('Windows font compatibility workflow', () => {
  it('runs when a style that the font tests load changes', () => {
    const filters = readPushPathFilters().map(toRegExp)
    const files = new Set([
      'packages/dnb-eufemia/playwright.config.e2e.ts',
      'packages/dnb-eufemia/src/plugins/postcss-isolated-style-scope.js',
      'packages/dnb-eufemia/src/plugins/postcss-isolated-style-scope/isolated-style-scope-plugin.js',
      'packages/dnb-eufemia/src/style/__tests__/Fonts.e2e.spec.ts',
      'packages/dnb-eufemia/src/style/__tests__/FontMetrics.e2e.spec.ts',
      'packages/dnb-eufemia/src/style/__tests__/fontTestStyles.ts',
    ])

    for (const entry of fontTestStyleEntries) {
      const { loadedUrls } = sass.compile(path.join(sourceRoot, entry))

      for (const url of loadedUrls) {
        files.add(path.relative(repoRoot, fileURLToPath(url)))
      }
    }

    const uncovered = [...files].filter((file) => {
      return !filters.some((filter) => filter.test(file))
    })

    expect(uncovered).toEqual([])
  })

  it('asks to register a style before a font test compiles it', () => {
    expect(() => {
      compileFontTestStyles('components/anchor/style/dnb-anchor.scss')
    }).toThrow('fontTestStyleEntries')
  })
})
