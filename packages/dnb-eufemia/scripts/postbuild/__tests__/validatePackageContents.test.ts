/**
 * Test the package content validation logic.
 */

import { execFileSync, spawnSync } from 'node:child_process'
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import {
  collectManifestEntryPoints,
  findMissingEntryPoints,
  findPackageContentViolations,
  findSizeViolations,
  getNpmCli,
  getPackedFiles,
  MIN_FILE_COUNT,
  parsePackOutput,
} from '../validatePackageContents.mjs'

const PKG_ROOT = path.resolve(__dirname, '../../..')

// Enough files to clear the real MIN_FILE_COUNT floor, so the cases below
// exercise the shipped defaults instead of a relaxed override.
const manyFiles = Array.from(
  { length: MIN_FILE_COUNT },
  (_, index) => `components/File${index}.js`
)

describe('findPackageContentViolations', () => {
  it('returns no violations for a clean package', () => {
    const files = ['package.json', 'index.js', ...manyFiles]

    expect(findPackageContentViolations(files)).toEqual([])
  })

  it('flags test files', () => {
    const files = [
      'package.json',
      'components/__tests__/Button.test.js',
      ...manyFiles,
    ]

    const errors = findPackageContentViolations(files)

    expect(errors).toHaveLength(1)
    expect(errors[0]).toContain('test files')
  })

  it('flags story files', () => {
    const files = [
      'package.json',
      'components/Button.stories.js',
      ...manyFiles,
    ]

    expect(findPackageContentViolations(files)[0]).toContain('story files')
  })

  it('flags env, npmrc, node_modules and OS junk', () => {
    const files = [
      'package.json',
      '.env',
      '.env.local',
      '.npmrc',
      'node_modules/foo/index.js',
      '.DS_Store',
      ...manyFiles,
    ]

    const errors = findPackageContentViolations(files)

    expect(errors).toEqual(
      expect.arrayContaining([
        expect.stringContaining('env files'),
        expect.stringContaining('npmrc files'),
        expect.stringContaining('node_modules'),
        expect.stringContaining('editor/OS junk'),
      ])
    )
  })

  it('flags a missing required file', () => {
    const files = ['index.js', ...manyFiles]

    expect(findPackageContentViolations(files)).toEqual([
      'Missing required file: package.json',
    ])
  })

  it('flags a suspiciously small package', () => {
    const errors = findPackageContentViolations([
      'package.json',
      'index.js',
    ])

    expect(errors).toHaveLength(1)
    expect(errors[0]).toContain('Suspiciously few files')
  })

  it('flags a suspiciously large package', () => {
    const files = Array.from(
      { length: 6 },
      (_, index) => `components/File${index}.js`
    )

    const errors = findPackageContentViolations(
      ['package.json', ...files],
      {
        minFileCount: 0,
        maxFileCount: 5,
      }
    )

    expect(errors).toHaveLength(1)
    expect(errors[0]).toContain('Suspiciously many files')
  })

  it('normalizes leading ./ and backslashes before matching', () => {
    const files = [
      './package.json',
      'components\\__tests__\\Button.test.js',
    ]

    const errors = findPackageContentViolations(files, { minFileCount: 0 })

    expect(errors).toEqual([expect.stringContaining('test files')])
  })
})

describe('collectManifestEntryPoints', () => {
  it('collects main, module and types, normalized and de-duplicated', () => {
    const targets = collectManifestEntryPoints({
      main: './index.js',
      module: './index.js',
      types: './index.d.ts',
    })

    expect(targets).toEqual(['index.js', 'index.d.ts'])
  })

  it('walks nested exports condition objects', () => {
    const targets = collectManifestEntryPoints({
      main: './index.js',
      exports: {
        '.': {
          types: './index.d.ts',
          import: './index.js',
          require: './cjs/index.js',
          default: './index.js',
        },
        './package.json': './package.json',
      },
    })

    expect(targets).toEqual(
      expect.arrayContaining([
        'index.js',
        'index.d.ts',
        'cjs/index.js',
        'package.json',
      ])
    )
  })

  it('skips wildcard subpath patterns', () => {
    const targets = collectManifestEntryPoints({
      exports: {
        './components/*': './components/*.js',
        './valid': './valid.js',
      },
    })

    expect(targets).toEqual(['valid.js'])
  })

  it('returns an empty list for a missing or empty manifest', () => {
    expect(collectManifestEntryPoints(undefined)).toEqual([])
    expect(collectManifestEntryPoints({})).toEqual([])
  })
})

