import type { ZodSchema } from './zod'

type ZodLikeIssue = Record<string, unknown>

// Lets a field validate like a Zod schema without bundling Zod
export function createZodCompatibleSchema(
  getIssues: (value: unknown) => Array<ZodLikeIssue>
): ZodSchema {
  const safeParse = (value: unknown) => {
    const issues = getIssues(value)
    return issues.length > 0
      ? { success: false, error: { issues } }
      : { success: true, data: value }
  }

  return { safeParse } as unknown as ZodSchema
}

// The type names Zod uses in its "received ..." message
export function getZodTypeName(value: unknown) {
  if (typeof value === 'number') {
    return Number.isFinite(value) ? 'number' : String(value)
  }
  if (value === null) {
    return 'null'
  }
  if (Array.isArray(value)) {
    return 'array'
  }
  if (
    typeof value === 'object' &&
    Object.getPrototypeOf(value) !== Object.prototype &&
    value.constructor
  ) {
    return value.constructor.name
  }
  return typeof value
}
