import type { Plugin, Connect } from 'vite'
import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { getDefaultDocsDir } from './portal-pages.ts'
import { searchIndexFile, searchPath } from 'eufemia-portal-search/config'
import { querySearch, SearchRequestError } from 'eufemia-portal-search/api'
import {
  loadSearchIndex,
  serializeSearchIndex,
} from 'eufemia-portal-search/index'

export default function searchApiLocalPlugin(): Plugin {
  function middleware(load: () => Promise<string>) {
    let cached: Promise<ReturnType<typeof loadSearchIndex>> | undefined
    function getIndex() {
      if (!cached) {
        const pending = load().then(loadSearchIndex)
        cached = pending
        void pending.catch(() => {
          if (cached === pending) {
            cached = undefined
          }
        })
      }
      return cached
    }
    const handle: Connect.NextHandleFunction = (
      request,
      response,
      next
    ) => {
      const [pathname, query = ''] = request.url?.split('?') ?? []
      if (request.method !== 'GET' || pathname !== searchPath) {
        next()
        return
      }
      response.setHeader('Content-Type', 'application/json; charset=utf-8')
      response.setHeader('Cache-Control', 'no-store')
      querySearch(
        query,
        async () => ({ id: 'local', index: await getIndex() }),
        'local'
      )
        .then((result) => response.end(JSON.stringify(result)))
        .catch((error) => {
          response.statusCode =
            error instanceof SearchRequestError ? 400 : 503
          response.end(JSON.stringify({ error: 'Search request failed' }))
        })
    }
    return {
      handle,
      invalidate: () => {
        cached = undefined
      },
    }
  }

  return {
    name: 'search-api-local',
    configureServer(server) {
      const docsPrefix = getDefaultDocsDir() + path.sep
      const { handle, invalidate } = middleware(async () => {
        const { generateSearchRecords } =
          await import('../../search/generate-search-records.ts')
        return serializeSearchIndex(await generateSearchRecords())
      })
      server.watcher.on('all', (_event, file) => {
        if (file.startsWith(docsPrefix)) {
          invalidate()
        }
      })
      server.middlewares.use(handle)
    },
    configurePreviewServer(server) {
      const portalRoot = path.resolve(server.config.root, '../..')
      server.middlewares.use(
        middleware(() =>
          readFile(path.resolve(portalRoot, searchIndexFile), 'utf8')
        ).handle
      )
    },
  }
}
