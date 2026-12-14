import path from 'node:path'
import {
  addImportExtensions,
  removeStyleImports,
  toEsmExports,
} from '../transformTypeDeclarations'

describe('removeStyleImports', () => {
  it('removes style imports and keeps the file a module', () => {
    expect(
      removeStyleImports(
        'index.d.ts',
        `/**\n * Styles\n */\nimport './dnb-ui-core.scss';\nimport "./theme.css";\n`
      )
    ).toBe(`/**\n * Styles\n */\nexport {};\n`)
  })

  it('keeps other imports and exports', () => {
    expect(
      removeStyleImports(
        'bell.d.ts',
        `import './style/bell.scss';\nimport './style/index';\nexport declare const bell: string;\n`
      )
    ).toBe(`import './style/index';\nexport declare const bell: string;\n`)
  })

  it('leaves files without style imports unchanged', () => {
    const text = `import type { A } from './a';\nexport type B = A;\n`
    expect(removeStyleImports('b.d.ts', text)).toBe(text)
  })
})

describe('toEsmExports', () => {
  it('turns CommonJS exports into default exports', () => {
    expect(
      toEsmExports(
        'stylelint.d.ts',
        `export = stylelintPlugin;\nimport stylelintPlugin = require("./stylelint/index.js");\n`
      )
    ).toBe(
      `export default stylelintPlugin;\nimport stylelintPlugin from "./stylelint/index.js";\n`
    )
  })

  it('keeps CommonJS declarations (.d.cts) unchanged', () => {
    const text = `declare const _exports: stylelint.Plugin;\nexport = _exports;\nimport stylelint = require('stylelint');\n`
    expect(toEsmExports('rule.d.cts', text)).toBe(text)
  })
})

describe('addImportExtensions', () => {
  const dir = path.resolve('/package/components/button')
  const files = new Set(
    [
      'Button.d.ts',
      'types.d.ts',
      'parts/index.d.ts',
      '../../shared/Context.d.ts',
      'rule.d.cts',
    ].map((file) => path.join(dir, file))
  )
  const fileExists = (file: string) => files.has(file)

  it('adds the extension that the published JavaScript uses', () => {
    expect(
      addImportExtensions(
        path.join(dir, 'Button.d.ts'),
        [
          `import type { ButtonProps } from './types';`,
          `export * from './parts';`,
          `export type * from "./types";`,
          `declare const c: typeof import('../../shared/Context').default;`,
          `import rule = require('./rule');`,
          ``,
        ].join('\n'),
        fileExists
      )
    ).toBe(
      [
        `import type { ButtonProps } from './types.js';`,
        `export * from './parts/index.js';`,
        `export type * from "./types.js";`,
        `declare const c: typeof import('../../shared/Context.js').default;`,
        `import rule = require('./rule.cjs');`,
        ``,
      ].join('\n')
    )
  })

  it('keeps package imports, existing extensions and unknown files', () => {
    const text = [
      `import type { ReactNode } from 'react';`,
      `import './style.js';`,
      `import data from './data.json';`,
      `import type { X } from './missing';`,
      ``,
    ].join('\n')
    expect(
      addImportExtensions(path.join(dir, 'Button.d.ts'), text, fileExists)
    ).toBe(text)
  })

  it('leaves CommonJS declarations (.d.cts) unchanged', () => {
    const text = `import type { X } from './types';\n`
    expect(
      addImportExtensions(path.join(dir, 'rule.d.cts'), text, fileExists)
    ).toBe(text)
  })
})
