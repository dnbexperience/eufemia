import { services, serviceName } from './monitor.ts'
import type { Service } from './monitor.ts'
import type { NotificationState, Observation } from './notifications.ts'

const hour = 3600000
const oslo = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Europe/Oslo',
  weekday: 'short',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hourCycle: 'h23',
})

const utcOptions = {
  timeZone: 'UTC',
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
} as const
const utc = new Intl.DateTimeFormat('en-GB', utcOptions)
const utcWithSeconds = new Intl.DateTimeFormat('en-GB', {
  ...utcOptions,
  second: '2-digit',
})
const list = new Intl.ListFormat('en-GB')

// Small hourly buckets bound the shared DynamoDB item, including extra checks.
export type WeeklyState = {
  since: string
  hours: Record<
    string,
    Partial<Record<Service, [number, number, number, number]>>
  >
  sent?: string
  pending?: { at: string; text: string; details?: string; thread?: string }
}

export function recordWeeklyObservation(
  state: NotificationState,
  event: Extract<Observation, { kind: 'service' }>,
  incident: boolean
) {
  const at = Date.parse(event.report.checkedAt)
  const weekly = (state.weekly ??= {
    since: event.report.checkedAt,
    hours: {},
  })
  const bucket = Math.floor(at / hour)
  const newest = Math.max(bucket, ...Object.keys(weekly.hours).map(Number))
  if (bucket > newest - 24 * 15) {
    const sources = (weekly.hours[bucket] ??= {})
    const counts = (sources[event.service] ??= [0, 0, 0, 0])
    counts[{ healthy: 0, unhealthy: 1, pending: 2 }[event.report.status]]++
    counts[3] += Number(incident)
  }
  for (const key of Object.keys(weekly.hours)) {
    if (Number(key) <= newest - 24 * 15) {
      delete weekly.hours[key]
    }
  }
}

export function weeklyPeriod(at: string) {
  const end = Date.parse(at)
  const local = Object.fromEntries(
    oslo.formatToParts(end).map(({ type, value }) => [type, value])
  )
  if (
    local.weekday !== 'Mon' ||
    local.hour !== '09' ||
    local.minute !== '00' ||
    local.second !== '00'
  ) {
    throw new Error('Invalid weekly report time')
  }
  // The preceding Monday can have a different UTC offset.
  const previous = end - 7 * 24 * hour
  const previousHour = Number(
    oslo.formatToParts(previous).find(({ type }) => type === 'hour')?.value
  )
  return { start: previous + (9 - previousHour) * hour, end }
}

const descriptions: Partial<Record<Service, string>> = {
  CDN: 'Public assets',
  MCP: 'HTTP server',
  Analytics: 'API and dashboard',
  Tokens: 'Scheduled workflows',
}

const displayStatus = {
  unhealthy: { label: 'Unhealthy', icon: '🔴', order: 0 },
  pending: { label: 'Pending', icon: '🟡', order: 1 },
  stale: { label: 'Stale', icon: '🟡', order: 2 },
  missing: { label: 'No observations', icon: '⚪', order: 3 },
  healthy: { label: 'Healthy', icon: '🟢', order: 4 },
}

function quantity(count: number, unit: string) {
  return count + ' ' + unit + (count === 1 ? '' : 's')
}

export function weeklyReport(state: NotificationState, at: string) {
  const { start, end } = weeklyPeriod(at)
  const since = Math.max(start, Date.parse(state.weekly?.since ?? at))
  const firstHour = Math.ceil(since / hour)
  const expected = Math.max(0, end / hour - firstHour)
  const alarms = Object.values(state.alarms ?? {}).filter(
    ({ status }) => status === 'ALARM'
  ).length
  const rows = services
    .map((service) => {
      const source = state.sources[service]
      const counts = [0, 0, 0, 0]
      let observed = 0
      for (const [key, sources] of Object.entries(
        state.weekly?.hours ?? {}
      )) {
        const bucket = Number(key)
        const values = sources[service]
        if (
          values &&
          bucket >= Math.floor(since / hour) &&
          bucket < end / hour
        ) {
          values.forEach((value, index) => {
            counts[index] += value
          })
          if (bucket >= firstHour) {
            observed++
          }
        }
      }
      const status = !source
        ? 'missing'
        : end - Date.parse(source.at) >= 2 * hour
          ? 'stale'
          : source.status
      const display = displayStatus[status]
      const [healthy, failed, pending, incidents] = counts
      const missing = expected - observed
      return {
        name:
          service === 'Search' ? 'Portal search' : serviceName(service),
        description: descriptions[service],
        at: source?.at,
        status:
          source && status === 'stale'
            ? `Stale (last: ${source.status})`
            : display.label,
        icon: display.icon,
        order: display.order,
        healthy,
        failed,
        pending,
        incidents,
        observed,
        missing,
        routine:
          status === 'healthy' &&
          expected > 0 &&
          !missing &&
          !failed &&
          !pending &&
          !incidents,
      }
    })
    .sort((a, b) => a.order - b.order || b.incidents - a.incidents)
  const incidents = rows.reduce((total, row) => total + row.incidents, 0)
  const routine = rows.filter((row) => row.routine).map((row) => row.name)
  const summary = [
    `*Eufemia monitoring weekly report*\n${utc.format(since)} to ${utc.format(end)} UTC`,
    ...(since > start
      ? ['Partial week: weekly statistics started during this period.']
      : []),
    ...rows
      .filter((row) => !row.routine)
      .map((row) => {
        const highlights = [
          row.failed ? quantity(row.failed, 'failed observation') : '',
          row.pending ? quantity(row.pending, 'pending observation') : '',
          row.missing
            ? `${row.missing} of ${expected} hourly windows missing`
            : '',
          row.incidents ? quantity(row.incidents, 'new incident') : '',
        ].filter(Boolean)
        const heading = `\n${row.icon} *${row.name} · ${row.status}*`
        return highlights.length
          ? heading + '\n' + highlights.join(' · ')
          : heading
      }),
    ...(routine.length
      ? [
          `\n🟢 *${list.format(routine)} · Healthy*\nFull hourly coverage · No new incidents`,
        ]
      : []),
    `*${quantity(incidents, 'new incident')} this week*\n*${quantity(alarms, 'active monitor alarm')}*`,
    'Full breakdown in the thread ↓',
  ].join('\n\n')

  const details = [
    '*Weekly breakdown*',
    ...rows.map((row) =>
      [
        [`\n*${row.name}*`, row.description, row.status]
          .filter(Boolean)
          .join(' · '),
        `${quantity(row.healthy + row.failed + row.pending, 'observation')} · ${row.healthy} healthy, ${row.failed} failed, ${row.pending} pending`,
        `${row.observed}/${expected} hourly windows covered · ${quantity(row.incidents, 'new incident')}`,
        `Last observed: ${row.at ? utcWithSeconds.format(new Date(row.at)) + ' UTC' : 'none'}`,
      ].join('\n')
    ),
    'Observation counts include accepted smoke checks and retries. Coverage counts full UTC hours with an observation. Missing windows indicate monitoring gaps.',
    'AWS checks public endpoints. Internal network access is outside the scope of these checks. Report delivery confirms the Slack notification path worked at send time.',
  ].join('\n\n')

  return { text: summary, details }
}
