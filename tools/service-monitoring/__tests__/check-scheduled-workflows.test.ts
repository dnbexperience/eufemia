import { readFileSync, readdirSync } from 'node:fs'
import { expect, it, vi } from 'vitest'
import {
  checkScheduledWorkflows,
  scheduledWorkflows,
} from '../src/check-scheduled-workflows.ts'

const now = Date.parse('2026-11-27T08:00:00Z')
const success = {
  id: 123,
  status: 'completed',
  conclusion: 'success',
  created_at: '2026-11-27T06:30:00Z',
  run_started_at: '2026-11-27T06:30:00Z',
}
const socialImages = 'portal-og-images.yml'
const workflowUrl =
  'https://github.com/dnbexperience/eufemia/actions/workflows/'

function respond(overrides: Record<string, object[] | number> = {}) {
  return vi.fn<typeof fetch>(async (input) => {
    const file = String(input).split('/workflows/')[1].split('/')[0]
    const key =
      new URL(String(input)).searchParams.get('event') === 'push'
        ? file + ':push'
        : file
    const value = overrides[key] ?? [success]
    return typeof value === 'number'
      ? new Response('', { status: value })
      : Response.json({ workflow_runs: value })
  })
}

function check(request: typeof fetch, githubToken?: string) {
  return checkScheduledWorkflows({
    fetch: request,
    now,
    githubToken,
    sleep: async () => {},
  })
}

it('covers every scheduled workflow in the repository', () => {
  const directory = new URL('../../../.github/workflows/', import.meta.url)
  const files = readdirSync(directory).filter(
    (file) =>
      /\.ya?ml$/.test(file) &&
      /^ {2}schedule:/m.test(
        readFileSync(new URL(file, directory), 'utf8')
      )
  )
  expect(scheduledWorkflows.map(({ file }) => file).sort()).toEqual(
    files.sort()
  )
})

it('checks scheduled runs first', async () => {
  const request = respond()
  const report = await check(request)
  expect(report.status).toBe('healthy')
  expect(report.checks).toHaveLength(9)
  for (const [url, init] of request.mock.calls) {
    expect(new URL(String(url)).searchParams.toString()).toBe(
      'event=schedule&per_page=1'
    )
    expect(new Headers(init?.headers).has('Authorization')).toBe(false)
    expect(init?.redirect).toBe('error')
  }
  expect(request).toHaveBeenCalledTimes(9)
})

it.each(['dependency-audit.yml', 'codeql-analysis.yml'])(
  'recovers %s after a newer successful main push',
  async (file) => {
    const request = respond({
      [file]: [{ ...success, conclusion: 'failure' }],
      [file + ':push']: [
        {
          ...success,
          created_at: '2026-11-27T07:00:00Z',
          run_started_at: '2026-11-27T07:00:00Z',
        },
      ],
    })
    expect((await check(request)).status).toBe('healthy')
    expect(request.mock.calls.map(([url]) => String(url))).toContain(
      'https://api.github.com/repos/dnbexperience/eufemia/actions/workflows/' +
        file +
        '/runs?event=push&branch=main&status=completed&per_page=1'
    )
  }
)

it.each(['dependency-audit.yml', 'codeql-analysis.yml'])(
  'keeps a failed %s retry that started after the successful push',
  async (file) => {
    const report = await check(
      respond({
        [file]: [
          {
            ...success,
            conclusion: 'failure',
            run_started_at: '2026-11-27T07:30:00Z',
          },
        ],
        [file + ':push']: [
          {
            ...success,
            created_at: '2026-11-27T07:00:00Z',
            run_started_at: '2026-11-27T07:00:00Z',
          },
        ],
      })
    )
    expect(report.status).toBe('unhealthy')
    expect(report.checks.find(({ ok }) => !ok)?.detail).toContain(
      'Latest scheduled run concluded failure'
    )
  }
)

it.each([
  { runs: [] },
  {
    runs: [
      {
        ...success,
        created_at: '2026-11-27T05:00:00Z',
        run_started_at: '2026-11-27T07:00:00Z',
      },
    ],
  },
  { runs: [{ ...success }] },
  { runs: [{ ...success, created_at: 'invalid' }] },
  {
    runs: [
      {
        ...success,
        created_at: '2026-11-27T07:00:00Z',
        status: 'in_progress',
        conclusion: null,
      },
    ],
  },
  {
    runs: [
      {
        ...success,
        created_at: '2026-11-27T07:00:00Z',
        conclusion: 'failure',
      },
    ],
  },
])(
  'keeps the scheduled failure without a newer completed successful push: %j',
  async ({ runs }) => {
    const report = await check(
      respond({
        'dependency-audit.yml': [{ ...success, conclusion: 'failure' }],
        'dependency-audit.yml:push': runs,
      })
    )
    expect(report.status).toBe('unhealthy')
    expect(report.checks.find(({ ok }) => !ok)?.detail).toContain(
      'Latest scheduled run concluded failure'
    )
  }
)

