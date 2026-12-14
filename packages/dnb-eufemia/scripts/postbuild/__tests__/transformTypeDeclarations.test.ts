import { removeStyleImports } from '../transformTypeDeclarations'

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
