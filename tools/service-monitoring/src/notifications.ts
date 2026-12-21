import { createHash } from 'node:crypto'
import type { Report } from '../../monitoring/report.ts'
import { serviceName } from './monitor.ts'
import type { Service } from './monitor.ts'
import { logFailure } from './diagnostics.ts'
import {
  recordWeeklyObservation,
  weeklyPeriod,
  weeklyReport,
} from './weekly-report.ts'
import type { WeeklyState } from './weekly-report.ts'

export type Observation =
  | { kind: 'service'; service: Service; report: Report }
  | {
      kind: 'alarm'
      name: string
      status: 'ALARM' | 'OK'
      at: string
      description?: string
    }
type Source = {
  at: string
  status: Report['status']
  checks: number
  incidents: number
  downtimeMs: number
  failedChecks?: string[]
  outage?: { started: string; thread?: string }
}
type Pending = {
  type: 'outage' | 'failure' | 'recovery'
  source: string
  id: string
  text: string
  thread?: string
}
export type NotificationState = {
  sources: Record<string, Source>
  history?: { source: string; started: string; recovered: string }[]
  alarms?: Record<string, { at: string; status: 'ALARM' | 'OK' }>
  summary?: string
  pending?: Pending
  weekly?: WeeklyState
}
type Dependencies = {
  load: () => Promise<NotificationState>
  save: (state: NotificationState) => Promise<void>
  post: (text: string, id: string, thread?: string) => Promise<string>
  update: (timestamp: string, text: string) => Promise<void>
  aws?: { region: string; logGroups: Record<string, string> }
}

// CDN check details already name the failing asset URLs.
const serviceUrls: Partial<Record<Service, string>> = {
  MCP: 'https://server.eufemia.dnb.no/healthz',
  Search: 'https://eufemia.dnb.no/',
  Analytics: 'https://dashboard.eufemia.dnb.no/',
  Tokens: 'https://github.com/dnbexperience/eufemia/actions',
}

// Check details can quote response bodies, so Slack control sequences are escaped.
function escapeSlack(text: string) {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
}

function slackLink(url: string, label: string) {
  return `<${url}|${escapeSlack(label)}>`
}

function linkLines(event: Observation, aws: Dependencies['aws']) {
  const url = event.kind === 'service' && serviceUrls[event.service]
  const lines = url ? ['Service: ' + url] : []
  if (!aws) {
    return lines
  }
  const cloudWatch = `https://${aws.region}.console.aws.amazon.com/cloudwatch/home?region=${aws.region}#`
  if (event.kind === 'alarm') {
    const alarm = encodeURIComponent(event.name)
    lines.push(
      'Alarm: ' +
        slackLink(`${cloudWatch}alarmsV2:alarm/${alarm}`, event.name)
    )
  } else if (aws.logGroups[event.service]) {
    const logGroup = encodeURIComponent(
      aws.logGroups[event.service]
    ).replace(/%/g, '$25')
    lines.push(
      'Monitor logs: ' +
        slackLink(
          `${cloudWatch}logsV2:log-groups/log-group/${logGroup}`,
          'CloudWatch'
        )
    )
  }
  return lines
}

function messageId(value: string) {
  const hash = createHash('sha256').update(value).digest('hex')
  return [
    hash.slice(0, 8),
    hash.slice(8, 12),
    '4' + hash.slice(13, 16),
    '8' + hash.slice(17, 20),
    hash.slice(20, 32),
  ].join('-')
}

export function summaryText(state: NotificationState) {
  const rows = Object.entries(state.sources).sort(([a], [b]) =>
    a.localeCompare(b)
  )
  const latest = state.history?.at(-1)
  return [
    '*Eufemia monitoring overview*',
    ...rows.map(([name, source]) => {
      const duration =
        source.downtimeMs +
        (source.outage
          ? Math.max(
              0,
              Date.parse(source.at) - Date.parse(source.outage.started)
            )
          : 0)
      const runs =
        name === 'Monitoring'
          ? ''
          : ', ' + source.checks + ' observed checks'
      return (
        serviceName(name) +
        ': ' +
        source.status +
        runs +
        ', ' +
        source.incidents +
        ' incidents, ' +
        Math.round(duration / 60000) +
        ' minutes observed incident time. Last observation: ' +
        source.at
      )
    }),
    ...(latest
      ? [
          'Recent recovery: ' +
            serviceName(latest.source) +
            ', ' +
            latest.started +
            ' to ' +
            latest.recovered,
        ]
      : []),
    'Observed incident time runs from the first failed check to the first healthy check. Hourly sampling cannot measure exact downtime. Freshness and monitor failures are not necessarily service outages.',
    'Counts begin when this summary is initialized. Missing checks are reported separately as monitoring incidents.',
  ].join('\n')
}