it('still requires a recent scheduled run after a successful push', async () => {
  const report = await check(
    respond({
      'dependency-audit.yml': [
        {
          ...success,
          conclusion: 'failure',
          created_at: '2026-11-24T06:30:00Z',
          run_started_at: '2026-11-24T06:30:00Z',
        },
      ],
      'dependency-audit.yml:push': [success],
    })
  )
  expect(report.status).toBe('unhealthy')
  expect(report.checks.find(({ ok }) => !ok)?.detail).toContain(
    'No recent scheduled run within 48 hours'
  )
})

it('retries recovery requests and reports a GitHub error if recovery cannot be checked', async () => {
  const request = respond({
    'dependency-audit.yml': [{ ...success, conclusion: 'failure' }],
    'dependency-audit.yml:push': 503,
  })
  const report = await check(request)
  expect(
    request.mock.calls.filter(
      ([url]) => new URL(String(url)).searchParams.get('event') === 'push'
    )
  ).toHaveLength(3)
  expect(report.checks.filter(({ ok }) => ok)).toHaveLength(8)
  expect(report.checks.find(({ ok }) => !ok)?.detail).toContain(
    'HTTP 503 from GitHub'
  )
})

it('sends the optional read-only GitHub token', async () => {
  const request = respond()
  await check(request, 'github-token')
  expect(
    new Headers(request.mock.calls[0][1]?.headers).get('Authorization')
  ).toBe('Bearer github-token')
})

it.each([
  'failure',
  'timed_out',
  'cancelled',
  'action_required',
  'skipped',
  null,
])(
  'reports a %s scheduled run with its run link while checking the other workflows',
  async (conclusion) => {
    const request = respond({
      [socialImages]: [{ ...success, conclusion }],
    })
    const report = await check(request)
    expect(request).toHaveBeenCalledTimes(9)
    expect(report.status).toBe('unhealthy')
    expect(report.checks.filter(({ ok }) => !ok)).toEqual([
      {
        name: 'Portal social images',
        ok: false,
        detail: expect.stringContaining(
          'Latest scheduled run concluded ' +
            conclusion +
            ': https://github.com/dnbexperience/eufemia/actions/runs/123'
        ),
      },
    ])
  }
)

it.each([
  ['dependency-audit.yml', 48],
  [socialImages, 8 * 24],
  ['country-flags-sync.yml', 32 * 24],
])('uses the freshness window for %s', async (file, hours) => {
  const run = (age: number) => ({
    ...success,
    run_started_at: new Date(now - age * 3_600_000).toISOString(),
  })
  expect((await check(respond({ [file]: [run(hours)] }))).status).toBe(
    'healthy'
  )
  const report = await check(respond({ [file]: [run(hours + 1)] }))
  expect(report.status).toBe('unhealthy')
  expect(report.checks.find(({ ok }) => !ok)?.detail).toContain(
    'No recent scheduled run within ' + hours + ' hours'
  )
})

it.each([
  { runs: [] },
  { runs: [{ ...success, run_started_at: 'invalid' }] },
])('reports missing or invalid runs', async ({ runs }) => {
  const report = await check(respond({ [socialImages]: runs }))
  expect(report.status).toBe('unhealthy')
  expect(report.checks.find(({ ok }) => !ok)?.detail).toContain(
    workflowUrl + socialImages
  )
})

it('retries GitHub API failures without losing results for other workflows', async () => {
  const request = respond({ [socialImages]: 503 })
  const report = await check(request)
  expect(
    request.mock.calls.filter(([url]) =>
      String(url).includes(socialImages)
    )
  ).toHaveLength(3)
  expect(report.checks.filter(({ ok }) => ok)).toHaveLength(8)
  expect(report.checks.find(({ ok }) => !ok)?.detail).toContain(
    'HTTP 503 from GitHub'
  )
})

it('recovers when a retry succeeds', async () => {
  const request = respond()
  request.mockRejectedValueOnce(new TypeError('fetch failed'))
  expect((await check(request)).status).toBe('healthy')
})

