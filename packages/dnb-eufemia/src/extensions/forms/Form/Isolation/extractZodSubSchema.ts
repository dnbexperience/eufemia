import * as core from 'zod/v4/core'
import type { Path } from '../../types'

/**
 * Extract a Zod subschema using a JSON Pointer like "/mySchema/secondSubSchema".
 * Supports objects, arrays, tuples, and records. For unions/intersections,
 */
export function extractZodSubSchema(
  root: core.$ZodType,
  pointer: Path
): core.$ZodType {
  if (!pointer) return root
  const normalized = pointer.startsWith('#') ? pointer.slice(1) : pointer
  if (normalized === '/' || normalized === '') return root

  const parts = normalized.split('/').slice(1).map(decodePointerSegment)
  let cur: core.$ZodType = root

  for (const part of parts) {
    cur = unwrap(cur)

    if (cur instanceof core.$ZodObject) {
      const { shape } = cur._zod.def
      if (!Object.hasOwn(shape, part)) {
        throw new Error(`Key '${part}' not found in object shape`)
      }
      cur = shape[part]
      continue
    }

    if (cur instanceof core.$ZodArray) {
      // JSON Pointer into arrays is typically a numeric index; for schema traversal
      // every index points to the element type
      cur = cur._zod.def.element
      continue
    }

    if (cur instanceof core.$ZodTuple) {
      const idx = Number(part)
      const items = cur._zod.def.items as core.$ZodType[] | undefined
      if (!Array.isArray(items)) {
        throw new Error('Tuple items are unavailable for traversal')
      }
      if (!Number.isInteger(idx) || idx < 0 || idx >= items.length) {
        throw new Error(`Tuple index out of range: ${part}`)
      }
      cur = items[idx]
      continue
    }

    if (cur instanceof core.$ZodRecord) {
      // All keys share the same value schema
      cur = cur._zod.def.valueType
      continue
    }

    if (
      cur instanceof core.$ZodUnion ||
      cur instanceof core.$ZodDiscriminatedUnion
    ) {
      // Ambiguous: which branch?
      throw new Error(
        'Pointer into union is ambiguous. Choose a branch explicitly.'
      )
    }

    if (cur instanceof core.$ZodIntersection) {
      // Also ambiguous: intersection has two sides; you must specify policy.
      throw new Error(
        'Pointer into intersection is ambiguous. Decide how to traverse.'
      )
    }

    const typeName = cur._zod.def.type || cur.constructor.name
    throw new Error(
      `Unsupported traversal at '${part}' for schema type '${typeName}'`
    )
  }

  return cur
}

// Minimal unwrapping so pointers work "through" wrappers
export function unwrap(t: core.$ZodType | unknown): core.$ZodType {
  return t instanceof core.$ZodOptional ||
    t instanceof core.$ZodNullable ||
    t instanceof core.$ZodDefault ||
    t instanceof core.$ZodCatch ||
    t instanceof core.$ZodNonOptional ||
    t instanceof core.$ZodPrefault ||
    t instanceof core.$ZodSuccess ||
    t instanceof core.$ZodReadonly ||
    t instanceof core.$ZodPromise
    ? unwrap(t._zod.def.innerType)
    : t instanceof core.$ZodLazy
      ? unwrap(t._zod.def.getter())
      : t instanceof core.$ZodPipe
        ? unwrap(t._zod.def.out)
        : (t as core.$ZodType)
}

export function decodePointerSegment(seg: string): string {
  // JSON Pointer unescape: ~1 -> /, ~0 -> ~
  return seg.replace(/~1/g, '/').replace(/~0/g, '~')
}