// The notifier Lambda has reserved concurrency 1, serializing this shared state.
export async function processNotification(
  event: Observation | { kind: 'weekly'; at: string },
  dependencies: Dependencies
) {
  const state = await dependencies.load()
  async function deliver() {
    const pending = state.pending
    if (!pending) {
      return
    }
    const timestamp = await dependencies.post(
      pending.text,
      pending.id,
      pending.thread
    )
    const source = state.sources[pending.source]
    if (pending.type === 'outage' && source?.outage) {
      source.outage.thread = timestamp
    } else if (pending.type === 'recovery' && source) {
      if (source.outage) {
        source.downtimeMs += Math.max(
          0,
          Date.parse(source.at) - Date.parse(source.outage.started)
        )
        state.history ??= []
        state.history.push({
          source: pending.source,
          started: source.outage.started,
          recovered: source.at,
        })
        state.history = state.history.slice(-50)
      }
      delete source.outage
    }
    delete state.pending
    await dependencies.save(state)
  }
  await deliver()
  if (event.kind === 'weekly') {
    const { end } = weeklyPeriod(event.at)
    const weekly = (state.weekly ??= { since: event.at, hours: {} })
    if (weekly.sent && Date.parse(weekly.sent) >= end) {
      return
    }
    if (weekly.pending && Date.parse(weekly.pending.at) > end) {
      return
    }
    if (!weekly.pending || Date.parse(weekly.pending.at) < end) {
      weekly.pending = { at: event.at, ...weeklyReport(state, event.at) }
      await dependencies.save(state)
    }
    const pending = weekly.pending
    const key = 'eufemia-monitoring-weekly:' + end
    if (pending.details) {
      if (!pending.thread) {
        pending.thread = await dependencies.post(
          pending.text,
          messageId(key)
        )
        await dependencies.save(state)
      }
      await dependencies.post(
        pending.details,
        messageId(key + ':details'),
        pending.thread
      )
    } else {
      // Reports already pending before the format changed are a single post.
      await dependencies.post(pending.text, messageId(key))
    }
    weekly.sent = event.at
    delete weekly.pending
    await dependencies.save(state)
    return
  }

  const name = event.kind === 'service' ? event.service : 'Monitoring'
  const at = event.kind === 'service' ? event.report.checkedAt : event.at
  const previous = state.sources[name]
  let status: Report['status']
  let accept: boolean
  if (event.kind === 'alarm') {
    state.alarms ??= {}
    const old = state.alarms[event.name]
    accept = !old || Date.parse(at) > Date.parse(old.at)
    if (accept) {
      state.alarms[event.name] = { at, status: event.status }
    }
    status = Object.values(state.alarms).some(
      (alarm) => alarm.status === 'ALARM'
    )
      ? 'unhealthy'
      : 'healthy'
  } else {
    accept = !previous || Date.parse(at) > Date.parse(previous.at)
    status = event.report.status
  }
  if (accept) {
    const trackFailedChecks = name === 'Tokens' || name === 'Search'
    const incident = status === 'unhealthy' && !previous?.outage
    const source: Source = previous ?? {
      at,
      status,
      checks: 0,
      incidents: 0,
      downtimeMs: 0,
    }
    // Different alarms may arrive out of order. Preserve the newest group time.
    source.at =
      !previous || Date.parse(at) > Date.parse(previous.at)
        ? at
        : previous.at
    source.status =
      status === 'pending' && source.outage ? 'unhealthy' : status
    if (event.kind === 'service') {
      source.checks++
    }
    state.sources[name] = source
    const failures =
      event.kind === 'service'
        ? event.report.checks.filter(
            (check) => !check.ok && !check.pending
          )
        : []
    const newFailures = failures.filter(
      (check) => !source.failedChecks?.includes(check.name)
    )
    if (status === 'unhealthy' && !source.outage) {
      source.outage = { started: source.at }
      source.incidents++
      const checks =
        event.kind === 'service'
          ? failures.map(
              (check) =>
                '• ' + escapeSlack(check.name + ': ' + check.detail)
            )
          : [
              escapeSlack(
                event.description || 'Monitor-health alarm active.'
              ),
            ]
      state.pending = {
        type: 'outage',
        source: name,
        id: messageId(name + ':' + source.outage.started + ':outage'),
        text: [
          'Eufemia ' + serviceName(name) + ' incident detected.',
          ...checks,
          'First observed: ' + source.outage.started,
          ...linkLines(event, dependencies.aws),
        ].join('\n'),
      }
    } else if (
      trackFailedChecks &&
      status === 'unhealthy' &&
      source.outage?.thread &&
      newFailures.length
    ) {
      state.pending = {
        type: 'failure',
        source: name,
        thread: source.outage.thread,
        id: messageId(name + ':' + source.at + ':failure'),
        text: [
          name === 'Tokens'
            ? 'Additional GitHub workflow failures detected.'
            : 'Additional Portal search checks failed.',
          ...newFailures.map(
            (check) => '• ' + escapeSlack(check.name + ': ' + check.detail)
          ),
        ].join('\n'),
      }
    } else if (status === 'healthy' && source.outage) {
      if (!source.outage.thread) {
        throw new Error('Incident thread is not recorded')
      }
      const duration = Math.max(
        0,
        Date.parse(source.at) - Date.parse(source.outage.started)
      )
      state.pending = {
        type: 'recovery',
        source: name,
        thread: source.outage.thread,
        id: messageId(name + ':' + source.outage.started + ':recovery'),
        text: [
          'Eufemia ' + serviceName(name) + ' recovered.',
          'Observed incident window: ' +
            Math.round(duration / 60000) +
            ' minutes.',
          'Healthy at: ' + source.at,
        ].join('\n'),
      }
    }
    if (event.kind === 'service') {
      if (trackFailedChecks) {
        source.failedChecks = event.report.checks
          .filter(
            (check) =>
              !check.ok &&
              (!check.pending || source.failedChecks?.includes(check.name))
          )
          .map((check) => check.name)
      }
      recordWeeklyObservation(state, event, incident)
    }
    await dependencies.save(state)
    await deliver()
  }
  // The overview must not interrupt incident delivery or create replacement posts.
  try {
    if (!state.summary) {
      state.summary = await dependencies.post(
        summaryText(state),
        messageId('eufemia-monitoring-summary')
      )
      await dependencies.save(state)
    } else {
      await dependencies.update(state.summary, summaryText(state))
    }
  } catch (error) {
    logFailure('notifications', 'summary update', error)
  }
}