it.each(['queued', 'in_progress'])(
  'keeps a %s scheduled run pending until it completes',
  async (status) => {
    const report = await check(
      respond({
        [socialImages]: [{ ...success, status, conclusion: null }],
      })
    )
    expect(report.status).toBe('pending')
    expect(report.checks.find(({ ok }) => !ok)).toEqual({
      name: 'Portal social images',
      ok: false,
      pending: true,
      detail:
        'Latest scheduled run is ' +
        status +
        ': https://github.com/dnbexperience/eufemia/actions/runs/123',
    })
  }
)

it('reports a stuck run once its freshness window expires', async () => {
  const report = await check(
    respond({
      [socialImages]: [
        {
          ...success,
          status: 'in_progress',
          conclusion: null,
          run_started_at: '2026-11-18T06:30:00Z',
        },
      ],
    })
  )
  expect(report.status).toBe('unhealthy')
  expect(report.checks.find(({ ok }) => !ok)?.pending).not.toBe(true)
})

const newWorkflow = 'visual-regression-transitional-brands.yml'

function respondWithoutRuns(workflow: object | number) {
  return vi.fn<typeof fetch>(async (input) => {
    const path = new URL(String(input)).pathname
    const file = path.split('/workflows/')[1].split('/')[0]
    if (file !== newWorkflow) {
      return Response.json({ workflow_runs: [success] })
    }
    if (path.endsWith('/runs')) {
      return Response.json({ workflow_runs: [] })
    }
    return typeof workflow === 'number'
      ? new Response('', { status: workflow })
      : Response.json(workflow)
  })
}

it('accepts a new workflow without a scheduled run yet', async () => {
  const report = await check(
    respondWithoutRuns({ created_at: '2026-11-25T08:00:00Z' })
  )
  expect(report.status).toBe('healthy')
  expect(
    report.checks.find(
      ({ name }) => name === 'Visual regression for transitional brands'
    )
  ).toEqual({
    name: 'Visual regression for transitional brands',
    ok: true,
    detail:
      workflowUrl + newWorkflow + ': Waiting for the first scheduled run',
  })
})

it.each([
  [
    'created before the freshness window',
    { created_at: '2026-11-18T08:00:00Z' },
  ],
  ['without a creation time', {}],
  ['when GitHub cannot read the workflow', 404],
])(
  'reports a workflow without a scheduled run %s',
  async (_, workflow) => {
    const report = await check(respondWithoutRuns(workflow))
    expect(report.status).toBe('unhealthy')
    expect(report.checks.filter(({ ok }) => !ok)).toEqual([
      {
        name: 'Visual regression for transitional brands',
        ok: false,
        detail:
          workflowUrl +
          newWorkflow +
          ': No recent scheduled run within 192 hours',
      },
    ])
  }
)

it('reports a workflow created after the check time', async () => {
  const report = await check(
    respondWithoutRuns({ created_at: '2026-11-27T09:00:00Z' })
  )
  expect(report.checks.find(({ ok }) => !ok)?.detail).toBe(
    workflowUrl +
      newWorkflow +
      ': No recent scheduled run within 192 hours'
  )
})

it('retries the workflow lookup before it waits for the first scheduled run', async () => {
  const request = respondWithoutRuns({
    created_at: '2026-11-25T08:00:00Z',
  })
  const respondWithWorkflow = request.getMockImplementation()!
  request.mockImplementation(async (input, init) =>
    String(input).endsWith('/' + newWorkflow) &&
    request.mock.calls.filter(([url]) =>
      String(url).endsWith('/' + newWorkflow)
    ).length === 1
      ? new Response('', { status: 503 })
      : respondWithWorkflow(input, init)
  )
  const report = await check(request)
  expect(report.status).toBe('healthy')
  expect(
    request.mock.calls.filter(([url]) =>
      String(url).endsWith('/' + newWorkflow)
    )
  ).toHaveLength(2)
})

it('reports a GitHub error when the workflow lookup keeps failing', async () => {
  const request = respondWithoutRuns(503)
  const report = await check(request)
  expect(
    request.mock.calls.filter(([url]) =>
      String(url).endsWith('/' + newWorkflow)
    )
  ).toHaveLength(3)
  expect(report.checks.filter(({ ok }) => !ok)).toEqual([
    {
      name: 'Visual regression for transitional brands',
      ok: false,
      detail: workflowUrl + newWorkflow + ': HTTP 503 from GitHub',
    },
  ])
})
