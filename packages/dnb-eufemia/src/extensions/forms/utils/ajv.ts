import Ajv, { _, str } from 'ajv/dist/2020.js'
import type { CodeKeywordDefinition } from 'ajv/dist/2020.js'
import ajvErrors from 'ajv-errors'
import {
  ajvErrorsToFormErrors,
  ajvErrorsToOneFormError,
} from './ajvErrors'

export { Ajv }

export type AjvInstance = Ajv & {
  ajvErrorsToFormErrors: typeof ajvErrorsToFormErrors
  ajvErrorsToOneFormError: typeof ajvErrorsToOneFormError
}

/**
 * Same as the built-in multipleOf keyword, but allows for the rounding error of binary floats,
 * so decimal values like 0.01 validate the same way as in Field.Number (see isMultipleOf).
 * The check is inlined to support standalone code generation.
 */
const multipleOfKeyword: CodeKeywordDefinition = {
  keyword: 'multipleOf',
  type: 'number',
  schemaType: 'number',
  $data: true,
  error: {
    message: ({ schemaCode }) => str`must be multiple of ${schemaCode}`,
    params: ({ schemaCode }) => _`{multipleOf: ${schemaCode}}`,
  },
  code(cxt) {
    const { gen, data, schemaCode } = cxt
    const quotient = gen.let('quotient')
    cxt.fail$data(
      _`(${quotient} = ${data} / ${schemaCode}, !(Math.abs(${quotient} - Math.round(${quotient})) <= Math.abs(${quotient}) * Number.EPSILON * 2))`
    )
  },
}

/**
 * Creates or enhances an Ajv instance.
 * If no instance is provided, a new one is created with allErrors option enabled.
 * The ajv-errors plugin is added to the instance if it hasn't been added yet.
 */
export function makeAjvInstance(instance?: Ajv): AjvInstance {
  return enhanceAjvInstance(instance || new Ajv({ allErrors: true }))
}

/**
 * Enhances an Ajv instance by adding the ajv-errors plugin if it hasn't been added yet,
 * and by replacing the multipleOf keyword with one that supports decimal values,
 * unless the multipleOfPrecision option is set.
 *
 * @param instance - Optional custom instance of Ajv.
 * @returns The created or provided instance of Ajv.
 */
export function enhanceAjvInstance(instance?: Ajv): AjvInstance {
  if (!instance['__ajvErrors__']) {
    ajvErrors(instance)
    instance['__ajvErrors__'] = true
  }

  if (!instance['__multipleOf__'] && !instance.opts.multipleOfPrecision) {
    instance.removeKeyword('multipleOf')
    instance.addKeyword(multipleOfKeyword)
    instance['__multipleOf__'] = true
  }

  instance['ajvErrorsToFormErrors'] = ajvErrorsToFormErrors
  instance['ajvErrorsToOneFormError'] = ajvErrorsToOneFormError

  return instance as AjvInstance
}
