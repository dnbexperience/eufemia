import {
  checkLockfileAge,
  findAddedVersions,
  getLockedNpmVersions,
  getRegistryUrl,
  readAgeGate,
} from '../checkLockfileAge.mjs'

const entry = (
  descriptor: string,
  resolution: string,
  version: string
) => `
"${descriptor}":
  version: ${version}
  resolution: "${resolution}"
  languageName: node
  linkType: hard
`

const baseLockfile = [
  entry('glob@npm:14.0.6', 'glob@npm:14.0.6', '14.0.6'),
  entry('@scope/pkg@npm:^1.0.0', '@scope/pkg@npm:1.2.0', '1.2.0'),
].join('')

const headLockfile = [
  entry('glob@npm:14.0.7', 'glob@npm:14.0.7', '14.0.7'),
  entry('@scope/pkg@npm:^1.0.0', '@scope/pkg@npm:1.2.0', '1.2.0'),
  entry('@scope/other@npm:^2.0.0', '@scope/other@npm:2.0.1', '2.0.1'),
  entry(
    'pkg@patch:pkg@npm%3A1.0.0#~/.yarn/patches/pkg.patch',
    'pkg@patch:pkg@npm%3A1.0.0#~/.yarn/patches/pkg.patch::version=1.0.0&hash=abc',
    '1.0.0'
  ),
  entry(
    '@dnb/eufemia@workspace:packages/dnb-eufemia',
    '@dnb/eufemia@workspace:packages/dnb-eufemia',
    '0.0.0-use.local'
  ),
].join('')

const day = 24 * 60 * 60 * 1000
const now = Date.parse('2026-12-01T12:00:00.000Z')
const publishTimes: Record<string, string> = {
  'glob@14.0.6': '2026-11-12T12:02:26.469Z',
  'glob@14.0.7': '2026-11-29T19:20:31.377Z',
  '@scope/other@2.0.1': '2026-10-01T00:00:00.000Z',
}
const getPublishTime = async (name: string, version: string) =>
  publishTimes[`${name}@${version}`]

describe('getLockedNpmVersions', () => {
  it('lists the npm packages of a lockfile, without patches and workspaces', () => {
    expect([...getLockedNpmVersions(headLockfile)]).toEqual([
      'glob@14.0.7',
      '@scope/pkg@1.2.0',
      '@scope/other@2.0.1',
    ])
  })
})

describe('findAddedVersions', () => {
  it('returns the npm versions that are only in the new lockfile', () => {
    expect(findAddedVersions({ baseLockfile, headLockfile })).toEqual([
      'glob@14.0.7',
      '@scope/other@2.0.1',
    ])
  })
})

describe('getRegistryUrl', () => {
  it('encodes every slash of the package name', () => {
    expect(getRegistryUrl('glob')).toBe('https://registry.npmjs.org/glob')
    expect(getRegistryUrl('@scope/pkg')).toBe(
      'https://registry.npmjs.org/@scope%2Fpkg'
    )
    expect(getRegistryUrl('@scope/pkg/extra')).toBe(
      'https://registry.npmjs.org/@scope%2Fpkg%2Fextra'
    )
  })
})

describe('readAgeGate', () => {
  it.each([
    ['npmMinimalAgeGate: 3d', 3 * day],
    ['npmMinimalAgeGate: 72h', 3 * day],
    ['npmMinimalAgeGate: 1w', 7 * day],
    ['npmMinimalAgeGate: 4320', 3 * day],
    ['npmMinimalAgeGate: "3d"', 3 * day],
  ])('reads %s', (yarnrc, ms) => {
    expect(readAgeGate(`enableScripts: false\n${yarnrc}\n`).ms).toBe(ms)
  })

  it('returns no gate when it is not configured', () => {
    expect(readAgeGate('enableScripts: false\n')).toEqual({
      value: null,
      ms: 0,
    })
  })

  it('fails on a value it cannot read', () => {
    expect(() => readAgeGate('npmMinimalAgeGate: soon\n')).toThrow(
      'Could not read npmMinimalAgeGate'
    )
  })
})

describe('checkLockfileAge', () => {
  const options = {
    baseLockfile,
    headLockfile,
    gateMs: 3 * day,
    now,
    getPublishTime,
  }

  it('reports added versions that are younger than the gate', async () => {
    expect(await checkLockfileAge({ ...options, accepted: {} })).toEqual({
      checked: 2,
      tooNew: [
        {
          key: 'glob@14.0.7',
          publishedAt: '2026-11-29T19:20:31.377Z',
          allowedFrom: '2026-12-02T19:20:31.377Z',
        },
      ],
      stale: [],
    })
  })

  it('passes once the gate has cleared', async () => {
    const result = await checkLockfileAge({
      ...options,
      now: Date.parse('2026-12-02T19:20:31.377Z'),
      accepted: {},
    })
    expect(result.tooNew).toEqual([])
  })

  it('does not report accepted versions', async () => {
    const result = await checkLockfileAge({
      ...options,
      accepted: { 'glob@14.0.7': '@owner: reason. https://example.com' },
    })
    expect(result).toEqual({ checked: 2, tooNew: [], stale: [] })
  })

  it('reports accepted versions that are no longer needed', async () => {
    const result = await checkLockfileAge({
      ...options,
      accepted: {
        '@scope/other@2.0.1': '@owner: older than the gate',
        'left-pad@1.0.0': '@owner: not in the lockfile',
      },
    })
    expect(result.stale).toEqual(['@scope/other@2.0.1', 'left-pad@1.0.0'])
  })

  it('fails when the publish time is unknown', async () => {
    await expect(
      checkLockfileAge({
        ...options,
        accepted: {},
        getPublishTime: async () => undefined,
      })
    ).rejects.toThrow('Could not find when glob@14.0.7 was published')
  })
})
