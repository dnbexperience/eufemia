import https from 'node:https'
import { isTelemetryOptedOut } from '../mcp/telemetryOptOut.js'

/**
 * Anonymous, opt-out usage stats for `eufemia skills install|update|uninstall`.
 *
 * Only a closed vocabulary leaves the machine: the action, one of the known
 * skills folders (any other folder is sent as `custom`, never as a path) and
 * the Eufemia version. No machine, user or project identifier is sent.
 */

const ENDPOINT =
  'https://server.eufemia.dnb.no/analytics/collect-skill-installs'

const POST_TIMEOUT_MS = 1000

const NOTICE =
  'Eufemia collects anonymous skills install stats; disable with EUFEMIA_SKILLS_TELEMETRY=0 or DO_NOT_TRACK=1'

export type SkillInstallEvent = {
  action: 'install' | 'update' | 'uninstall'
  target: string
  eufemiaVersion: string
}

export type ReportSkillInstalls = (
  events: SkillInstallEvent[]
) => Promise<void>

type PostOptions = {
  method: 'POST'
  headers: Record<string, string>
  body: string
  signal: AbortSignal
}

type Post = (url: string, options: PostOptions) => Promise<unknown>

type ReportSkillInstallsOptions = {
  env?: NodeJS.ProcessEnv
  post?: Post
  notice?: (message: string) => void
}

// Not fetch: after a timeout, fetch keeps a connection that is still opening,
// and that keeps the command running for up to 10 more seconds.
const postWithHttps: Post = (url, { body, ...options }) =>
  new Promise((resolve, reject) => {
    const req = https.request(url, options, (res) => {
      res.resume()
      res.on('close', resolve)
    })
    req.on('error', reject)
    req.end(body)
  })

export async function reportSkillInstalls(
  events: SkillInstallEvent[],
  {
    env = process.env,
    post = postWithHttps,
    notice = console.error,
  }: ReportSkillInstallsOptions = {}
) {
  if (
    events.length === 0 ||
    isTelemetryOptedOut(env, 'EUFEMIA_SKILLS_TELEMETRY')
  ) {
    return
  }

  notice(NOTICE)

  try {
    await post(ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(events),
      signal: AbortSignal.timeout(POST_TIMEOUT_MS),
    })
  } catch {
    // Stats must never fail the command.
  }
}
