/**
 * Scripts test
 *
 */

import fs from 'fs-extra'
import { makeReleaseVersion } from '../makeReleaseVersion'
import * as child_process from 'child_process'
import { simpleGit } from 'simple-git'
import type { SimpleGit } from 'simple-git'
import * as getNextReleaseVersion from '../../../postbuild/getNextReleaseVersion'
import { log } from '../../../lib'

jest.mock('simple-git')
const mockSimpleGit = jest.mocked(simpleGit)

function mockBranchName(branchName: string, tags: Array<string> = []) {
  mockSimpleGit.mockReturnValue({
    branch: jest.fn().mockResolvedValue({ current: branchName }),
    tags: jest.fn().mockResolvedValue({ all: tags }),
  } as unknown as SimpleGit)
}

jest.mock('../../../postbuild/getNextReleaseVersion', () => {
  return {
    ...jest.requireActual('../../../postbuild/getNextReleaseVersion'),
    getNextReleaseVersion: jest.fn(),
  }
})

jest.mock('fs-extra', () => {
  const actual = jest.requireActual('fs-extra')
  const actualFs = (
    'default' in actual ? actual.default : actual
  ) as typeof fs
  const mockedFs = {
    ...actualFs,
    readFile: jest.fn(async (file) => {
      if (String(file).endsWith('BuildInfoData.js')) {
        return [
          "export const version = '__VERSION__'",
          "export const sha = '__SHA__'",
          "export const buildDate = '__BUILD_DATE__'",
          '',
        ].join('\n')
      }

      if (String(file).endsWith('BuildInfoData.cjs')) {
        return [
          "exports.version = '__VERSION__'",
          "exports.sha = '__SHA__'",
          "exports.buildDate = '__BUILD_DATE__'",
          '',
        ].join('\n')
      }

      if (String(file).endsWith('scopes.scss')) {
        return "--eufemia-version: '__VERSION__';\n"
      }

      return actualFs.readFile(file, 'utf-8')
    }),
    writeFile: jest.fn(),
  }

  return {
    ...actual,
    ...mockedFs,
    default: mockedFs,
  }
})

jest.mock('repo-utils', () => {
  return {
    ...jest.requireActual('repo-utils'),
    isCI: true,
  }
})

jest.mock('child_process', () => ({
  execSync: jest.fn(() => {
    return {
      toString: jest.fn(() => {
        return 'something'
      }),
    }
  }),
}))

beforeEach(() => {
  jest.spyOn(log, 'succeed').mockImplementation(jest.fn())
})
afterEach(() => {
  jest.clearAllMocks()

  // Drops a queued implementation that a non-release branch did not consume
  jest.mocked(getNextReleaseVersion.getNextReleaseVersion).mockReset()
})

