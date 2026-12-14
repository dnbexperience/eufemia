import { expect, it, vi } from 'vitest'
import { checkPortalSearch } from '../src/check-portal-search.ts'

const previewOrigin = 'https://pr-1.eufemia-e25.pages.dev'
const portalOrigin = 'https://eufemia.dnb.no'
const searchUrl = 'https://server.eufemia.dnb.no/portal-search/v1'
const github = 'https://api.github.com/repos/dnbexperience/eufemia/actions'
const runsUrl = github + '/workflows/release.yml/runs'
const jobsUrl = github + '/runs/42/jobs'
const pinned = 'a'.repeat(64)
const latest = 'b'.repeat(64)
const now = Date.parse('2026-12-14T12:00:00Z')
const hit = {
  url: '/web/components/search/#keyboard-shortcut',
  title: 'Keyboard shortcut',
  snippet: 'Set shortcut to enable Cmd+K on Mac.',
}
const publish = {
  name: 'Publish Portal search index',
  id: 43,
  run_attempt: 1,
  status: 'completed',
  conclusion: 'success',
}
const deploy = {
  name: 'Deploy portal to GitHub Pages',
  id: 44,
  run_attempt: 1,
  status: 'completed',
  conclusion: 'success',
  completed_at: '2026-12-14T11:30:00Z',
}

function searchResponse(
  index = latest,
  allowedOrigin = previewOrigin,
  hits: unknown = [hit]
) {
  return Response.json(
    { index, hits },
    { headers: { 'access-control-allow-origin': allowedOrigin } }
  )
}

function portalPage(
  tag = '<meta name="portal-search-index" content="' + pinned + '">'
) {
  return new Response(
    '<html><head>' + tag + '</head><body></body></html>',
    {
      headers: { 'content-type': 'text/html; charset=utf-8' },
    }
  )
}

type Job = typeof publish & { completed_at?: string }
function setup({
  portal = portalPage,
  preview = () => searchResponse(),
  production = () => searchResponse(pinned, portalOrigin),
  run = {
    id: 42,
    run_attempt: 1,
    status: 'completed',
    conclusion: 'success',
  },
  jobs = [publish, deploy] as Job[],
  githubToken,
  githubError,
}: {
  portal?: () => Response
  preview?: () => Response
  production?: () => Response
  run?: {
    id: number
    status: string
    run_attempt: number
    conclusion: string | null
    updated_at?: string
  }
  jobs?: Job[]
  githubToken?: string
  githubError?: number
} = {}) {
  const request = vi.fn<typeof fetch>(async (input) => {
    const url = new URL(String(input))
    if (url.href === portalOrigin + '/') {
      return portal()
    }
    if (url.origin + url.pathname === searchUrl) {
      return url.searchParams.get('index') === 'latest'
        ? preview()
        : production()
    }
    if (url.origin + url.pathname === runsUrl) {
      return githubError
        ? new Response(null, { status: githubError })
        : Response.json({ workflow_runs: [run] })
    }
    if (url.origin + url.pathname === jobsUrl) {
      return Response.json({ total_count: jobs.length, jobs })
    }
    throw new Error('Unexpected request: ' + input)
  })
  return {
    request,
    run: () =>
      checkPortalSearch({
        fetch: request,
        now,
        sleep: vi.fn(),
        githubToken,
      }),
  }
}

it('checks the live Portal digest and latest preview index independently with the right CORS', async () => {
  const test = setup({ githubToken: 'test-token' })
  const report = await test.run()
  expect(report.status).toBe('healthy')
  expect(report.checks.map(({ name }) => name)).toEqual([
    'Portal search (preview)',
    'Portal search (production)',
    'Portal search publication',
  ])
  const search = test.request.mock.calls.filter(([url]) =>
    String(url).startsWith(searchUrl + '?')
  )
  expect(
    search.map(([input, options]) => ({
      ...Object.fromEntries(new URL(String(input)).searchParams),
      origin: new Headers(options?.headers).get('origin'),
    }))
  ).toEqual([
    {
      q: 'keyboard shortcut',
      platform: 'web',
      index: 'latest',
      origin: previewOrigin,
    },
    {
      q: 'keyboard shortcut',
      platform: 'web',
      index: pinned,
      origin: portalOrigin,
    },
  ])
  for (const [url, options] of test.request.mock.calls) {
    expect(new Headers(options?.headers).get('authorization')).toBe(
      new URL(String(url)).origin === 'https://api.github.com'
        ? 'Bearer test-token'
        : null
    )
  }
  expect(test.request).toHaveBeenCalledWith(
    expect.stringContaining(
      '/workflows/release.yml/runs?branch=release&event=push&per_page=1'
    ),
    expect.anything()
  )
})

