import fs from 'node:fs'
import path from 'node:path'
import {
  applyAllowlist,
  auditPropsDocs,
  collectDocsExports,
  createRenderedCheck,
  type PropsDocsAllowlistEntry,
} from '../propsDocsSync'
import allowlist from '../propsDocsSync.allowlist.json'

const packageDir = path.resolve(__dirname, '../../..')
const srcDir = path.join(packageDir, 'src')
const portalDir = path.resolve(
  packageDir,
  '../dnb-design-system-portal/src'
)

function readPortalSources(dir: string): string[] {
  return fs
    .readdirSync(dir, { withFileTypes: true, recursive: true })
    .filter((entry) => entry.isFile() && /\.(mdx|tsx?)$/.test(entry.name))
    .map((entry) =>
      fs.readFileSync(path.join(entry.parentPath, entry.name), 'utf-8')
    )
}

function findDocsFiles(dir: string): string[] {
  return fs
    .readdirSync(dir, { withFileTypes: true, recursive: true })
    .filter(
      (entry) =>
        entry.isFile() &&
        /Docs\.tsx?$/.test(entry.name) &&
        !path
          .relative(dir, entry.parentPath)
          .split(path.sep)
          .includes('__tests__')
    )
    .map((entry) => path.join(entry.parentPath, entry.name))
}

const fixture = path.join(__dirname, 'fixtures/propsDocsSync')
const fixtureSrcDir = path.join(fixture, 'src')

async function auditFixture(
  mappings: Record<string, string | string[]> = {}
) {
  const modules: Record<string, Record<string, unknown>> = {}

  for (const file of findDocsFiles(fixtureSrcDir)) {
    modules[file] = await import(file)
  }

  return auditPropsDocs({
    docsExports: collectDocsExports(modules, fixtureSrcDir),
    srcDir: fixtureSrcDir,
    tsconfigPath: path.join(fixture, 'tsconfig.json'),
    portalSources: [
      `import {
        ButtonProperties,
        ButtonEvents,
      } from '@dnb/eufemia/src/button/ButtonDocs'
      import { InputProperties } from '@dnb/eufemia/src/input/InputDocs'
      import { InputSearchProperties } from '@dnb/eufemia/src/input/InputSearchDocs'`,
      `import {
        CardProperties,
        CardActionProperties,
      } from '@dnb/eufemia/src/card/CardDocs'
      import { FormCardProperties } from '@dnb/eufemia/src/form/FormCardDocs'`,
    ],
    mappings,
  })
    .map(({ check, id }) => `${check} ${id}`)
    .sort()
}

describe('auditPropsDocs', () => {
  it('reports each check on the fixture components', async () => {
    expect(await auditFixture()).toEqual([
      'deprecated-status button/ButtonDocs.ts#ButtonProperties.title',
      'literal-values button/ButtonDocs.ts#ButtonProperties.variant',
      'required-status button/ButtonDocs.ts#ButtonProperties.label',
      'undocumented-prop button/ButtonDocs.ts#ButtonProperties.undocumented',
      'undocumented-prop input/InputSearchDocs.ts#InputSearchProperties.skeleton',
      'unknown-prop button/ButtonDocs.ts#ButtonProperties.stale',
      'unrendered-docs hook/hookDocs.ts#UseThingProperties',
      'unresolved form/FormCardDocs.ts#FormCardProperties',
      'unresolved hook/hookDocs.ts#UseThingProperties',
    ])
  }, 60_000)

  it('checks a Docs export against the type in its mapping', async () => {
    const findings = await auditFixture({
      'hook/hookDocs.ts#UseThingProperties':
        'input/Input.ts#InputSearchProps',
      'hook/hookDocs.ts#Missing': 'input/Input.ts#InputProps',
    })

    expect(
      findings.filter((finding) => finding.includes('hook/'))
    ).toEqual([
      'undocumented-prop hook/hookDocs.ts#UseThingProperties.icon',
      'undocumented-prop hook/hookDocs.ts#UseThingProperties.skeleton',
      'unrendered-docs hook/hookDocs.ts#UseThingProperties',
      'unresolved hook/hookDocs.ts#Missing',
    ])
  }, 60_000)

  it('does not count props of other types in a union as declared by a mapped type', async () => {
    const findings = await auditFixture({
      'form/FormCardDocs.ts#FormCardProperties': 'card/Card.ts#CardProps',
    })

    expect(
      findings.filter((finding) => finding.includes('form/'))
    ).toEqual([])
  }, 60_000)
})

