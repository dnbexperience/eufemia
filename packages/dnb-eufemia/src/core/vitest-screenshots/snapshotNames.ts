/**
 * Snapshot naming shared by the browser-side screenshot setup and the
 * Node-side reporter, so both derive the same file names.
 */

export const sanitizeSnapshotSegment = (input: string) =>
  input.replace(/[^a-z0-9-_]+/gi, '-').replace(/^-+|-+$/g, '')

/**
 * The base name of a test's snapshots, built from its describe stack and
 * title. Each snapshot file appends a `-<counter>` to it.
 */
export const toSnapshotBaseName = (segments: string[]) =>
  segments.filter(Boolean).map(sanitizeSnapshotSegment).join('-')
