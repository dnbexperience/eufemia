import { timingSafeEqual } from 'node:crypto'

// Verifies the X-Edge-Auth header against the configured secret.
export function isEdgeAuthorized(provided: string | undefined): boolean {
  const expected = process.env.EDGE_AUTH_SECRET
  if (!expected) {
    // Fail closed: reject all requests when the secret is not configured.
    console.error(
      '[eufemia] EDGE_AUTH_SECRET is not set, rejecting request'
    )
    return false
  }

  if (!provided) {
    return false
  }

  const expectedBuf = Buffer.from(expected)
  const providedBuf = Buffer.from(provided)
  if (expectedBuf.length !== providedBuf.length) {
    return false
  }

  return timingSafeEqual(expectedBuf, providedBuf)
}
