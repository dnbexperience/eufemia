import fs from 'node:fs'
import path from 'node:path'
import {
  applyAllowlist,
  auditPropsDocs,
  collectDocsExports,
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
      'ButtonProperties ButtonEvents InputProperties InputSearchProperties',
      'CardProperties CardActionProperties FormCardProperties',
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
