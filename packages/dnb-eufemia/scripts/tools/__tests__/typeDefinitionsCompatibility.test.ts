import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import ts from 'typescript'
import {
  analyzeModules,
  classifyErrors,
  copyHandWrittenDeclarations,
  createCandidateTree,
  findChangedFiles,
  isSameDeclaration,
  listFilesToCheck,
  parseCliArguments,
  parseCompilerOutput,
} from '../typeDefinitionsCompatibility/compatibility'

const compilerOptions: ts.CompilerOptions = {
  strict: true,
  noEmit: true,
  module: ts.ModuleKind.Node16,
  moduleResolution: ts.ModuleResolutionKind.Node16,
  target: ts.ScriptTarget.ES2022,
  lib: ['lib.es5.d.ts'],
  types: [],
}

function writeTree(root: string, files: Record<string, string>) {
  for (const [file, content] of Object.entries(files)) {
    mkdirSync(path.dirname(path.join(root, file)), { recursive: true })
    writeFileSync(path.join(root, file), content)
  }
}

describe('parseCliArguments', () => {
  it('runs without a candidate', () => {
    expect(parseCliArguments([])).toEqual({ keep: false, valid: true })
    expect(parseCliArguments(['--keep'])).toEqual({
      keep: true,
      valid: true,
    })
  })

  it('reads the candidate path in both forms', () => {
    expect(
      parseCliArguments(['--candidate', '/a b/bin/tsc', '--keep'])
    ).toEqual({ keep: true, valid: true, candidatePath: '/a b/bin/tsc' })
    expect(parseCliArguments(['--candidate=../bin/tsc'])).toEqual({
      keep: false,
      valid: true,
      candidatePath: '../bin/tsc',
    })
  })

  it('rejects a candidate without a path', () => {
    expect(parseCliArguments(['--candidate']).valid).toBe(false)
    expect(parseCliArguments(['--candidate', '--keep']).valid).toBe(false)
    expect(parseCliArguments(['--candidate=']).valid).toBe(false)
  })
})

describe('isSameDeclaration', () => {
  it('ignores quote style and whitespace', () => {
    expect(
      isSameDeclaration(
        `import type { A } from "./a";\nexport declare const x: "a" | A;\n`,
        `import type { A } from './a';\nexport declare const x:  'a' | A;\n`
      )
    ).toBe(true)
  })

  it('detects changed types and comments', () => {
    expect(
      isSameDeclaration(
        `export declare const x: "a" | "b";\n`,
        `export declare const x: "b" | "a";\n`
      )
    ).toBe(false)
    expect(
      isSameDeclaration(
        `/** @deprecated */\nexport declare const x: string;\n`,
        `export declare const x: string;\n`
      )
    ).toBe(false)
  })
})

describe('copyHandWrittenDeclarations', () => {
  it('copies missing declarations without overwriting emitted ones', () => {
    const root = mkdtempSync(path.join(os.tmpdir(), 'type-declarations-'))
    writeTree(path.join(root, 'src'), {
      'types.d.ts': 'hand-written',
      'nested/global.d.ts': 'hand-written',
    })
    writeTree(path.join(root, 'out'), { 'types.d.ts': 'emitted' })

    copyHandWrittenDeclarations(
      path.join(root, 'src'),
      path.join(root, 'out')
    )

    expect(
      readFileSync(path.join(root, 'out', 'types.d.ts'), 'utf8')
    ).toBe('emitted')
    expect(
      readFileSync(path.join(root, 'out', 'nested', 'global.d.ts'), 'utf8')
    ).toBe('hand-written')
    rmSync(root, { recursive: true, force: true })
  })
})

