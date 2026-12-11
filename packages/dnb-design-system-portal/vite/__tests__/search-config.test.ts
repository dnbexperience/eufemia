// @vitest-environment node

import { expect, it } from 'vitest'
import { createServer } from 'vite'
import { loadSearchIndex, searchIndex } from '../search/search-index'

it('serves a local documentation index without search credentials', async () => {
  const server = await createServer({
    configFile: 'vite.config.mts',
    optimizeDeps: { noDiscovery: true, include: [] },
    server: { host: '127.0.0.1', port: 0, watch: null, ws: false },
  })
  try {
    await server.listen()
    const { port } = server.httpServer.address() as { port: number }
    const response = await fetch(
      'http://127.0.0.1:' + port + '/search-index.json'
    )
    expect(response.headers.get('Content-Type')).toContain(
      'application/json'
    )
    const index = loadSearchIndex(await response.text())
    expect(searchIndex(index, 'keyboard shortcut', 'web')).toContainEqual(
      expect.objectContaining({
        url: '/web/components/search/#keyboard-shortcut',
      })
    )
  } finally {
    await server.close()
  }
}, 30_000)
