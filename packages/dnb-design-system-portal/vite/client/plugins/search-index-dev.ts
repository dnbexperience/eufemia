import type { Plugin } from 'vite'
import path from 'node:path'
import { getDefaultDocsDir } from './portal-pages.ts'
import { searchIndexPath } from '../../search/search-config.ts'

export default function searchIndexDevPlugin(): Plugin {
  return {
    name: 'search-index-dev',
    apply: 'serve',
    configureServer(server) {
      const docsPrefix = getDefaultDocsDir() + path.sep
      let index: Promise<string> | undefined
      server.watcher.on('all', (_event, file) => {
        if (file.startsWith(docsPrefix)) {
          index = undefined
        }
      })
      server.middlewares.use((request, response, next) => {
        if (request.url?.split('?')[0] !== searchIndexPath) {
          next()
          return
        }
        index ??= Promise.all([
          import('../../search/generate-search-records.ts'),
          import('../../search/search-index.ts'),
        ]).then(
          async ([{ generateSearchRecords }, { serializeSearchIndex }]) =>
            serializeSearchIndex(await generateSearchRecords())
        )
        const pending = index
        pending
          .then((json) => {
            response.setHeader(
              'Content-Type',
              'application/json; charset=utf-8'
            )
            response.setHeader('Cache-Control', 'no-store')
            response.end(json)
          })
          .catch((error) => {
            if (index === pending) {
              index = undefined
            }
            next(error)
          })
      })
    },
  }
}
