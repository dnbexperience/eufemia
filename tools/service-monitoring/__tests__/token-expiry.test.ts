import { execFile } from 'node:child_process'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import { promisify } from 'node:util'
import { expect, it } from 'vitest'
import {
  daysUntilExpiry,
  tokenExpiryCheck,
} from '../../monitoring/token-expiry.ts'

const now = Date.parse('2026-10-23T06:23:00Z')

function expiringIn(days: number) {
  const expiry = new Date(now + days * 86_400_000 + 3_600_000)
  return new Headers({
    'GitHub-Authentication-Token-Expiration': expiry
      .toISOString()
      .replace('T', ' ')
      .replace(/\.\d+Z$/, ' UTC'),
  })
}

it.each([
  [30, true],
  [15, true],
  [14, false],
  [7, false],
  [1, false],
  [0, false],
])('%i days before expiry is ok: %s', (days, ok) => {
  expect(tokenExpiryCheck('TOKEN', expiringIn(days), now).ok).toBe(ok)
})

it.each([
  [14, 'expires in 14 days (2026-11-06)'],
  [1, 'expires in 1 day (2026-10-24)'],
  [0, 'expires today (2026-10-23)'],
])('describes %i days before expiry', (days, detail) => {
  expect(
    tokenExpiryCheck('GHE token expiry', expiringIn(days), now)
  ).toEqual({ name: 'GHE token expiry', ok: false, detail })
})

it('is ok when no expiry date is reported', () => {
  expect(tokenExpiryCheck('TOKEN', new Headers(), now)).toEqual({
    name: 'TOKEN',
    ok: true,
    detail: 'no expiry date reported',
  })
})

it('fails on an unreadable expiry date', () => {
  const headers = new Headers({
    'GitHub-Authentication-Token-Expiration': 'soon',
  })

  expect(tokenExpiryCheck('TOKEN', headers, now)).toEqual({
    name: 'TOKEN',
    ok: false,
    detail: 'unreadable expiry date',
  })
})

it('counts whole days until expiry', () => {
  expect(daysUntilExpiry(expiringIn(7), now)).toBe(7)
  expect(daysUntilExpiry(expiringIn(0), now)).toBe(0)
  expect(daysUntilExpiry(new Headers(), now)).toBeUndefined()
})

it('counts UTC calendar days, so the run time does not change the count', () => {
  const expiresAt = new Headers({
    'GitHub-Authentication-Token-Expiration': '2026-10-26 06:30:00 UTC',
  })

  expect(
    daysUntilExpiry(expiresAt, Date.parse('2026-10-23T06:25:00Z'))
  ).toBe(3)
  expect(
    daysUntilExpiry(expiresAt, Date.parse('2026-10-23T06:36:00Z'))
  ).toBe(3)
  expect(
    tokenExpiryCheck(
      'TOKEN',
      expiresAt,
      Date.parse('2026-10-25T06:36:00Z')
    ).detail
  ).toBe('expires in 1 day (2026-10-26)')
})

