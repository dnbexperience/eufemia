import { appendFileSync } from 'node:fs'
import type { Check } from './report.ts'
import { daysUntilExpiry, tokenExpiryCheck } from './token-expiry.ts'

const TOKENS = ['GHE_DEPLOY_PAT', 'GHE_MONITORING_DEPLOY_PAT']
const ALERT_DAYS = [14, 7, 3, 1, 0]
const GHE_API = 'https://api.dnb.ghe.com'

// The release reads the Portal search cleanup runs with GHE_DEPLOY_PAT, so
// check that permission every day instead of only when a release runs.
const ACCESS_CHECKS: Record<
  string,
  { permission: string; repoVariable: string; path: string }[]
> = {
  GHE_DEPLOY_PAT: [
    {
      permission: 'Actions read',
      repoVariable: 'GHE_MCP_DEPLOY_REPO',
      path: 'actions/runs?per_page=1',
    },
  ],
}

function gheRequest(path: string, token: string) {
  return fetch(`${GHE_API}/${path}`, {
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28',
    },
    signal: AbortSignal.timeout(15_000),
    redirect: 'error',
  })
}

async function accessProblems(name: string, token: string) {
  const problems: { detail: string; gheUnavailable: boolean }[] = []
  for (const check of ACCESS_CHECKS[name] ?? []) {
    const repo = process.env[check.repoVariable] ?? ''
    if (!/^[\w.-]+\/[\w.-]+$/.test(repo)) {
      problems.push({
        detail: `${check.repoVariable} must be 'owner/repo'`,
        gheUnavailable: false,
      })
      continue
    }
    const status = await gheRequest(`repos/${repo}/${check.path}`, token)
      .then((response) => response.status)
      .catch(() => undefined)
    if (status === undefined || status >= 500) {
      problems.push({
        detail: `could not check ${check.permission} on ${repo} (${status ? `HTTP ${status}` : 'GHE could not be reached'})`,
        gheUnavailable: true,
      })
    } else if (status !== 200) {
      problems.push({
        detail: `needs ${check.permission} on ${repo} (HTTP ${status})`,
        gheUnavailable: false,
      })
    }
  }
  return problems
}

async function checkToken(
  name: string
): Promise<Check & { daysLeft?: number; gheUnavailable?: boolean }> {
  const token = process.env[name]
  if (!token) {
    return { name, ok: false, detail: 'secret is not set' }
  }

  try {
    const response = await gheRequest('rate_limit', token)
    if (response.status === 401) {
      return { name, ok: false, detail: 'expired or revoked' }
    }
    if (!response.ok) {
      return {
        name,
        ok: false,
        detail: `HTTP ${response.status} from GHE`,
        gheUnavailable: true,
      }
    }
    const now = Date.now()
    const expiry = tokenExpiryCheck(name, response.headers, now)
    const problems = await accessProblems(name, token)
    if (problems.length === 0) {
      return {
        ...expiry,
        daysLeft: daysUntilExpiry(response.headers, now),
      }
    }
    // A missing permission has no day count, so it alerts every day.
    return {
      name,
      ok: false,
      detail: [expiry.detail, ...problems.map((p) => p.detail)].join('; '),
      gheUnavailable: problems.every((p) => p.gheUnavailable),
    }
  } catch {
    return {
      name,
      ok: false,
      detail: 'GHE could not be reached',
      gheUnavailable: true,
    }
  }
}

async function main() {
  const checks = await Promise.all(TOKENS.map(checkToken))
  const summary =
    checks
      .map(
        (check) =>
          `${check.ok ? 'PASS' : 'FAIL'} ${check.name}: ${check.detail}`
      )
      .join('\n') + '\n'
  process.stdout.write(summary)
  if (process.env.GITHUB_STEP_SUMMARY) {
    appendFileSync(process.env.GITHUB_STEP_SUMMARY, summary)
  }

  const webhook = process.env.TOKEN_EXPIRY_WEBHOOK ?? ''
  if (!/^https:\/\/hooks\.slack\.com\/services\//.test(webhook)) {
    throw new Error(
      'TOKEN_EXPIRY_WEBHOOK must be a Slack incoming webhook URL'
    )
  }

  // Failures without a day count alert every day.
  const alerts = checks.filter(
    (check) =>
      !check.ok &&
      (check.daysLeft === undefined || ALERT_DAYS.includes(check.daysLeft))
  )
  if (alerts.length === 0) {
    return
  }

  // Request errors can contain the secret webhook URL.
  const response = await fetch(webhook, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      text: [
        'GHE access tokens need attention:',
        ...alerts.map((check) => `• ${check.name}: ${check.detail}`),
        ...(alerts.every((check) => check.gheUnavailable)
          ? []
          : [
              '1. Renew tokens or grant the missing permissions on internal GitHub: https://dnb.ghe.com/settings/personal-access-tokens',
              `2. Update the secrets of the ghe-deploy environment in the public repository: ${process.env.GITHUB_SERVER_URL}/${process.env.GITHUB_REPOSITORY}/settings/environments`,
            ]),
      ].join('\n'),
      unfurl_links: false,
    }),
    signal: AbortSignal.timeout(15_000),
    redirect: 'error',
  }).catch(() => undefined)
  if ((await response?.text()) !== 'ok') {
    throw new Error('Slack notification could not be delivered')
  }
}

main()