it.each([
  ['HTTP 503', () => new Response(null, { status: 503 })],
  [
    'HTTP 403 (blocked by Akamai, reference 18.2fa10017.1794824490.61a27a1)',
    () =>
      new Response(
        'Reference&#32;&#35;18&#46;2fa10017&#46;1794824490&#46;61a27a1',
        { status: 403, headers: { Server: 'AkamaiGHost' } }
      ),
  ],
  ['Expected preview CORS', () => searchResponse(latest, portalOrigin)],
  ['Invalid search index digest', () => searchResponse('latest')],
  [
    'Expected the keyboard-shortcut result first with a title and snippet',
    () => searchResponse(latest, previewOrigin, [null, hit]),
  ],
  [
    'Expected the keyboard-shortcut result first with a title and snippet',
    () =>
      searchResponse(latest, previewOrigin, [{ ...hit, snippet: ' ' }]),
  ],
  [
    'Invalid search response JSON',
    () =>
      new Response('{"private-data":', {
        headers: {
          'content-type': 'application/json',
          'access-control-allow-origin': previewOrigin,
        },
      }),
  ],
  [
    'Response exceeds 256 KiB',
    () =>
      searchResponse(latest, previewOrigin, [
        { ...hit, snippet: 'a'.repeat(256 * 1024) },
      ]),
  ],
])('reports preview failure %s after retries', async (detail, preview) => {
  const test = setup({ preview })
  const report = await test.run()
  expect(report.status).toBe('unhealthy')
  expect(report.checks.filter(({ ok }) => !ok)).toEqual([
    expect.objectContaining({
      name: 'Portal search (preview)',
      detail: expect.stringContaining(detail),
    }),
  ])
  expect(
    test.request.mock.calls.filter(
      ([url]) =>
        new URL(String(url)).searchParams.get('index') === 'latest'
    )
  ).toHaveLength(3)
  expect(JSON.stringify(report)).not.toContain('private-data')
})

it.each([
  [
    'Search returned a different index digest',
    () => searchResponse(latest, portalOrigin),
  ],
  [
    'Expected production CORS',
    () => searchResponse(pinned, previewOrigin),
  ],
])(
  'reports %s for the production search request',
  async (detail, production) => {
    const report = await setup({ production }).run()
    expect(report.status).toBe('unhealthy')
    expect(report.checks).toContainEqual(
      expect.objectContaining({
        name: 'Portal search (production)',
        ok: false,
        detail: expect.stringContaining(detail),
      })
    )
  }
)

it('waits for the first AWS-backed Portal release without opening an incident', async () => {
  const report = await setup({
    portal: () => portalPage(''),
    jobs: [deploy],
  }).run()
  expect(report.status).toBe('pending')
  expect(
    report.checks.filter(({ pending }) => pending).map(({ name }) => name)
  ).toEqual(['Portal search (production)', 'Portal search publication'])
})

it.each([
  ['still propagating', '2026-12-14T11:55:00Z', 'pending'],
  ['past the Pages cache window', deploy.completed_at, 'unhealthy'],
])(
  'handles missing production metadata when the deployment is %s',
  async (_label, completed_at, status) => {
    const report = await setup({
      portal: () => portalPage(''),
      jobs: [publish, { ...deploy, completed_at }],
    }).run()
    expect(report.status).toBe(status)
    expect(report.checks).toContainEqual(
      expect.objectContaining({
        name: 'Portal search (production)',
        ok: false,
        detail: expect.stringContaining(
          'https://github.com/dnbexperience/eufemia/actions/runs/42/job/44'
        ),
      })
    )
  }
)

