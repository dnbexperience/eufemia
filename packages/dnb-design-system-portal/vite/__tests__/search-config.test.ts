// @vitest-environment node

import { basename, resolve } from 'node:path'
import { expect, it } from 'vitest'
import {
  createServer,
  isFileLoadingAllowed,
  normalizePath,
  resolveConfig,
} from 'vite'
import { searchIndexFile, searchPath } from 'eufemia-portal-search/config'

it('denies the generated search index within an allowed directory', async () => {
  const config = await resolveConfig(
    {
      configFile: 'vite.config.mts',
      server: { fs: { allow: [resolve('.')] } },
    },
    'serve'
  )

  expect(
    isFileLoadingAllowed(
      config,
      normalizePath(resolve(basename(searchIndexFile)))
    )
  ).toBe(true)
  expect(
    isFileLoadingAllowed(config, normalizePath(resolve(searchIndexFile)))
  ).toBe(false)
})

it('serves ranked hits from the local docs over the search API', async () => {
  const server = await createServer({
    configFile: 'vite.config.mts',
    optimizeDeps: { noDiscovery: true, include: [] },
    server: { host: '127.0.0.1', port: 0, watch: null, ws: false },
  })
  try {
    await server.listen()
    const { port } = server.httpServer.address() as { port: number }
    const origin = 'http://127.0.0.1:' + port
    const response = await fetch(
      origin + searchPath + '?q=keyboard+shortcut&platform=web'
    )
    expect(response.headers.get('Content-Type')).toContain(
      'application/json'
    )
    const { hits } = await response.json()
    expect(hits).toContainEqual(
      expect.objectContaining({
        url: '/web/components/search/#keyboard-shortcut',
      })
    )
  } finally {
    await server.close()
  }
}, 60_000)