async function runAlert(env: Record<string, string>) {
  const root = await mkdtemp(path.join(os.tmpdir(), 'token-expiry-cli-'))
  try {
    const preload = path.join(root, 'fixture.mjs')
    await writeFile(
      preload,
      `
      globalThis.fetch = async (input, options) => {
        const url = new URL(input)
        if (url.hostname === 'hooks.slack.com') {
          if (process.env.SLACK_UNREACHABLE) throw new TypeError('fetch failed: ' + url)
          process.stdout.write('SLACK ' + JSON.parse(options.body).text + '\\n')
          return new Response(process.env.SLACK_REPLY ?? 'ok')
        }
        if (url.hostname !== 'api.dnb.ghe.com') throw new Error('Unexpected request')
        const auth = new Headers(options.headers).get('Authorization')
        if (url.pathname !== '/rate_limit') {
          process.stdout.write('GHE ' + url.pathname + url.search + '\\n')
          if (auth === 'Bearer no-actions') return new Response('{}', { status: 403 })
          if (auth === 'Bearer no-repo') return new Response('{}', { status: 404 })
          if (auth === 'Bearer actions-unavailable') return new Response('{}', { status: 502 })
          return new Response('{"total_count":1,"workflow_runs":[]}')
        }
        if (auth === 'Bearer expired') return new Response('{}', { status: 401 })
        if (auth === 'Bearer unavailable') return new Response('{}', { status: 503 })
        if (auth === 'Bearer unreachable') throw new TypeError('fetch failed')
        const days = Number(auth.match(/^Bearer days-(\\d+)$/)?.[1] ?? 30)
        const today = Math.floor(Date.now() / 86400000) * 86400000
        const expiry = new Date(today + days * 86400000 + 12 * 3600000)
        return new Response('{}', { headers: {
          'GitHub-Authentication-Token-Expiration': expiry.toISOString().replace('T', ' ').replace(/\\.\\d+Z$/, ' UTC'),
        } })
      }
    `
    )
    return await promisify(execFile)(
      process.execPath,
      [
        '--disable-warning=MODULE_TYPELESS_PACKAGE_JSON',
        '--import',
        preload,
        path.resolve(
          import.meta.dirname,
          '../../monitoring/alert-token-expiry.ts'
        ),
      ],
      {
        env: {
          GITHUB_REPOSITORY: 'dnbexperience/eufemia',
          GITHUB_SERVER_URL: 'https://github.com',
          GHE_MCP_DEPLOY_REPO: 'eufemia/eufemia-mcp',
          ...env,
        },
      }
    )
  } finally {
    await rm(root, { recursive: true, force: true })
  }
}

const webhook = 'https://hooks.slack.com/services/T/B/X'

it('posts one Slack message for expired and missing tokens', async () => {
  const { stdout } = await runAlert({
    GHE_DEPLOY_PAT: 'expired',
    TOKEN_EXPIRY_WEBHOOK: webhook,
  })

  expect(stdout).toContain(
    [
      'SLACK GHE access tokens need attention:',
      '• GHE_DEPLOY_PAT: expired or revoked',
      '• GHE_MONITORING_DEPLOY_PAT: secret is not set',
      '1. Renew tokens or grant the missing permissions on internal GitHub: https://dnb.ghe.com/settings/personal-access-tokens',
      '2. Update the secrets of the ghe-deploy environment in the public repository: https://github.com/dnbexperience/eufemia/settings/environments',
    ].join('\n')
  )
})

it('leaves out the token management links when only GHE is unavailable', async () => {
  const { stdout } = await runAlert({
    GHE_DEPLOY_PAT: 'unavailable',
    GHE_MONITORING_DEPLOY_PAT: 'unreachable',
    TOKEN_EXPIRY_WEBHOOK: webhook,
  })

  expect(stdout).toContain(
    [
      'SLACK GHE access tokens need attention:',
      '• GHE_DEPLOY_PAT: HTTP 503 from GHE',
      '• GHE_MONITORING_DEPLOY_PAT: GHE could not be reached',
    ].join('\n') + '\n'
  )
  expect(stdout).not.toContain('Update Actions secrets')
  expect(stdout).not.toContain('Renew tokens')
})

it('stays quiet while both tokens are far from expiry', async () => {
  const { stdout } = await runAlert({
    GHE_DEPLOY_PAT: 'valid',
    GHE_MONITORING_DEPLOY_PAT: 'valid',
    TOKEN_EXPIRY_WEBHOOK: webhook,
  })

  expect(stdout).toMatch(/PASS GHE_DEPLOY_PAT: expires in 30 days/)
  expect(stdout).not.toContain('SLACK')
})

it('checks that GHE_DEPLOY_PAT can read Actions on the MCP deploy repository', async () => {
  const { stdout } = await runAlert({
    GHE_DEPLOY_PAT: 'valid',
    GHE_MONITORING_DEPLOY_PAT: 'valid',
    TOKEN_EXPIRY_WEBHOOK: webhook,
  })

  expect(stdout).toContain(
    'GHE /repos/eufemia/eufemia-mcp/actions/runs?per_page=1\n'
  )
  expect(stdout.match(/^GHE /gm)).toHaveLength(1)
  expect(stdout).not.toContain('SLACK')
})

