// @vitest-environment node

import { afterEach, expect, it, vi } from 'vitest'
import { loadConfigFromFile } from 'vite'

afterEach(() => {
  vi.unstubAllEnvs()
})

it.each([
  { command: 'serve', mode: 'development' },
  { command: 'build', mode: 'production' },
] as const)(
  'uses the production Algolia index for $command by default',
  async (env) => {
    vi.stubEnv('ALGOLIA_INDEX_NAME', undefined)

    const result = await loadConfigFromFile(env, 'vite.config.mts')

    expect(result?.config.define?.['process.env.ALGOLIA_INDEX_NAME']).toBe(
      JSON.stringify('prod_eufemia_docs')
    )
  }
)