describe('typeDefinitionsCompatibility', () => {
  let root: string
  let result: ReturnType<typeof check>

  function check() {
    const baselineDir = path.join(root, 'baseline')
    const emittedDir = path.join(root, 'emitted')
    const candidateTree = path.join(root, 'candidate')

    const files = findChangedFiles(baselineDir, emittedDir)
    createCandidateTree({
      baselineDir,
      candidateDir: emittedDir,
      outDir: candidateTree,
      files,
      compilerOptions,
    })
    const analysis = analyzeModules({
      baselineDir,
      candidateTree,
      files: files.changed,
      assertionsDir: root,
      compilerOptions,
    })

    const assertionsFile = path.join(root, 'assertions.ts')
    writeFileSync(assertionsFile, analysis.source)
    const program = ts.createProgram(
      listFilesToCheck({ assertionsFile, candidateTree, files }),
      compilerOptions
    )
    const output = ts.formatDiagnostics(
      ts.getPreEmitDiagnostics(program),
      {
        getCanonicalFileName: (fileName) => fileName,
        getCurrentDirectory: () => root,
        getNewLine: () => '\n',
      }
    )

    return {
      files,
      analysis,
      ...classifyErrors({
        errors: parseCompilerOutput(output),
        assertions: analysis.assertions,
        assertionsFile,
      }),
    }
  }

  beforeAll(() => {
    root = mkdtempSync(path.join(os.tmpdir(), 'type-compatibility-'))

    const klass = `export declare class Store {\n    private id;\n    constructor(id: string);\n    get(): "a";\n}\n`
    writeTree(path.join(root, 'baseline'), {
      'Store.d.ts': klass,
      'useStore.d.ts': `import { Store } from "./Store";\nexport declare function useStore(): { store: Store; state: "a" | "b" };\n`,
      'Component.d.ts': `declare const Component: {\n    (): void;\n    /** @deprecated use Component.New */\n    Old: () => void;\n    New: () => void;\n};\nexport default Component;\n`,
      'removed.d.ts': `export declare const a: string;\nexport declare const b: string;\n`,
      'narrowed.d.ts': `export declare function get(): { value: string | undefined };\n`,
      'types.d.ts': `export type Props = {\n    /** @deprecated use next */\n    old?: string;\n    next?: string;\n};\n`,
      'Input.d.ts': `import type { Props } from "./types";\nexport type * from "./types";\nexport declare function Input(props: Props): "a" | "b";\n`,
      'plugin.d.cts': `declare const plugin: { create(name: string): void };\nexport = plugin;\n`,
      'Rule.d.cts': `declare class Rule {\n    private id;\n    check(): "a" | "b";\n}\nexport = Rule;\n`,
      'Provider.d.ts': `export declare class Provider {\n    private id;\n    static blurDelay: number;\n}\n`,
      'any.d.ts': `export declare function get(): { value: number };\n`,
      'underscore.d.ts': `export declare const __x: string;\n/** @deprecated */\nexport declare const __old: string;\n`,
      'namespace.d.ts': `export declare namespace Types {\n    type Value = string;\n}\n`,
      'mixed.d.ts': `export declare namespace Mixed {\n    const value: string;\n    type Value = string;\n}\n`,
      'Compound.d.ts': `declare function Compound(): void;\ndeclare namespace Compound {\n    type Props = { value: string };\n}\nexport default Compound;\n`,
    })
    writeTree(path.join(root, 'emitted'), {
      'Store.d.ts': klass.replace(/"/g, "'"),
      'useStore.d.ts': `import { Store } from './Store';\nexport declare function useStore(): { store: Store; state: 'b' | 'a' };\n`,
      'Component.d.ts': `declare function Component(): void;\ndeclare namespace Component {\n    export { Old };\n    export { Old as New };\n}\ndeclare const Old: () => void;\nexport default Component;\n`,
      'removed.d.ts': `export declare const a: string;\n`,
      'narrowed.d.ts': `export declare function get(): { value: string };\n`,
      'types.d.ts': `export type Props = {\n    /** @deprecated use next */\n    old?: string;\n    next?: string;\n};\n`,
      'Input.d.ts': `import type { Props } from './types';\nexport type * from './types';\nexport declare function Input(props: Props): 'b' | 'a';\n`,
      'plugin.d.cts': `declare const plugin: { create(name: number): void };\nexport = plugin;\n`,
      'Rule.d.cts': `declare class Rule {\n    private id;\n    check(): 'b' | 'a';\n}\nexport = Rule;\n`,
      'Provider.d.ts': `export declare class Provider {\n    private id;\n}\n`,
      'any.d.ts': `export declare function get(): { value: any };\n`,
      'underscore.d.ts': `export declare const __x: string;\nexport declare const __old: string;\n`,
      'namespace.d.ts': `export declare namespace Types {\n    type Value = number;\n}\n`,
      'mixed.d.ts': `export declare namespace Mixed {\n    const value: string;\n    type Value = number;\n}\n`,
      'Compound.d.ts': `declare function Compound(): void;\ndeclare namespace Compound {\n    type Props = { value: number };\n}\nexport default Compound;\n`,
      'added.d.ts': `export declare const value: Missing;\n`,
    })

    result = check()
  }, 60_000)

  afterAll(() => {
    rmSync(root, { recursive: true, force: true })
  })

  it('treats files that only differ in formatting as unchanged', () => {
    expect(result.files.changed).not.toContain('Store.d.ts')
    expect(result.files.changed).toContain('useStore.d.ts')
  })

  it('points the candidate to the baseline for unchanged modules', () => {
    expect(existsSync(path.join(root, 'candidate', 'Store.d.ts'))).toBe(
      false
    )
    expect(
      readFileSync(path.join(root, 'candidate', 'useStore.d.ts'), 'utf8')
    ).toContain(`from '../baseline/Store'`)
  })

  it('reports removed exports', () => {
    expect(result.analysis.removedExports).toEqual(['removed.d.ts: b'])
  })

  it('reports exports whose types are not equivalent', () => {
    expect(result.incompatible).toEqual([
      'Provider.d.ts: Provider (static members)',
      'narrowed.d.ts: get',
      'plugin.d.cts: export=',
    ])
  })

  it('reports types in namespaces as not compared', () => {
    expect(result.files.changed).toContain('namespace.d.ts')
    expect(result.analysis.uncheckedModules).toEqual([
      'Compound.d.ts: default.Props',
      'mixed.d.ts: Mixed.Value',
      'namespace.d.ts: Types',
    ])
  })

  it('type-checks added files', () => {
    expect(result.files.added).toEqual(['added.d.ts'])
    expect(result.other).toEqual([
      expect.stringMatching(
        /candidate[\\/]added\.d\.ts\(1\): TS2304: Cannot find name 'Missing'/
      ),
    ])
  })

  it('reports files where the candidate has more any types', () => {
    expect(result.analysis.addedAny).toEqual(['any.d.ts: 0 → 1'])
  })

  it('accepts equivalent compound components and classes with private members', () => {
    expect(result.incompatible).not.toContain('Component.d.ts: default')
    expect(result.incompatible).not.toContain('useStore.d.ts: useStore')
    expect(result.incompatible).not.toContain('Rule.d.cts: export=')
    expect(result.files.changed).toContain('Rule.d.cts')
  })

  it('keeps deprecations of members declared in unchanged files', () => {
    expect(result.files.changed).toContain('Input.d.ts')
    expect(result.analysis.lostDeprecations).not.toContain(
      'Input.d.ts: Props.old'
    )
  })

  it('reports lost deprecations of static members', () => {
    expect(result.analysis.lostDeprecations).toEqual([
      'Component.d.ts: default.Old',
      'underscore.d.ts: __old',
    ])
  })
})
