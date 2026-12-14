import { readAkamaiBlockNote } from '../../monitoring/akamai-block.ts'
import { createProbe } from '../../monitoring/probe.ts'
import { buildReport } from '../../monitoring/report.ts'
import type { Check, CheckOptions } from '../../monitoring/report.ts'

const previewOrigin = 'https://pr-1.eufemia-e25.pages.dev'
const portalOrigin = 'https://eufemia.dnb.no'
const searchUrl = 'https://server.eufemia.dnb.no/portal-search/v1'
const actionsUrl = 'https://github.com/dnbexperience/eufemia/actions'
const actionsApi =
  'https://api.github.com/repos/dnbexperience/eufemia/actions'
const releaseWorkflow = '/workflows/release.yml'
const previewCheck = 'Portal search (preview)'
const productionCheck = 'Portal search (production)'
const publicationCheck = 'Portal search publication'
const indexDigest = /^[0-9a-f]{64}$/
const pagesCacheWindow = 15 * 60_000
const releaseWaitHours = 4

type Job = {
  id: number
  name: string
  status: string
  conclusion: string | null
  completed_at: string | null
  run_attempt: number
}
type Run = {
  id: number
  status: string
  conclusion: string | null
  run_attempt: number
  updated_at: string
}
type Options = CheckOptions & { githubToken?: string }

async function get(
  request: typeof fetch,
  url: string,
  headers?: HeadersInit,
  timeout = 10_000
) {
  const response = await request(url, {
    headers,
    redirect: 'error',
    signal: AbortSignal.timeout(timeout),
  })
  if (response.status !== 200) {
    const note = await readAkamaiBlockNote(response)
    throw new Error('HTTP ' + response.status + note)
  }
  return response
}

async function readText(
  response: Response,
  type: string,
  maxKiB: number,
  endTag?: string
) {
  if (response.headers.get('content-type')?.split(';')[0] !== type) {
    await response.body?.cancel()
    throw new Error('Expected ' + type + ' response')
  }
  const reader = response.body?.getReader()
  if (!reader) {
    throw new Error('Empty response')
  }
  const maxBytes = maxKiB * 1024
  const decoder = new TextDecoder()
  let body = ''
  let size = 0
  try {
    while (true) {
      const { done, value } = await reader.read()
      if (done) {
        break
      }
      body += decoder.decode(value.subarray(0, maxBytes - size), {
        stream: true,
      })
      if (endTag) {
        const end = body.indexOf(endTag)
        if (end !== -1) {
          return body.slice(0, end)
        }
      }
      size += value.length
      if (size > maxBytes) {
        throw new Error('Response exceeds ' + maxKiB + ' KiB')
      }
    }
  } finally {
    await reader.cancel()
  }
  if (endTag) {
    throw new Error('Incomplete Portal HTML head')
  }
  return body + decoder.decode()
}

function parseJson<T>(body: string, label: string): T {
  try {
    return JSON.parse(body)
  } catch {
    throw new Error('Invalid ' + label + ' JSON')
  }
}

function searchQuery(index: string) {
  return (
    searchUrl +
    '?' +
    new URLSearchParams({ q: 'keyboard shortcut', platform: 'web', index })
  )
}

async function verifySearch(
  request: typeof fetch,
  index: string,
  origin: string
) {
  const response = await get(
    request,
    searchQuery(index),
    { Origin: origin },
    8000
  )
  if (response.headers.get('access-control-allow-origin') !== origin) {
    await response.body?.cancel()
    throw new Error(
      'Expected ' +
        (index === 'latest' ? 'preview' : 'production') +
        ' CORS'
    )
  }
  const result = parseJson<{ index?: unknown; hits?: unknown } | null>(
    await readText(response, 'application/json', 256),
    'search response'
  )
  if (
    typeof result?.index !== 'string' ||
    !indexDigest.test(result.index)
  ) {
    throw new Error('Invalid search index digest')
  }
  if (index !== 'latest' && result.index !== index) {
    throw new Error('Search returned a different index digest')
  }
  const hit = Array.isArray(result.hits) ? result.hits[0] : undefined
  if (
    hit?.url !== '/web/components/search/#keyboard-shortcut' ||
    typeof hit.title !== 'string' ||
    !hit.title.trim() ||
    typeof hit.snippet !== 'string' ||
    !hit.snippet.trim()
  ) {
    throw new Error(
      'Expected the keyboard-shortcut result first with a title and snippet'
    )
  }
}