describe('findMissingEntryPoints', () => {
  const manifest = {
    main: './index.js',
    module: './index.js',
    types: './index.d.ts',
  }
  const cssFiles = [
    'style/dnb-ui-basis.min.css',
    'style/dnb-ui-core.min.css',
    'style/dnb-ui-components.min.css',
    'style/themes/sbanken/sbanken-theme-expressive-colors.min.css',
  ]

  it('returns no violations when entry points and CSS bundles are present', () => {
    const files = ['package.json', 'index.js', 'index.d.ts', ...cssFiles]

    expect(findMissingEntryPoints(files, { manifest })).toEqual([])
  })

  it('flags a missing manifest entry point', () => {
    const files = ['package.json', 'index.js', ...cssFiles]

    const errors = findMissingEntryPoints(files, { manifest })

    expect(errors).toHaveLength(1)
    expect(errors[0]).toContain('entry point')
    expect(errors[0]).toContain('index.d.ts')
  })

  it('flags missing CSS bundles', () => {
    const files = ['package.json', 'index.js', 'index.d.ts']

    const errors = findMissingEntryPoints(files, { manifest })

    expect(errors).toHaveLength(1)
    expect(errors[0]).toContain('CSS bundle')
    expect(errors[0]).toContain('dnb-ui-components.min.css')
    expect(errors[0]).toContain(
      'style/themes/sbanken/sbanken-theme-expressive-colors.min.css'
    )
  })

  it('normalizes leading ./ and backslashes before matching', () => {
    const files = ['./index.js', 'index.d.ts']

    expect(
      findMissingEntryPoints(files, {
        manifest: { main: './index.js', types: './index.d.ts' },
        requiredCssFiles: [],
      })
    ).toEqual([])
  })
})

describe('findSizeViolations', () => {
  const MB = 1024 * 1024

  it('returns no violations within the size ceiling', () => {
    expect(
      findSizeViolations(50 * MB, { maxUnpackedSize: 100 * MB })
    ).toEqual([])
  })

  it('flags a suspiciously large package', () => {
    const errors = findSizeViolations(200 * MB, {
      maxUnpackedSize: 100 * MB,
    })

    expect(errors).toHaveLength(1)
    expect(errors[0]).toContain('Suspiciously large package')
  })

  it('skips the check when the unpacked size is unavailable', () => {
    expect(findSizeViolations(undefined)).toEqual([])
  })
})

describe('parsePackOutput', () => {
  const entry = {
    id: 'pkg@1.0.0',
    unpackedSize: 33,
    files: [{ path: 'lib/a.js' }, { path: 'package.json' }],
  }
  const expected = {
    files: ['lib/a.js', 'package.json'],
    unpackedSize: 33,
  }

  it('reads the array that npm 11 prints', () => {
    expect(parsePackOutput(JSON.stringify([entry], null, 2))).toEqual(
      expected
    )
  })

  it('reads the object keyed by package name that npm 12 prints', () => {
    expect(
      parsePackOutput(JSON.stringify({ pkg: entry }, null, 2))
    ).toEqual(expected)
  })

  it('skips output before the JSON', () => {
    expect(
      parsePackOutput(
        `> pkg@1.0.0 notice\n${JSON.stringify({ pkg: entry })}`
      )
    ).toEqual(expected)
  })

  it('fails on output without a package', () => {
    expect(() => parsePackOutput('npm notice nothing')).toThrow(
      'Could not parse `npm pack --json` output'
    )
    expect(() => parsePackOutput('{}')).toThrow(
      'Unexpected `npm pack --json` output shape'
    )
  })
})

