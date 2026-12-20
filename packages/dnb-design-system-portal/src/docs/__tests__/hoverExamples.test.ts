import { describe, it, expect } from 'vitest'
import { readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const currentDir = path.dirname(fileURLToPath(import.meta.url))
const docsDir = path.resolve(currentDir, '..')

function findDocFiles(dir: string): string[] {
  const files: string[] = []

  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, entry.name)

    if (entry.isDirectory()) {
      files.push(...findDocFiles(fullPath))
    } else if (entry.isFile() && /\.mdx?$/.test(entry.name)) {
      files.push(fullPath)
    }
  }

  return files
}

const touchGuard =
  /:hover:not\(\s*:where\(\s*html\[data-whatintent=(['"])touch\1\]/g

function findUnguardedHoverRules(content: string): string[] {
  const codeBlocks = content.matchAll(/```s?css\b[^\n]*\n([\s\S]*?)```/g)
  const selectors: string[] = []

  for (const [, code] of codeBlocks) {
    const css = code
      .replace(/\/\*[\s\S]*?\*\//g, '')
      .replace(/(^|\s)\/\/.*$/gm, '$1')

    for (const [prelude] of css.matchAll(/[^{};]+(?=\{)/g)) {
      const selector = prelude.replace(/\s+/g, ' ').trim()

      if (
        !selector.startsWith('@') &&
        /:hover\b/.test(selector.replace(touchGuard, ''))
      ) {
        selectors.push(`${selector} {`)
      }
    }
  }

  return selectors
}

describe('CSS examples in the docs', () => {
  it('should guard hover styles against touch input', () => {
    const offenders = findDocFiles(docsDir).flatMap((file) =>
      findUnguardedHoverRules(readFileSync(file, 'utf-8')).map(
        (selector) => `${path.relative(docsDir, file)}: ${selector}`
      )
    )

    expect(offenders).toEqual([])
  }, 60_000)

  it('should find a plain hover rule', () => {
    expect(
      findUnguardedHoverRules(
        '```scss\n.my-field {\n  &:hover {\n  }\n}\n```'
      )
    ).toEqual(['&:hover {'])
  })

  it('should find hover rules in other common forms', () => {
    expect(
      findUnguardedHoverRules(
        [
          '```css\n.a:hover { color: red; }\n```',
          '```css\n.b:hover,\n.b:focus {\n}\n```',
          '```scss title="Example"\n.c:hover {\n}\n```',
          '```css\r\n.d:hover {\r\n}\r\n```',
          '```css\n.e:hover:not([disabled]) {\n}\n```',
          '- Item\n\n  ```scss\n  .f:hover {\n  }\n  ```',
        ].join('\n\n')
      )
    ).toEqual([
      '.a:hover {',
      '.b:hover, .b:focus {',
      '.c:hover {',
      '.d:hover {',
      '.e:hover:not([disabled]) {',
      '.f:hover {',
    ])
  })

  it('should accept the guarded hover forms', () => {
    expect(
      findUnguardedHoverRules(
        [
          '```scss\n@include utilities.hover() {\n  &:not(:focus) {\n  }\n}\n```',
          "```css\n.a:hover:not(:where(html[data-whatintent='touch'] *)) {\n}\n```",
          "```css\n@media (any-hover: hover) {\n  .b:hover:not(\n      :where(\n        html[data-whatintent='touch'] *,\n        html[data-whatintent='keyboard'] *\n      )\n    ) {\n  }\n}\n```",
          '```css\n/* .c:hover { } */\n```',
        ].join('\n\n')
      )
    ).toEqual([])
  })
})
