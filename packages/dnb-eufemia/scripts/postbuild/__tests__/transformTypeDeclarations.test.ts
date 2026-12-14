import {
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