describe('createRenderedCheck', () => {
  const docsSources = new Map([
    ['card/CardDocs.ts', 'export const CardProperties = {}'],
    ['list/ListDocs.ts', 'export const CardProperties = {}'],
    [
      'ai/AiDocs.ts',
      [
        "export * from '../chat/ChatDocs'",
        "export { ChatProperties as AiProperties } from '../chat/ChatDocs'",
      ].join('\n'),
    ],
    ['chat/ChatDocs.ts', 'export const ChatProperties = {}'],
    [
      'field/FieldDocs.ts',
      "import { SharedProperties } from '../shared/SharedDocs'",
    ],
    ['shared/SharedDocs.ts', 'export const SharedProperties = {}'],
  ])

  it('matches the module, not only the export name', () => {
    const isRendered = createRenderedCheck(
      ["import { CardProperties } from '@dnb/eufemia/src/card/CardDocs'"],
      docsSources
    )

    expect(isRendered('card/CardDocs#CardProperties')).toBe(true)
    expect(isRendered('list/ListDocs#CardProperties')).toBe(false)
  })

  it('counts a re-export when its original is rendered', () => {
    const rendered = createRenderedCheck(
      ["import { ChatProperties } from '@dnb/eufemia/src/chat/ChatDocs'"],
      docsSources
    )
    const unrendered = createRenderedCheck([], docsSources)

    expect(rendered('ai/AiDocs#ChatProperties')).toBe(true)
    expect(rendered('ai/AiDocs#AiProperties')).toBe(true)
    expect(unrendered('ai/AiDocs#ChatProperties')).toBe(false)
    expect(unrendered('ai/AiDocs#AiProperties')).toBe(false)
    // A re-export does not render its original
    expect(unrendered('chat/ChatDocs#ChatProperties')).toBe(false)
  })

  it('matches the original name of an aliased Portal import', () => {
    const isRendered = createRenderedCheck(
      [
        "import { CardProperties as ListCardProperties } from '@dnb/eufemia/src/list/ListDocs'",
      ],
      docsSources
    )

    expect(isRendered('list/ListDocs#CardProperties')).toBe(true)
    expect(isRendered('list/ListDocs#ListCardProperties')).toBe(false)
  })

  it('stops at a re-export cycle', () => {
    const isRendered = createRenderedCheck(
      [],
      new Map([
        ['a/ADocs.ts', "export * from '../b/BDocs'"],
        ['b/BDocs.ts', "export { XProperties } from '../a/ADocs'"],
      ])
    )

    expect(isRendered('a/ADocs#XProperties')).toBe(false)
    expect(isRendered('b/BDocs#XProperties')).toBe(false)
  })

  it('counts an import from another Docs file', () => {
    const isRendered = createRenderedCheck([], docsSources)

    expect(isRendered('shared/SharedDocs#SharedProperties')).toBe(true)
  })
})

describe('propsDocsSync', () => {
  it('keeps the Docs files in sync with the component props', async () => {
    const modules: Record<string, Record<string, unknown>> = {}

    for (const file of findDocsFiles(srcDir)) {
      modules[file] = await import(file)
    }

    const findings = auditPropsDocs({
      docsExports: collectDocsExports(modules, srcDir),
      srcDir,
      tsconfigPath: path.join(packageDir, 'tsconfig.json'),
      portalSources: readPortalSources(portalDir),
    })

    const { unexpected, stale } = applyAllowlist(
      findings,
      allowlist as PropsDocsAllowlistEntry[]
    )

    expect(
      unexpected.map(
        ({ check, id, message }) => `${check} ${id}: ${message}`
      )
    ).toEqual([])
    expect(stale).toEqual([])
  }, 600_000)
})
