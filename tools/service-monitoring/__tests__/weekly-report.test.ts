import { expect, it, vi } from 'vitest'
import { processNotification } from '../src/notifications.ts'
import type { NotificationState } from '../src/notifications.ts'

function setup() {
  let stored: NotificationState = { sources: {} }
  const dependencies = {
    load: async () => structuredClone(stored),
    save: async (state: NotificationState) => {
      stored = structuredClone(state)
    },
    post: vi.fn(
      async (_text: string, _id: string, _thread?: string) => '123.001'
    ),
    update: vi.fn(async (_timestamp: string, _text: string) => {}),
  }
  return {
    state: () => stored,
    dependencies,
    run: (event: Parameters<typeof processNotification>[0]) =>
      processNotification(event, dependencies),
    observe: (
      at: string,
      status: 'healthy' | 'unhealthy' | 'pending' = 'healthy'
    ) =>
      processNotification(
        {
          kind: 'service',
          service: 'MCP',
          report: { status, checkedAt: at, checks: [] },
        },
        dependencies
      ),
  }
}
const weekly = (at = '2026-11-23T08:00:00Z') => ({
  kind: 'weekly' as const,
  at,
})

it('posts actual weekly results and missing hourly windows for every service, once', async () => {
  const test = setup()
  await test.observe('2026-11-16T08:11:00Z')
  await test.observe('2026-11-16T09:11:00Z', 'unhealthy')
  await test.observe('2026-11-16T09:12:00Z', 'unhealthy')
  await test.observe('2026-11-16T10:11:00Z', 'pending')
  await test.observe('2026-11-23T07:11:00Z')
  await test.run({
    kind: 'service',
    service: 'Search',
    report: {
      status: 'pending',
      checkedAt: '2026-11-23T07:29:00Z',
      checks: [],
    },
  })
  await test.run(weekly())
  const [summary, reply] = test.dependencies.post.mock.calls.slice(-2)
  expect(summary[0]).toContain(
    '*Eufemia monitoring weekly report*\n16 Nov 2026, 08:11 to 23 Nov 2026, 08:00 UTC'
  )
  expect(summary[0]).toContain(
    '\n\n\n🟡 *Portal search · Pending*\n1 pending observation · 166 of 167 hourly windows missing'
  )
  expect(summary[0]).toContain('\n\n\n🟢 *MCP · Healthy*\n')
  expect(summary[0].indexOf('*Portal search')).toBeLessThan(
    summary[0].indexOf('*MCP')
  )
  expect(summary[0]).toContain('*1 new incident this week*')
  expect(summary[0]).toContain('164 of 167 hourly windows missing')
  expect(summary[0]).toContain('Partial week')
  expect(reply[2]).toBe('123.001')
  expect(reply[1]).not.toBe(summary[1])
  const [text] = reply
  expect(text).toContain('*Weekly breakdown*\n\n\n')
  expect(text).toContain('\n\n\n*MCP* · HTTP server · Healthy\n')
  expect(text).toContain('\n\n\n*Portal search* · Pending\n')
  expect(text).toContain('5 observations · 2 healthy, 2 failed, 1 pending')
  expect(text).toContain('3/167 hourly windows covered · 1 new incident')
  expect(text).toContain('*CDN* · Public assets · No observations')
  expect(text).toContain(
    '*Analytics* · API and dashboard · No observations'
  )
  expect(text).toContain(
    '*GitHub workflows* · Scheduled workflows · No observations'
  )
  expect(test.state().sources.MCP?.checks).toBe(5)
  const posts = test.dependencies.post.mock.calls.length
  await test.run(weekly())
  await test.run(weekly('2026-11-16T08:00:00Z'))
  expect(test.dependencies.post).toHaveBeenCalledTimes(posts)
  await test.observe('2026-11-23T08:11:00Z')
  expect(test.dependencies.post).toHaveBeenCalledTimes(posts)
})

it.each(['healthy', 'unhealthy'] as const)(
  'preserves the last %s status when stale and reports active alarms',
  async (status) => {
    const test = setup()
    await test.observe('2026-11-16T08:11:00Z', status)
    await test.run({
      kind: 'alarm',
      name: 'missing-mcp',
      status: 'ALARM',
      at: '2026-11-23T07:00:00Z',
    })
    await test.run(weekly())
    const summary = test.dependencies.post.mock.calls.at(-2)?.[0]
    expect(summary).toContain('MCP · Stale (last: ' + status + ')')
    expect(summary).toContain('*1 active monitor alarm*')
  }
)