it.each([
  [
    'Invalid Portal search index metadata',
    () => portalPage('<meta name="portal-search-index" content="latest">'),
  ],
  ['Response exceeds 256 KiB', () => portalPage('x'.repeat(256 * 1024))],
])(
  'reports %s without sending an invalid index request',
  async (detail, portal) => {
    const test = setup({ portal })
    const report = await test.run()
    expect(report.checks).toContainEqual(
      expect.objectContaining({
        name: 'Portal search (production)',
        ok: false,
        detail: expect.stringContaining(detail),
      })
    )
    expect(
      test.request.mock.calls.filter(([url]) =>
        String(url).includes('index=')
      )
    ).toHaveLength(1)
  }
)

it.each(['failure', 'timed_out', 'cancelled', 'skipped'])(
  'alerts on a publication job that concluded %s even while both indexes work',
  async (conclusion) => {
    const report = await setup({
      jobs: [{ ...publish, conclusion }],
    }).run()
    expect(report.status).toBe('unhealthy')
    expect(report.checks.filter(({ ok }) => !ok)).toEqual([
      {
        name: 'Portal search publication',
        ok: false,
        detail:
          'Search index publish job concluded ' +
          conclusion +
          ': https://github.com/dnbexperience/eufemia/actions/runs/42/job/43',
      },
    ])
  }
)

it('alerts when Pages fails to deploy a release with a published search index', async () => {
  const report = await setup({
    jobs: [publish, { ...deploy, conclusion: 'failure' }],
  }).run()
  expect(report.status).toBe('unhealthy')
  expect(report.checks.filter(({ ok }) => !ok)).toEqual([
    {
      name: 'Portal search publication',
      ok: false,
      detail:
        'Pages deploy job concluded failure: https://github.com/dnbexperience/eufemia/actions/runs/42/job/44',
    },
  ])
})

it('alerts when a completed release failed before publishing its first search index', async () => {
  const report = await setup({
    portal: () => portalPage(''),
    run: {
      id: 42,
      run_attempt: 1,
      status: 'completed',
      conclusion: 'cancelled',
    },
    jobs: [],
  }).run()
  expect(report.status).toBe('unhealthy')
  expect(report.checks).toContainEqual({
    name: 'Portal search publication',
    ok: false,
    pending: false,
    detail:
      'Search index publish job missing from the latest release: https://github.com/dnbexperience/eufemia/actions/runs/42',
  })
})

it.each([
  ['2026-12-14T11:50:00Z', 'pending'],
  ['2026-12-14T07:59:00Z', 'unhealthy'],
])(
  'checks how long a queued release has waited since %s',
  async (updated_at, status) => {
    const report = await setup({
      run: {
        id: 42,
        run_attempt: 1,
        status: 'queued',
        conclusion: null,
        updated_at,
      },
      jobs: [],
    }).run()
    expect(report.status).toBe(status)
    expect(report.checks).toContainEqual(
      expect.objectContaining({
        name: 'Portal search publication',
        ok: false,
        ...(status === 'unhealthy'
          ? {
              detail:
                'Release has not advanced for 4 hours: https://github.com/dnbexperience/eufemia/actions/runs/42',
            }
          : { pending: true }),
      })
    )
  }
)

it.each([
  ['in_progress', [publish, deploy], 'pending'],
  [
    'in_progress',
    [{ ...publish, run_attempt: 2, conclusion: 'failure' }],
    'unhealthy',
  ],
  ['completed', [publish, deploy], 'healthy'],
  [
    'completed',
    [
      { ...publish, conclusion: 'failure' },
      { ...publish, run_attempt: 2, id: 45 },
      { ...deploy, run_attempt: 2 },
    ],
    'healthy',
  ],
] as const)(
  'handles publication results across attempts when the latest release is %s',
  async (status, jobs, expected) => {
    const report = await setup({
      run: { id: 42, run_attempt: 2, status, conclusion: null },
      jobs: [...jobs],
    }).run()
    expect(report.status).toBe(expected)
  }
)

it('reports GitHub request failures without skipping either search query', async () => {
  const report = await setup({ githubError: 403 }).run()
  expect(report.status).toBe('unhealthy')
  expect(report.checks.filter(({ ok }) => !ok)).toEqual([
    expect.objectContaining({
      name: 'Portal search publication',
      detail: expect.stringContaining('HTTP 403'),
    }),
  ])
})
