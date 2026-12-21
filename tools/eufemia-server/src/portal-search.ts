import { createHash } from 'node:crypto'
import {
  GetObjectCommand,
  ListObjectsV2Command,
  S3Client,
} from '@aws-sdk/client-s3'
import type {
  APIGatewayProxyEventV2,
  APIGatewayProxyStructuredResultV2,
  Context,
} from 'aws-lambda'
import { querySearch, SearchRequestError } from 'eufemia-portal-search/api'
import {
  maxSearchIndexBytes,
  searchIndexDigest,
  searchPreviewIndex,
} from 'eufemia-portal-search/config'
import { loadSearchIndex } from 'eufemia-portal-search/index'
import { isEdgeAuthorized } from './transports/edge-auth.js'

const s3 = new S3Client({ maxAttempts: 2 })
const indexes = new Map<string, ReturnType<typeof loadSearchIndex>>()
let latest: { digest: string; expiresAt: number } | undefined

class SearchIndexNotFound extends Error {}

class SearchIndexError extends Error {
  constructor(
    readonly code:
      | 'InvalidObjectSize'
      | 'InvalidIndexPointer'
      | 'InvalidIndexDigest'
  ) {
    super(code)
  }
}

const knownErrors = [
  'AccessDenied',
  'NoSuchKey',
  'NoSuchBucket',
  'SlowDown',
  'TimeoutError',
  'AbortError',
  'SyntaxError',
]

function errorCode(error: unknown) {
  if (error instanceof SearchIndexError) {
    return error.code
  }
  if (error instanceof Error && knownErrors.includes(error.name)) {
    return error.name
  }
  return 'Error'
}

async function readObject(key: string, maxBytes: number) {
  const start = performance.now()
  const { Body, ContentLength } = await s3.send(
    new GetObjectCommand({ Bucket: process.env.SEARCH_BUCKET, Key: key }),
    { abortSignal: AbortSignal.timeout(2500) }
  )
  const headersAt = performance.now()
  if (!Body || !ContentLength || ContentLength > maxBytes) {
    if (Body && 'destroy' in Body) {
      Body.destroy()
    }
    throw new SearchIndexError('InvalidObjectSize')
  }
  const text = await Body.transformToString()
  return {
    text,
    bytes: ContentLength,
    s3HeadersMs: Math.round(headersAt - start),
    s3BodyMs: Math.round(performance.now() - headersAt),
  }
}

async function readIndex(key: string, pinned: boolean) {
  try {
    return await readObject(key, maxSearchIndexBytes)
  } catch (error) {
    if (pinned && error instanceof Error) {
      if (error.name === 'NoSuchKey') {
        throw new SearchIndexNotFound()
      }
      if (error.name === 'AccessDenied') {
        // S3 can report a missing object as AccessDenied without unscoped ListBucket.
        const { Contents } = await s3.send(
          new ListObjectsV2Command({
            Bucket: process.env.SEARCH_BUCKET,
            Prefix: key,
            MaxKeys: 1,
          }),
          { abortSignal: AbortSignal.timeout(2500) }
        )
        if (!Contents?.some((object) => object.Key === key)) {
          throw new SearchIndexNotFound()
        }
      }
    }
    throw error
  }
}

async function getIndex(id: string) {
  const pinned = id !== 'latest'
  let pointer: typeof latest
  if (!pinned) {
    pointer = latest
    if (!pointer || pointer.expiresAt <= Date.now()) {
      const { text, s3HeadersMs, s3BodyMs } = await readObject(
        'v1/latest',
        64
      )
      const digest = text.trim()
      if (!searchIndexDigest.test(digest)) {
        throw new SearchIndexError('InvalidIndexPointer')
      }
      pointer = { digest, expiresAt: Date.now() + 60_000 }
      console.info('[portal search] Loaded latest pointer', {
        s3HeadersMs,
        s3BodyMs,
      })
    }
    id = pointer.digest
  }

  let index = indexes.get(id)
  if (index) {
    indexes.delete(id)
  } else {
    const preview = id.match(searchPreviewIndex)
    const prefix = preview ? 'v1/previews/' : 'v1/indexes/'
    const { text: json, ...s3Timing } = await readIndex(
      prefix + id + '.json',
      pinned
    )
    const verifyAt = performance.now()
    if (
      createHash('sha256').update(json).digest('hex') !==
      (preview?.[1] ?? id)
    ) {
      throw new SearchIndexError('InvalidIndexDigest')
    }
    const hydrateAt = performance.now()
    index = loadSearchIndex(json)
    console.info('[portal search] Loaded index', {
      selector: preview ? 'preview' : pinned ? 'digest' : 'latest',
      ...s3Timing,
      verifyMs: Math.round(hydrateAt - verifyAt),
      hydrateMs: Math.round(performance.now() - hydrateAt),
    })
    if (indexes.size >= 2) {
      const oldest = indexes.keys().next().value
      if (oldest) {
        indexes.delete(oldest)
      }
    }
  }
  if (pointer) {
    latest = pointer
  }
  indexes.set(id, index)
  return { id, index }
}

export async function handler(
  event: Pick<APIGatewayProxyEventV2, 'headers' | 'rawQueryString'>,
  context?: Pick<Context, 'awsRequestId'>
): Promise<APIGatewayProxyStructuredResultV2> {
  const origin = event.headers.origin
  const headers: Record<string, string> = {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store',
    'x-content-type-options': 'nosniff',
    vary: 'Origin',
  }
  if (
    origin &&
    (origin === 'https://eufemia.dnb.no' ||
      origin === 'https://eufemia-e25.pages.dev' ||
      /^https:\/\/[a-z0-9-]{1,63}\.eufemia-e25\.pages\.dev$/.test(origin))
  ) {
    headers['access-control-allow-origin'] = origin
  }
  if (!isEdgeAuthorized(event.headers['x-edge-auth'])) {
    return {
      statusCode: 403,
      headers,
      body: JSON.stringify({ error: 'Forbidden' }),
    }
  }
  try {
    const result = await querySearch(
      event.rawQueryString,
      getIndex,
      'latest'
    )
    return { statusCode: 200, headers, body: JSON.stringify(result) }
  } catch (error) {
    if (error instanceof SearchRequestError) {
      return {
        statusCode: 400,
        headers,
        body: JSON.stringify({ error: 'Invalid search request' }),
      }
    }
    if (error instanceof SearchIndexNotFound) {
      return {
        statusCode: 404,
        headers,
        body: JSON.stringify({ error: 'Search index not found' }),
      }
    }
    console.error('[portal search] Failed to load or search index', {
      requestId: context?.awsRequestId,
      error: errorCode(error),
    })
    return {
      statusCode: 503,
      headers,
      body: JSON.stringify({ error: 'Search unavailable' }),
    }
  }
}
