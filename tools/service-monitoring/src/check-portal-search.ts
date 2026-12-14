import { createProbe } from '../../monitoring/probe.ts'
import { buildReport } from '../../monitoring/report.ts'
import type { Check, CheckOptions } from '../../monitoring/report.ts'

const origin = 'https://pr-1.eufemia-e25.pages.dev'
const endpoint = new URL('https://server.eufemia.dnb.no/portal-search/v1')
endpoint.search = new URLSearchParams({
  q: 'keyboard shortcut',
  platform: 'web',
  index: 'latest',
}).toString()

export async function checkPortalSearch(options: CheckOptions = {}) {
  const now = options.now ?? Date.now()
  const request = options.fetch ?? fetch
  const checks: Check[] = []
  const probe = createProbe(checks, options.sleep)

  await probe(
    'Portal search',
    async () => {
      const response = await request(endpoint, {
        headers: { Origin: origin },
        redirect: 'error',
        signal: AbortSignal.timeout(10_000),
      })
      if (response.status !== 200) {
        await response.body?.cancel()
        throw new Error('HTTP ' + response.status)
      }
      if (response.headers.get('access-control-allow-origin') !== origin) {
        await response.body?.cancel()
        throw new Error('Expected preview CORS')
      }
      if (
        response.headers.get('content-type')?.split(';')[0] !==
        'application/json'
      ) {
        await response.body?.cancel()
        throw new Error('Expected JSON response')
      }
      const reader = response.body?.getReader()
      if (!reader) {
        throw new Error('Empty response')
      }
      const chunks: Uint8Array[] = []
      let size = 0
      try {
        while (true) {
          const { done, value } = await reader.read()
          if (done) {
            break
          }
          size += value.length
          if (size > 256 * 1024) {
            throw new Error('Response exceeds 256 KiB')
          }
          chunks.push(value)
        }
      } finally {
        await reader.cancel()
      }

      let result: { index?: unknown; hits?: unknown } | null
      try {
        result = JSON.parse(Buffer.concat(chunks).toString())
      } catch {
        throw new Error('Invalid search response JSON')
      }
      if (
        typeof result?.index !== 'string' ||
        !/^[0-9a-f]{64}$/.test(result.index) ||
        !Array.isArray(result.hits) ||
        !result.hits.some(
          (hit) => hit?.url === '/web/components/search/#keyboard-shortcut'
        )
      ) {
        throw new Error(
          'Expected a Portal search result for the keyboard shortcut'
        )
      }
    },
    endpoint.href
  )

  return buildReport(checks, now)
}
