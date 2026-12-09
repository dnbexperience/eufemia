import assert from 'node:assert/strict'
import { execFileSync, spawnSync } from 'node:child_process'
import {
  mkdtempSync,
  mkdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { tokenModes } from '../tokenReview'

it(
  'reviews uncommitted values against the merge base and returns a failing exit code for a regression',
  { timeout: 15_000 },
  verifyTokenReport
)

function verifyTokenReport() {
  const repositoryRoot = path.resolve(__dirname, '../../../../..')
  const temporaryRoot = mkdtempSync(
    path.join(os.tmpdir(), 'eufemia-token-review-')
  )
  const themePath = 'packages/dnb-eufemia/src/style/themes'
  // Generator tests can rewrite the theme files in the working tree.
  const readCommittedThemeFile = (file: string) =>
    execFileSync('git', ['show', 'HEAD:' + themePath + '/' + file], {
      cwd: repositoryRoot,
      encoding: 'utf8',
    })
  const git = (...args: string[]) =>
    execFileSync('git', args, { cwd: temporaryRoot, stdio: 'pipe' })
  const commit = (...files: string[]) => {
    git('add', ...(files.length ? files : ['.']))
    git(
      '-c',
      'user.name=Token test',
      '-c',
      'user.email=token-test@example.com',
      'commit',
      '-m',
      'Token fixture'
    )
  }
  const review = (base: string, output: string, expectedStatus = 0) => {
    const result = spawnSync(
      process.execPath,
      [
        '--experimental-strip-types',
        path.join(
          repositoryRoot,
          'packages/dnb-eufemia/scripts/figma/reportTokenChanges.ts'
        ),
        base,
        output,
      ],
      { cwd: temporaryRoot, encoding: 'utf8' }
    )
    assert.equal(
      result.status,
      expectedStatus,
      result.error?.message ?? result.stderr
    )
    return result
  }

  try {
    for (const brand of new Set(tokenModes.map(({ brand }) => brand))) {
      if (brand === 'birdhouse') {
        continue
      }
      const directory = path.join(temporaryRoot, themePath, brand)
      mkdirSync(directory, { recursive: true })
      for (const file of [
        'foundation.scss',
        'tokens.scss',
        ...(brand === 'carnegie' ? [] : ['tokens-dark.scss']),
      ]) {
        writeFileSync(
          path.join(directory, file),
          readCommittedThemeFile(brand + '/' + file)
        )
      }
    }
    for (const file of [
      'foundation.scss',
      'tokens.scss',
      'tokens-dark.scss',
    ]) {
      writeFileSync(
        path.join(temporaryRoot, themePath, 'eiendom', file),
        `@use '../ui/${file}';\n`
      )
    }
    git('init', '--initial-branch=main')
    commit()
    git('branch', 'feature')
    const tokenFile = path.join(temporaryRoot, themePath, 'ui/tokens.scss')
    const source = readFileSync(tokenFile, 'utf8')
    writeFileSync(
      tokenFile,
      source.replace(
        '--token-color-text-action: var(--dnb-coldgreen-600)',
        '--token-color-text-action: #aaa'
      )
    )
    commit()
    git('switch', 'feature')

    const dnbExpressiveFile = path.join(
      temporaryRoot,
      themePath,
      'ui/ui-theme-expressive-colors.scss'
    )
    const sbankenExpressiveFile = path.join(
      temporaryRoot,
      themePath,
      'sbanken/sbanken-theme-expressive-colors.scss'
    )
    const writeExpressiveColors = (file: string, declarations: string) =>
      writeFileSync(file, ':root {\n' + declarations + '\n}')
    writeExpressiveColors(
      dnbExpressiveFile,
      '--expressive-dnb-gold: #222; --expressive-dnb-seafoam: #eee;'
    )
    writeExpressiveColors(
      sbankenExpressiveFile,
      '--expressive-sbanken-dew: #ccf4cc;'
    )
    // The preview did not exist in the base revision. It is built from the DNB files with
    // one known change, so the fixture does not depend on the current Birdhouse values.
    const birdhouseDirectory = path.join(
      temporaryRoot,
      themePath,
      'birdhouse'
    )
    mkdirSync(birdhouseDirectory)
    for (const file of [
      'foundation.scss',
      'tokens.scss',
      'tokens-dark.scss',
    ]) {
      const content = readCommittedThemeFile('ui/' + file)
      writeFileSync(
        path.join(birdhouseDirectory, file),
        file === 'tokens.scss'
          ? content.replace(
              /--token-color-background-page-background: [^;]+;/,
              '--token-color-background-page-background: #f6f1e8;'
            )
          : content
      )
    }

    mkdirSync(path.join(temporaryRoot, themePath, 'figma'), {
      recursive: true,
    })
    writeFileSync(
      path.join(
        temporaryRoot,
        themePath,
        'figma/makeProperties.lock.json'
      ),
      JSON.stringify([
        {
          theme: 'DNB dark',
          token: '--token-color-stroke-action-focus',
          keptValue: '#dae8ff',
          rejectedValue: '#276ace',
          checkedAgainst: '--token-color-background-neutral',
          oldContrast: 12.26,
          rejectedContrast: 2.92,
          target: 3,
        },
      ])
    )

    const output = path.join(temporaryRoot, 'review.md')
    const regressions = () =>
      readFileSync(output, 'utf8').split('## Contrast regressions')[1] ??
      ''
    review('main', output)
    expect(regressions()).toBe('')
    expect(readFileSync(output, 'utf8')).toContain(
      '| DNB dark | --token-color-stroke-action-focus | #dae8ff | #276ace | --token-color-background-neutral | 12.26:1 | 2.92:1 | 3:1 | – |'
    )
    expect(readFileSync(output, 'utf8')).toContain(
      '| Birdhouse light | --token-color-background-page-background | #fff | #f6f1e8 |'
    )

    expect(readFileSync(output, 'utf8')).toContain(
      '| --expressive-dnb-gold | Not present | #222 |'
    )
    expect(readFileSync(output, 'utf8')).toContain(
      '| --expressive-sbanken-dew | Not present | #ccf4cc |'
    )

    commit(dnbExpressiveFile, sbankenExpressiveFile)
    writeExpressiveColors(
      dnbExpressiveFile,
      '--expressive-dnb-gold: #eee;'
    )
    writeExpressiveColors(
      sbankenExpressiveFile,
      '--expressive-sbanken-plum: #4a2a3c;'
    )
    review('HEAD', output)
    const paletteReport = readFileSync(output, 'utf8').split(
      '## Expressive color changes'
    )[1]
    expect(paletteReport).toContain(
      '| --expressive-dnb-gold | #222 | #eee |'
    )
    expect(paletteReport).toContain(
      '| --expressive-sbanken-plum | Not present | #4a2a3c |'
    )
    expect(paletteReport).toContain(
      '| --expressive-dnb-seafoam | #eee | Removed |'
    )
    expect(paletteReport).toContain(
      '| --expressive-sbanken-dew | #ccf4cc | Removed |'
    )

    writeFileSync(
      tokenFile,
      source.replace(
        '--token-color-text-action: var(--dnb-coldgreen-600)',
        '--token-color-text-action: #aaa'
      )
    )
    const result = review('main', output, 1)
    expect(result.stderr).toContain('reduce contrast')
    expect(readFileSync(output, 'utf8')).toContain(
      '--token-color-text-action | #007272 | #aaa'
    )
    expect(readFileSync(output, 'utf8')).toContain(
      '| Eiendom light | --token-color-text-action | #007272 | #aaa |'
    )
  } finally {
    rmSync(temporaryRoot, { recursive: true, force: true })
  }
}