describe('makeReleaseVersion', () => {
  it('should log success', async () => {
    mockBranchName('release')
    jest
      .spyOn(getNextReleaseVersion, 'getNextReleaseVersion')
      .mockImplementationOnce(async () => '123456789')

    await makeReleaseVersion()

    expect(log.succeed).toHaveBeenCalledTimes(2)
    expect(log.succeed).toHaveBeenNthCalledWith(
      1,
      'Success on write version to CSS and JS sources: 123456789'
    )
    expect(log.succeed).toHaveBeenNthCalledWith(
      2,
      'Success on write to scope-hash.txt with scope hash: eufemia-scope--123456789'
    )
  })

  it('should only run when on release branches', async () => {
    mockBranchName('release')
    jest
      .spyOn(getNextReleaseVersion, 'getNextReleaseVersion')
      .mockImplementationOnce(async () => '123456789')

    await makeReleaseVersion()

    expect(fs.writeFile).toHaveBeenCalledTimes(4)
  })

  it('should run on any branch', async () => {
    mockBranchName('some-branch')
    jest
      .spyOn(getNextReleaseVersion, 'getNextReleaseVersion')
      .mockImplementationOnce(async () => '123456789')

    await makeReleaseVersion()

    expect(fs.writeFile).toHaveBeenCalledTimes(4)

    // JS
    expect(fs.writeFile).toHaveBeenNthCalledWith(
      1,
      expect.stringContaining('src/shared/build-info/BuildInfoData.js'),
      expect.stringContaining(`some-branch`)
    )

    // CJS
    expect(fs.writeFile).toHaveBeenNthCalledWith(
      2,
      expect.stringContaining('src/shared/build-info/BuildInfoData.cjs'),
      expect.stringContaining(`some-branch`)
    )

    // CSS
    expect(fs.writeFile).toHaveBeenNthCalledWith(
      3,
      expect.stringContaining('src/style/core/scopes.scss'),
      expect.stringContaining(`--eufemia-version: 'some-branch';`)
    )
  })

  it('write version in file', async () => {
    mockBranchName('release')
    jest
      .spyOn(getNextReleaseVersion, 'getNextReleaseVersion')
      .mockImplementationOnce(async () => '123456789')

    await makeReleaseVersion()

    expect(fs.writeFile).toHaveBeenCalledTimes(4)

    // JS
    expect(fs.writeFile).toHaveBeenNthCalledWith(
      1,
      expect.stringContaining('src/shared/build-info/BuildInfoData.js'),
      expect.stringContaining(`123456789`)
    )
    expect(fs.writeFile).toHaveBeenNthCalledWith(
      1,
      expect.stringContaining('src/shared/build-info/BuildInfoData.js'),
      expect.stringContaining(`export const version = '123456789'`)
    )

    // CJS
    expect(fs.writeFile).toHaveBeenNthCalledWith(
      2,
      expect.stringContaining('src/shared/build-info/BuildInfoData.cjs'),
      expect.stringContaining(`123456789`)
    )
    expect(fs.writeFile).toHaveBeenNthCalledWith(
      2,
      expect.stringContaining('src/shared/build-info/BuildInfoData.cjs'),
      expect.stringContaining(`exports.version = '123456789'`)
    )

    // CSS
    expect(fs.writeFile).toHaveBeenNthCalledWith(
      3,
      expect.stringContaining('src/style/core/scopes.scss'),
      expect.stringContaining(`--eufemia-version: '123456789';`)
    )
  })

  it('writes the version on a maintenance branch, not the branch name', async () => {
    mockBranchName('10.x', ['v10.104.2', 'v10.104.1'])
    jest
      .spyOn(getNextReleaseVersion, 'getNextReleaseVersion')
      .mockImplementationOnce(async () => '10.104.3')

    await makeReleaseVersion()

    expect(fs.writeFile).toHaveBeenNthCalledWith(
      1,
      expect.stringContaining('src/shared/build-info/BuildInfoData.js'),
      expect.stringContaining(`export const version = '10.104.3'`)
    )
    expect(fs.writeFile).toHaveBeenNthCalledWith(
      3,
      expect.stringContaining('src/style/core/scopes.scss'),
      expect.stringContaining(`--eufemia-version: '10.104.3';`)
    )
  })

  it('writes the released version when nothing warrants a new one', async () => {
    mockBranchName('release', ['v11.12.0', 'v11.11.0'])
    jest
      .spyOn(getNextReleaseVersion, 'getNextReleaseVersion')
      .mockImplementationOnce(async () => null)

    await makeReleaseVersion()

    // Only tags reachable from HEAD count, so a maintenance branch cannot
    // pick up another line's version
    expect(mockSimpleGit().tags).toHaveBeenCalledWith([
      '--merged',
      'HEAD',
      '--sort=-version:refname',
    ])

    expect(fs.writeFile).toHaveBeenCalledTimes(4)

    // JS
    expect(fs.writeFile).toHaveBeenNthCalledWith(
      1,
      expect.stringContaining('src/shared/build-info/BuildInfoData.js'),
      expect.stringContaining(`export const version = '11.12.0'`)
    )

    // CJS
    expect(fs.writeFile).toHaveBeenNthCalledWith(
      2,
      expect.stringContaining('src/shared/build-info/BuildInfoData.cjs'),
      expect.stringContaining(`exports.version = '11.12.0'`)
    )

    // CSS
    expect(fs.writeFile).toHaveBeenNthCalledWith(
      3,
      expect.stringContaining('src/style/core/scopes.scss'),
      expect.stringContaining(`--eufemia-version: '11.12.0';`)
    )
  })

  it('keeps the last stable version when the newest reachable tag is a prerelease', async () => {
    // git ranks a prerelease above its own stable, so it has to be skipped
    mockBranchName('release', ['v11.12.0-beta.1', 'v11.12.0', 'v11.11.0'])
    jest
      .spyOn(getNextReleaseVersion, 'getNextReleaseVersion')
      .mockImplementationOnce(async () => null)

    await makeReleaseVersion()

    expect(fs.writeFile).toHaveBeenNthCalledWith(
      1,
      expect.stringContaining('src/shared/build-info/BuildInfoData.js'),
      expect.stringContaining(`export const version = '11.12.0'`)
    )
  })

  it('keeps the prerelease of its own channel on a prerelease branch', async () => {
    // The newest stable is not the version a prerelease build already has
    mockBranchName('beta', [
      'v11.13.0-beta.2',
      'v11.13.0-beta.1',
      'v11.12.0',
      'v11.12.0-alpha.1',
    ])
    jest
      .spyOn(getNextReleaseVersion, 'getNextReleaseVersion')
      .mockImplementationOnce(async () => null)

    await makeReleaseVersion()

    expect(fs.writeFile).toHaveBeenNthCalledWith(
      1,
      expect.stringContaining('src/shared/build-info/BuildInfoData.js'),
      expect.stringContaining(`export const version = '11.13.0-beta.2'`)
    )
  })

  it('falls back to the stable tag on a prerelease branch that has not released', async () => {
    mockBranchName('beta', ['v11.12.0', 'v11.11.0'])
    jest
      .spyOn(getNextReleaseVersion, 'getNextReleaseVersion')
      .mockImplementationOnce(async () => null)

    await makeReleaseVersion()

    expect(fs.writeFile).toHaveBeenNthCalledWith(
      1,
      expect.stringContaining('src/shared/build-info/BuildInfoData.js'),
      expect.stringContaining(`export const version = '11.12.0'`)
    )
  })

  it('skips the legacy channel-suffixed tags', async () => {
    // The legacy channel-suffixed tags are not versions to stamp
    mockBranchName('beta', ['v3.19.0-beta.1@beta', 'v3.18.0'])
    jest
      .spyOn(getNextReleaseVersion, 'getNextReleaseVersion')
      .mockImplementationOnce(async () => null)

    await makeReleaseVersion()

    expect(fs.writeFile).toHaveBeenNthCalledWith(
      1,
      expect.stringContaining('src/shared/build-info/BuildInfoData.js'),
      expect.stringContaining(`export const version = '3.18.0'`)
    )
  })

  it('write branch in file', async () => {
    mockBranchName('some-branch')
    jest
      .spyOn(getNextReleaseVersion, 'getNextReleaseVersion')
      .mockImplementationOnce(async () => null)

    await makeReleaseVersion()

    expect(fs.writeFile).toHaveBeenCalledTimes(4)

    // JS
    expect(fs.writeFile).toHaveBeenNthCalledWith(
      1,
      expect.stringContaining('src/shared/build-info/BuildInfoData.js'),
      expect.stringContaining(`some-branch`)
    )

    // CJS
    expect(fs.writeFile).toHaveBeenNthCalledWith(
      2,
      expect.stringContaining('src/shared/build-info/BuildInfoData.cjs'),
      expect.stringContaining(`some-branch`)
    )

    // CSS
    expect(fs.writeFile).toHaveBeenNthCalledWith(
      3,
      expect.stringContaining('src/style/core/scopes.scss'),
      expect.stringContaining(`--eufemia-version: 'some-branch';`)
    )
  })

  it('write sha in file', async () => {
    mockBranchName('release')
    jest
      .spyOn(child_process, 'execSync')
      .mockReturnValueOnce('test-sha' as any)

    await makeReleaseVersion()

    expect(fs.writeFile).toHaveBeenCalledTimes(4)

    // JS
    expect(fs.writeFile).toHaveBeenNthCalledWith(
      1,
      expect.stringContaining('src/shared/build-info/BuildInfoData.js'),
      expect.stringContaining(`test-sha`)
    )
    expect(fs.writeFile).toHaveBeenNthCalledWith(
      1,
      expect.stringContaining('src/shared/build-info/BuildInfoData.js'),
      expect.stringContaining(`export const sha = 'test-sha'`)
    )

    // CJS
    expect(fs.writeFile).toHaveBeenNthCalledWith(
      2,
      expect.stringContaining('src/shared/build-info/BuildInfoData.cjs'),
      expect.stringContaining(`test-sha`)
    )
    expect(fs.writeFile).toHaveBeenNthCalledWith(
      2,
      expect.stringContaining('src/shared/build-info/BuildInfoData.cjs'),
      expect.stringContaining(`exports.sha = 'test-sha'`)
    )

    // CSS
    expect(fs.writeFile).toHaveBeenNthCalledWith(
      3,
      expect.stringContaining('src/style/core/scopes.scss'),
      expect.not.stringContaining(`test-sha`)
    )
  })

  it('write buildDate (ISO) in BuildInfoData files', async () => {
    const beforeCall = Date.now()
    mockBranchName('release')
    jest
      .spyOn(getNextReleaseVersion, 'getNextReleaseVersion')
      .mockImplementationOnce(async () => '1.0.0')

    await makeReleaseVersion()

    const afterCall = Date.now()

    const jsCall = (fs.writeFile as unknown as jest.Mock).mock.calls.find(
      (call) =>
        call[0].includes('BuildInfoData.js') &&
        call[1].includes('buildDate')
    )
    expect(jsCall).toBeDefined()
    const jsContent = jsCall[1]
    const buildDateMatch = jsContent.match(/buildDate = '([^']+)'/)
    expect(buildDateMatch).toBeDefined()
    const buildDate = buildDateMatch[1]
    expect(buildDate).not.toBe('__BUILD_DATE__')
    const buildDateMs = new Date(buildDate).getTime()
    expect(buildDateMs).toBeGreaterThanOrEqual(beforeCall - 1000)
    expect(buildDateMs).toBeLessThanOrEqual(afterCall + 1000)

    const cjsCall = (fs.writeFile as unknown as jest.Mock).mock.calls.find(
      (call) =>
        call[0].includes('BuildInfoData.cjs') &&
        call[1].includes('buildDate')
    )
    expect(cjsCall).toBeDefined()
    expect(cjsCall[1]).toContain(`exports.buildDate = '${buildDate}'`)
  })
})