it.each([
  ['no-actions', 'needs Actions read on eufemia/eufemia-mcp (HTTP 403)'],
  ['no-repo', 'needs Actions read on eufemia/eufemia-mcp (HTTP 404)'],
])(
  'alerts every day when the %s token cannot read Actions',
  async (token, problem) => {
    const { stdout } = await runAlert({
      GHE_DEPLOY_PAT: token,
      GHE_MONITORING_DEPLOY_PAT: 'valid',
      TOKEN_EXPIRY_WEBHOOK: webhook,
    })

    expect(stdout).toMatch(/^FAIL GHE_DEPLOY_PAT: expires in 30 days \(/m)
    expect(stdout).toContain(`; ${problem}\n`)
    expect(stdout).toContain(
      [
        'SLACK GHE access tokens need attention:',
        `• GHE_DEPLOY_PAT: expires in 30 days`,
      ].join('\n')
    )
    expect(stdout).toContain(`; ${problem}\n1. Renew tokens or grant`)
  }
)

it('leaves out the token management links when the Actions check cannot reach GHE', async () => {
  const { stdout } = await runAlert({
    GHE_DEPLOY_PAT: 'actions-unavailable',
    GHE_MONITORING_DEPLOY_PAT: 'valid',
    TOKEN_EXPIRY_WEBHOOK: webhook,
  })

  expect(stdout).toContain(
    '; could not check Actions read on eufemia/eufemia-mcp (HTTP 502)\n'
  )
  expect(stdout).toContain('SLACK GHE access tokens need attention:')
  expect(stdout).not.toContain('Renew tokens')
})

it('fails when the MCP deploy repository variable is missing', async () => {
  const { stdout } = await runAlert({
    GHE_DEPLOY_PAT: 'valid',
    GHE_MONITORING_DEPLOY_PAT: 'valid',
    GHE_MCP_DEPLOY_REPO: '',
    TOKEN_EXPIRY_WEBHOOK: webhook,
  })

  expect(stdout).toMatch(
    /^FAIL GHE_DEPLOY_PAT: .+; GHE_MCP_DEPLOY_REPO must be 'owner\/repo'$/m
  )
  expect(stdout).not.toMatch(/^GHE /m)
  expect(stdout).toContain('SLACK')
})

it.each([
  [14, true],
  [13, false],
  [7, true],
  [3, true],
  [2, false],
  [1, true],
  [0, true],
])('%i days before expiry posts to Slack: %s', async (days, posts) => {
  const { stdout } = await runAlert({
    GHE_DEPLOY_PAT: `days-${days}`,
    GHE_MONITORING_DEPLOY_PAT: 'valid',
    TOKEN_EXPIRY_WEBHOOK: webhook,
  })

  expect(stdout).toContain('FAIL GHE_DEPLOY_PAT: expires')
  expect(stdout.includes('SLACK')).toBe(posts)
  expect(
    stdout.includes(
      '1. Renew tokens or grant the missing permissions on internal GitHub: https://dnb.ghe.com/settings/personal-access-tokens'
    )
  ).toBe(posts)
})

it('fails on every run when no webhook is set', async () => {
  await expect(
    runAlert({
      GHE_DEPLOY_PAT: 'valid',
      GHE_MONITORING_DEPLOY_PAT: 'valid',
    })
  ).rejects.toMatchObject({
    code: 1,
    stderr: expect.stringContaining(
      'TOKEN_EXPIRY_WEBHOOK must be a Slack incoming webhook URL'
    ),
  })
})

it.each([
  ['rejects the message', { SLACK_REPLY: 'invalid_token' }],
  ['cannot be reached', { SLACK_UNREACHABLE: 'true' }],
])('fails without the webhook URL when Slack %s', async (_, slack) => {
  const run = runAlert({
    GHE_DEPLOY_PAT: 'expired',
    GHE_MONITORING_DEPLOY_PAT: 'valid',
    TOKEN_EXPIRY_WEBHOOK: webhook,
    ...slack,
  })

  await expect(run).rejects.toMatchObject({
    code: 1,
    stderr: expect.stringContaining(
      'Slack notification could not be delivered'
    ),
  })
  await expect(run).rejects.toMatchObject({
    stderr: expect.not.stringContaining(webhook),
  })
})