it('retries a frozen weekly reply without reposting the summary', async () => {
  const test = setup()
  await test.observe('2026-11-23T07:11:00Z')
  test.dependencies.post
    .mockResolvedValueOnce('456.001')
    .mockRejectedValueOnce(new Error('Slack unavailable'))
  await expect(test.run(weekly())).rejects.toThrow('Slack unavailable')
  const pending = test.dependencies.post.mock.calls.at(-1)
  expect(pending?.[2]).toBe('456.001')
  await test.observe('2026-11-23T08:11:00Z')
  const beforeRetry = test.dependencies.post.mock.calls.length
  await test.run(weekly())
  expect(test.dependencies.post.mock.calls.slice(beforeRetry)).toEqual([
    pending,
  ])
  const posts = test.dependencies.post.mock.calls.length
  await test.run(weekly())
  expect(test.dependencies.post).toHaveBeenCalledTimes(posts)
})

it('starts fresh weekly counts without resetting lifetime counts', async () => {
  const test = setup()
  await test.observe('2026-11-23T07:11:00Z')
  await test.run(weekly())
  await test.observe('2026-11-23T08:11:00Z')
  await test.run(weekly('2026-11-30T08:00:00Z'))
  expect(test.dependencies.post.mock.calls.at(-1)?.[0]).toContain(
    '1 observation · 1 healthy, 0 failed, 0 pending'
  )
  expect(test.dependencies.post.mock.calls.at(-1)?.[0]).toContain(
    '1/168 hourly windows covered · 0 new incidents'
  )
  expect(test.state().sources.MCP?.checks).toBe(2)
})

it('reuses the frozen summary if saving its Slack timestamp fails', async () => {
  const test = setup()
  await test.observe('2026-11-23T07:11:00Z')
  const originalSave = test.dependencies.save
  let saves = 0
  test.dependencies.save = async (state) => {
    if (++saves === 2) {
      throw new Error('DynamoDB unavailable')
    }
    await originalSave(state)
  }
  await expect(test.run(weekly())).rejects.toThrow('DynamoDB unavailable')
  const pending = test.dependencies.post.mock.calls.at(-1)
  expect(pending?.[2]).toBeUndefined()
  await test.run(weekly())
  expect(test.dependencies.post.mock.calls.at(-2)).toEqual(pending)
  expect(test.state().weekly?.pending).toBeUndefined()
})

it('does not count duplicate or stale observations and extra checks cannot hide hourly gaps', async () => {
  const test = setup()
  await test.observe('2026-11-23T06:00:00Z')
  await test.observe('2026-11-23T06:01:00Z')
  await test.observe('2026-11-23T06:01:00Z')
  await test.observe('2026-11-23T06:00:00Z', 'unhealthy')
  await test.run(weekly())
  const text = test.dependencies.post.mock.calls.at(-1)?.[0]
  expect(text).toContain('2 observations · 2 healthy, 0 failed, 0 pending')
  expect(text).toContain('1/2 hourly windows covered · 0 new incidents')
})

it.each([
  [
    '2027-03-29T07:00:00Z',
    '2027-03-22T08:00:00Z',
    '22 Mar 2027, 08:00',
    167,
  ],
  [
    '2026-10-26T08:00:00Z',
    '2026-10-19T07:00:00Z',
    '19 Oct 2026, 07:00',
    169,
  ],
])(
  'uses Monday 09:00 Oslo boundaries across daylight saving: %s',
  async (at, start, date, hours) => {
    const test = setup()
    await test.observe(new Date(Date.parse(start) - 3600000).toISOString())
    await test.run(weekly(at))
    const [summary, reply] = test.dependencies.post.mock.calls.slice(-2)
    expect(summary[0]).toContain(date)
    expect(reply[0]).toContain('0/' + hours + ' hourly windows covered')
  }
)

it('bounds retained hourly history and skips an undelivered old report next week', async () => {
  const test = setup()
  for (let hour = 0; hour < 24 * 20; hour++) {
    await test.observe(
      new Date(Date.UTC(2026, 10, 1) + hour * 3600000).toISOString()
    )
  }
  expect(Object.keys(test.state().weekly?.hours || {})).toHaveLength(
    24 * 15
  )
  test.dependencies.post.mockRejectedValueOnce(
    new Error('Slack unavailable')
  )
  await expect(test.run(weekly())).rejects.toThrow()
  await test.run(weekly('2026-11-30T08:00:00Z'))
  expect(test.dependencies.post.mock.calls.at(-2)?.[0]).toContain(
    '30 Nov 2026, 08:00 UTC'
  )
})

it('reports an empty first period honestly and rejects other delivery times', async () => {
  const test = setup()
  await expect(test.run(weekly('2026-11-24T08:00:00Z'))).rejects.toThrow()
  await test.run(weekly())
  const summary = test.dependencies.post.mock.calls.at(-2)?.[0]
  expect(summary).toContain('No observations')
  expect(summary).toContain('Partial week')
})
