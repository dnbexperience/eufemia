// @vitest-environment node

import { createRequire } from 'node:module'
import path from 'node:path'
import standaloneCode from 'ajv/dist/standalone'
import { Ajv, makeAjvInstance, enhanceAjvInstance } from '../ajv'

/**
 * Loads a second copy of Ajv, like an app that depends on another Ajv version than Eufemia.
 */
function requireOtherAjvCopy(): typeof Ajv {
  const require = createRequire(__filename)
  const ajvDir = path.dirname(require.resolve('ajv/package.json'))
  const isAjvFile = (file: string) => file.startsWith(ajvDir + path.sep)
  const cached = Object.keys(require.cache).filter(isAjvFile)
  const saved = cached.map((file) => [file, require.cache[file]] as const)

  cached.forEach((file) => delete require.cache[file])

  try {
    return require('ajv/dist/2020.js').default
  } finally {
    Object.keys(require.cache)
      .filter(isAjvFile)
      .forEach((file) => delete require.cache[file])
    saved.forEach(([file, module]) => (require.cache[file] = module))
  }
}

describe('makeAjvInstance', () => {
  it('should return a new Ajv instance', () => {
    const ajv = new Ajv({
      allErrors: true,
    })

    const ajvInstance = makeAjvInstance(ajv)

    expect(ajvInstance).toBeDefined()
    expect(ajvInstance).toBeInstanceOf(Ajv)
  })

  it('should return a new Ajv instance with default options if no instance is provided', () => {
    const ajvInstance = makeAjvInstance()

    expect(ajvInstance).toBeDefined()
    expect(ajvInstance).toBeInstanceOf(Ajv)
  })
})

describe('enhanceAjvInstance', () => {
  it('should enhance an existing Ajv instance with ajv-errors plugin', () => {
    const ajv = new Ajv({
      allErrors: true,
    })

    const ajvInstance = enhanceAjvInstance(ajv)

    expect(ajvInstance).toBeDefined()
    expect(ajvInstance).toBeInstanceOf(Ajv)
    expect(ajvInstance).toBe(ajv) // Should return the same instance
    expect(ajvInstance['__ajvErrors__']).toBe(true) // Should be enhanced
  })

  it('should not re-enhance an already enhanced Ajv instance', () => {
    const ajv = new Ajv({
      allErrors: true,
    })

    // First enhancement
    const ajvInstance1 = enhanceAjvInstance(ajv)
    expect(ajvInstance1['__ajvErrors__']).toBe(true)

    // Second enhancement should not cause issues
    const ajvInstance2 = enhanceAjvInstance(ajv)
    expect(ajvInstance2).toBe(ajv)
    expect(ajvInstance2['__ajvErrors__']).toBe(true)
  })
})

describe('multipleOf', () => {
  it.each([
    [1234.56, 0.01],
    [0.29, 0.01],
    [19.99, 0.01],
    [1234.5678901, 1e-7],
    [10000000000.04, 0.01],
    [9, 3],
    [9007199254740990, 2],
  ])('should accept %s with multipleOf %s', (value, multipleOf) => {
    const validate = makeAjvInstance().compile({
      type: 'number',
      multipleOf,
    })

    expect(validate(value)).toBe(true)
  })

  it.each([
    [1.105, 0.01],
    [1.0000001, 1],
    [1000.0009, 1000],
    [7, 2],
    [9007199254740991, 2],
    [4503599627370497, 3],
    [2251799813685248.5, 1],
  ])('should reject %s with multipleOf %s', (value, multipleOf) => {
    const validate = makeAjvInstance().compile({
      type: 'number',
      multipleOf,
    })

    expect(validate(value)).toBe(false)
    expect(validate.errors).toEqual([
      {
        instancePath: '',
        schemaPath: '#/multipleOf',
        keyword: 'multipleOf',
        params: { multipleOf },
        message: `must be multiple of ${multipleOf}`,
      },
    ])
  })

  it('should validate decimal multipleOf on a provided instance', () => {
    const validate = makeAjvInstance(new Ajv({ allErrors: true })).compile(
      { type: 'number', multipleOf: 0.01 }
    )

    expect(validate(0.29)).toBe(true)
    expect(validate(1.105)).toBe(false)
  })

  it('should support $data references', () => {
    const validate = makeAjvInstance(
      new Ajv({ allErrors: true, $data: true })
    ).compile({
      type: 'object',
      properties: {
        step: { type: 'number' },
        value: { type: 'number', multipleOf: { $data: '1/step' } },
      },
    })

    expect(validate({ step: 0.01, value: 0.29 })).toBe(true)
    expect(validate({ step: 0.01, value: 1.105 })).toBe(false)
  })

  it('should keep the built-in keyword when multipleOfPrecision is set', () => {
    const validate = makeAjvInstance(
      new Ajv({ allErrors: true, multipleOfPrecision: 6 })
    ).compile({ type: 'number', multipleOf: 1 })

    expect(validate(1.0000001)).toBe(true)
    expect(validate(1.1)).toBe(false)
  })

  it('should keep the built-in keyword for an instance from another copy of Ajv', () => {
    const OtherAjv = requireOtherAjvCopy()
    const instance = new OtherAjv({ allErrors: true })

    expect(instance).not.toBeInstanceOf(Ajv)

    const validate = makeAjvInstance(instance).compile({
      type: 'number',
      multipleOf: 3,
    })

    expect(validate(9)).toBe(true)
    expect(validate(10)).toBe(false)
  })

  it('should support standalone code generation', () => {
    const ajv = makeAjvInstance(
      new Ajv({ allErrors: true, code: { source: true } })
    )
    const code = standaloneCode(
      ajv,
      ajv.compile({ type: 'number', multipleOf: 0.01 })
    )
    const module = { exports: null }
    new Function('module', 'exports', code)(module, module)
    const validate = module.exports

    expect(validate(0.29)).toBe(true)
    expect(validate(1.105)).toBe(false)
  })
})
