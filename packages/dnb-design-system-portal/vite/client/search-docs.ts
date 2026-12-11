import {
  searchIndexMetaName,
  searchIndexPath,
} from '../search/search-config.ts'
import type { PortalPlatform } from '../../src/shared/menu/MdxSidebarNavigation'
import type { SearchHit } from '../search/search-index.ts'
import type { SearchRequest, SearchReply } from './search.worker.ts'

let worker: Worker | undefined
let nextId = 0
const pending = new Map<
  number,
  {
    resolve: (hits: SearchHit[]) => void
    reject: (error: Error) => void
  }
>()

function getWorker() {
  if (worker) {
    return worker
  }
  const instance = new Worker(
    new URL('./search.worker.ts', import.meta.url),
    {
      type: 'module',
    }
  )
  const reset = () => {
    instance.terminate()
    worker = undefined
    for (const { reject } of pending.values()) {
      reject(new Error('Search worker is unavailable'))
    }
    pending.clear()
  }
  instance.addEventListener('error', reset)
  instance.addEventListener('messageerror', reset)
  instance.addEventListener(
    'message',
    ({ data }: MessageEvent<SearchReply>) => {
      const request = pending.get(data.id)
      pending.delete(data.id)
      if ('hits' in data) {
        request?.resolve(data.hits)
      } else {
        request?.reject(new Error('Search index is unavailable'))
      }
    }
  )
  worker = instance
  return instance
}

export async function searchDocs(query: string, platform: PortalPlatform) {
  const instance = getWorker()
  const url =
    document.querySelector<HTMLMetaElement>(
      `meta[name="${searchIndexMetaName}"]`
    )?.content || searchIndexPath
  const request: SearchRequest = { id: ++nextId, url, query, platform }
  return new Promise<SearchHit[]>((resolve, reject) => {
    pending.set(request.id, { resolve, reject })
    instance.postMessage(request)
  })
}