async function verifyProduction(request: typeof fetch) {
  const head = await readText(
    await get(request, portalOrigin + '/'),
    'text/html',
    256,
    '</head>'
  )
  const tag = head.match(
    /<meta\b[^<>]*\sname=["']portal-search-index["'][^<>]*>/i
  )?.[0]
  if (!tag) {
    return undefined
  }
  const index = tag.match(/\scontent=["']([^"']*)["']/i)?.[1]
  if (!index || !indexDigest.test(index)) {
    throw new Error('Invalid Portal search index metadata')
  }
  await verifySearch(request, index, portalOrigin)
  return index
}

function isId(id: number) {
  return Number.isSafeInteger(id) && id > 0
}

async function readRelease(request: typeof fetch, token?: string) {
  const headers = {
    Accept: 'application/vnd.github+json',
    ...(token ? { Authorization: 'Bearer ' + token } : {}),
  }
  async function github<T>(path: string) {
    const response = await get(request, actionsApi + path, headers)
    return parseJson<T>(
      await readText(response, 'application/json', 1024),
      'GitHub response'
    )
  }

  const runs = await github<{ workflow_runs: Run[] }>(
    releaseWorkflow + '/runs?branch=release&event=push&per_page=1'
  )
  if (!Array.isArray(runs?.workflow_runs)) {
    throw new Error('Invalid GitHub release runs')
  }
  const run = runs.workflow_runs[0]
  if (!run) {
    return undefined
  }
  if (
    !isId(run.id) ||
    !isId(run.run_attempt) ||
    typeof run.status !== 'string'
  ) {
    throw new Error('Invalid GitHub release run')
  }
  const url = actionsUrl + '/runs/' + run.id
  // A retry can rerun only failed jobs, leaving the publisher in a prior attempt.
  const data = await github<{ total_count: number; jobs: Job[] }>(
    '/runs/' + run.id + '/jobs?filter=all&per_page=100'
  )
  if (
    !Array.isArray(data?.jobs) ||
    data.total_count !== data.jobs.length
  ) {
    throw new Error('Incomplete release job list: ' + url)
  }
  const jobs = data.jobs
    .filter(
      (job) =>
        isId(job?.id) &&
        isId(job.run_attempt) &&
        job.run_attempt <= run.run_attempt
    )
    .sort((a, b) => b.run_attempt - a.run_attempt)
  return {
    run,
    url,
    publish: jobs.find(
      ({ name }) => name === 'Publish Portal search index'
    ),
    deploy: jobs.find(
      ({ name }) => name === 'Deploy portal to GitHub Pages'
    ),
  }
}

type Release = Awaited<ReturnType<typeof readRelease>>

function publicationStatus(release: Release, now: number, index?: string) {
  if (!release) {
    return {
      ok: false,
      pending: !index,
      detail: 'Waiting for a Portal release',
    }
  }
  const { publish, deploy, run, url } = release
  for (const [label, job] of [
    ['Search index publish job', publish],
    ['Pages deploy job', deploy],
  ] as const) {
    const jobUrl = job ? url + '/job/' + job.id : url
    if (
      run.status !== 'completed' &&
      (!job ||
        job.run_attempt < run.run_attempt ||
        job.status !== 'completed')
    ) {
      if (
        now - Date.parse(run.updated_at) >=
        releaseWaitHours * 3_600_000
      ) {
        return {
          ok: false,
          detail:
            'Release has not advanced for ' +
            releaseWaitHours +
            ' hours: ' +
            url,
        }
      }
      return {
        ok: false,
        pending: true,
        detail: label + ' in progress: ' + jobUrl,
      }
    }
    if (!job) {
      return {
        ok: false,
        pending: !publish && !index && run.conclusion === 'success',
        detail: label + ' missing from the latest release: ' + url,
      }
    }
    if (job.conclusion !== 'success') {
      const conclusion =
        typeof job.conclusion === 'string' &&
        /^[a-z_]+$/.test(job.conclusion)
          ? job.conclusion
          : 'with an unknown result'
      return {
        ok: false,
        detail: label + ' concluded ' + conclusion + ': ' + jobUrl,
      }
    }
  }
  return { ok: true, detail: url }
}

export async function checkPortalSearch(options: Options = {}) {
  const now = options.now ?? Date.now()
  const request = options.fetch ?? fetch
  const checks: Check[] = []
  const probe = createProbe(checks, options.sleep)

  const [, index, release] = await Promise.all([
    probe(
      previewCheck,
      () => verifySearch(request, 'latest', previewOrigin),
      searchQuery('latest')
    ),
    probe(
      productionCheck,
      () => verifyProduction(request),
      portalOrigin + '/'
    ),
    probe(
      publicationCheck,
      () => readRelease(request, options.githubToken),
      actionsUrl + releaseWorkflow
    ),
  ])

  const publication = checks.find(({ name }) => name === publicationCheck)!
  if (publication.ok) {
    Object.assign(publication, publicationStatus(release, now, index))
  }

  const production = checks.find(({ name }) => name === productionCheck)!
  if (production.ok && !index) {
    const deploy = release?.deploy
    if (
      release?.publish?.conclusion === 'success' &&
      deploy?.conclusion === 'success'
    ) {
      production.ok = false
      production.pending =
        now - Date.parse(deploy.completed_at ?? '') < pagesCacheWindow
      production.detail =
        'Live Portal is missing its search index digest: ' +
        release.url +
        '/job/' +
        deploy.id
    } else {
      Object.assign(production, {
        ok: false,
        pending: true,
        detail:
          'Waiting for the live Portal to advertise its search index digest',
      })
    }
  }

  return buildReport(checks, now)
}
