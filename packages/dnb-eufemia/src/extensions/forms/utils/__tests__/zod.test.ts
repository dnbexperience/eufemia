// @vitest-environment node

import { z, zodErrorsToFormErrors } from '../zod'
import type * as zType from 'zod'

describe('zod array bounds', () => {
  it('reports only the array limit when an oversized array has invalid items', () => {
    const schema = z.object({ items: z.array(z.string()).max(2) })
    const result = schema.safeParse({ items: [1, 2, 3] })

    expect(result.success).toBe(false)
    if (result.success) {
      return // stop here
    }

    expect(result.error.issues).toHaveLength(1)

    const errors = zodErrorsToFormErrors(result.error.issues)

    expect(errors['/items'].message).toBe('IterateArray.errorMaxItems')
    expect(errors['/items'].messageValues).toEqual({ maxItems: '2' })
  })
})

describe('zod error paths', () => {
  it('escapes "/" and "~" in path segments as JSON Pointer', () => {
    const schema = z.object({
      'a/b': z.array(z.string()),
      'c~d': z.string(),
    })
    const result = schema.safeParse({ 'a/b': [1], 'c~d': 1 })

    expect(result.success).toBe(false)
    if (result.success) {
      return // stop here
    }

    const errors = zodErrorsToFormErrors(result.error.issues)

    expect(Object.keys(errors)).toEqual(['/a~1b/0', '/c~0d'])
  })
})

describe('zod not_multiple_of', () => {
  it('extracts multipleOf value from a real Zod schema error', () => {
    const schema = z.number().multipleOf(0.5)
    const result = schema.safeParse(0.3)

    expect(result.success).toBe(false)
    if (result.success) {
      return // stop here
    }

    const errors = zodErrorsToFormErrors(result.error.issues)

    expect(errors['/'].message).toBe('NumberField.errorMultipleOf')
    expect(errors['/'].messageValues).toEqual({ multipleOf: '0.5' })
  })

  it('reads the `divisor` property instead of relying on the message text', () => {
    // Zod v4 exposes the value on `divisor`. The issue carries a message that
    // does not contain a parseable number, so a passing assertion proves the
    // value is taken from `divisor` and not scraped from the message text.
    const issue = {
      code: 'not_multiple_of',
      origin: 'number',
      divisor: 0.5,
      path: [],
      message: 'Må kunne deles på et halvtall',
    } as unknown as zType.core.$ZodIssue

    const errors = zodErrorsToFormErrors([issue])

    expect(errors['/'].messageValues).toEqual({ multipleOf: '0.5' })
  })
})
