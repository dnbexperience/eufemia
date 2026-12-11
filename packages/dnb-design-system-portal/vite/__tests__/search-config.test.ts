// @vitest-environment node

import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { basename, dirname, join, resolve } from 'node:path'
import { expect, it } from 'vitest'
import { createServer } from 'vite'
import { searchIndexFile, searchPath } from 'eufemia-portal-search/config'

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
    const indexDirectory = dirname(resolve(searchIndexFile))
    await mkdir(indexDirectory, { recursive: true })
    const fixtureDirectory = await mkdtemp(join(indexDirectory, 'test-'))
    try {
      const indexFile = join(fixtureDirectory, basename(searchIndexFile))
      await writeFile(indexFile, '{}')
      const index = await fetch(origin + '/@fs/' + indexFile)
      expect(index.status).toBe(403)
    } finally {
      await rm(fixtureDirectory, { recursive: true, force: true })
    }
  } finally {
    await server.close()
  }
}, 60_000)