// The credentialed publish job runs this validation against the restored build
// artifact, so reading the package's contents must not execute anything the
// artifact carries. `npm pack` runs a package's `prepack` script even under
// `--dry-run`, which is why getPackedFiles passes `--ignore-scripts`. Without
// that flag a tampered manifest would get code execution in the job holding the
// npm OIDC authority and the GitHub token, so the property is asserted here
// rather than left to the flag being noticed in review.
describe('getPackedFiles', () => {
  let dir

  const MARKER = 'PREPACK_MARKER'

  const writePackageWithPrepack = () => {
    writeFileSync(
      path.join(dir, 'package.json'),
      JSON.stringify({
        name: 'eufemia-prepack-probe',
        version: '1.0.0',
        main: 'index.js',
        scripts: {
          prepack: `node -e "require('fs').writeFileSync('${MARKER}','ran')"`,
        },
      })
    )
    writeFileSync(path.join(dir, 'index.js'), 'export default 1\n')
  }

  beforeEach(() => {
    dir = mkdtempSync(path.join(tmpdir(), 'eufemia-packed-'))
  })

  afterEach(() => {
    rmSync(dir, { recursive: true, force: true })
  })

  it('reads the packed file list without running the package prepack script', () => {
    writePackageWithPrepack()

    const { files } = getPackedFiles(dir)

    // The harness has to be live before the absence assertion means anything.
    expect(files).toContain('index.js')
    expect(existsSync(path.join(dir, MARKER))).toBe(false)
  })

  // Control for the assertion above: the same pack without `--ignore-scripts`
  // does run the script, so the flag is what keeps the validation inert.
  it('would run that script without the ignore-scripts flag', () => {
    writePackageWithPrepack()

    execFileSync(
      process.execPath,
      [getNpmCli(), 'pack', '--dry-run', '--json'],
      {
        cwd: dir,
        encoding: 'utf8',
        stdio: ['ignore', 'pipe', 'pipe'],
      }
    )

    expect(existsSync(path.join(dir, MARKER))).toBe(true)
  })

  // The build ships this package's .npmignore (copy-build-artifacts.sh), and
  // npm 11 only force-includes the root README, so an ignore rule would drop
  // the MCP server's README from the release.
  it('keeps the nested READMEs with the shipped .npmignore', () => {
    writeFileSync(
      path.join(dir, 'package.json'),
      JSON.stringify({ name: 'eufemia-readme-probe', version: '1.0.0' })
    )
    writeFileSync(path.join(dir, 'README.md'), '# Eufemia\n')
    mkdirSync(path.join(dir, 'mcp'))
    writeFileSync(path.join(dir, 'mcp', 'README.md'), '# MCP\n')
    copyFileSync(
      path.join(PKG_ROOT, '.npmignore'),
      path.join(dir, '.npmignore')
    )

    const { files } = getPackedFiles(dir)

    expect(files).toContain('README.md')
    expect(files).toContain('mcp/README.md')
  })

  // semantic-release publishes with the npm from yarn.lock, so the file list
  // has to come from that npm rather than the one the runner puts on PATH.
  it('packs with the npm from yarn.lock, not the npm on PATH', () => {
    writePackageWithPrepack()

    const bin = path.join(dir, 'bin')
    mkdirSync(bin)
    writeFileSync(path.join(bin, 'npm'), '#!/bin/sh\nexit 1\n', {
      mode: 0o755,
    })
    vi.stubEnv('PATH', `${bin}${path.delimiter}${process.env.PATH}`)

    try {
      expect(getPackedFiles(dir).files).toContain('index.js')
    } finally {
      vi.unstubAllEnvs()
    }
  })
})

// Same entry-point property as the sibling guard (see the symlink case in
// writeReleaseConfig.test.ts): Node reports a symlink-resolved
// `import.meta.url`, so comparing it with an unresolved `process.argv[1]` made
// the validation exit 0 without validating anything whenever the invocation
// path crossed a symlink. The fixture is a package that packs cleanly but
// breaks the shipped rules, so the expected failure comes from the validation
// itself — proving the checks ran rather than that something else went wrong.
describe('the validator runs when invoked through a symlinked path', () => {
  const script = path.join(
    PKG_ROOT,
    'scripts/postbuild/validatePackageContents.mjs'
  )
  let dir

  const runValidator = (scriptPath) =>
    spawnSync(process.execPath, [scriptPath, 'pkg'], {
      cwd: dir,
      encoding: 'utf8',
    })

  beforeEach(() => {
    dir = mkdtempSync(path.join(tmpdir(), 'eufemia-validate-entry-'))
    const pkg = path.join(dir, 'pkg')
    mkdirSync(pkg)
    writeFileSync(
      path.join(pkg, 'package.json'),
      JSON.stringify({ name: 'pkg', version: '1.0.0', main: './index.js' })
    )
    writeFileSync(path.join(pkg, 'index.js'), 'export default 1\n')
  })

  afterEach(() => {
    rmSync(dir, { recursive: true, force: true })
  })

  it('validates through a symlink to the script', () => {
    const link = path.join(dir, 'validatePackageContents.mjs')
    symlinkSync(script, link)

    const result = runValidator(link)

    expect(result.status).toBe(1)
    expect(result.stderr).toContain('Package content validation FAILED')
  })

  // Control: identical behavior through the real path, so the case above is
  // about the entry point rather than about the fixture.
  it('reports the same violations through the real path', () => {
    const result = runValidator(script)

    expect(result.status).toBe(1)
    expect(result.stderr).toContain('Package content validation FAILED')
  })
})
