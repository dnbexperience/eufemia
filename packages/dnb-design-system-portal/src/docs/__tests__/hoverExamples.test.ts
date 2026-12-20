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

function findUnguardedHoverRules(content: string): string[] {
  const codeBlocks = content.matchAll(/```(?:s?css)\n([\s\S]*?)```/g)
  const lines: string[] = []

  for (const [, code] of codeBlocks) {
    for (const line of code.split('\n')) {
      if (/:hover\b[^{]*\{\s*$/.test(line) && !line.includes(':not(')) {
        lines.push(line.trim())
      }
    }
  }

  return lines
}

describe('CSS examples in the docs', () => {
  it('should guard hover styles against touch input', () => {
    const offenders = findDocFiles(docsDir).flatMap((file) =>
      findUnguardedHoverRules(readFileSync(file, 'utf-8')).map(
        (line) => `${path.relative(docsDir, file)}: ${line}`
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

  it('should accept the guarded hover forms', () => {
    expect(
      findUnguardedHoverRules(
        "```scss\n@include utilities.hover() {\n}\n.a:hover:not(:where(html[data-whatintent='touch'] *)) {\n}\n```"
      )
    ).toEqual([])
  })
})
