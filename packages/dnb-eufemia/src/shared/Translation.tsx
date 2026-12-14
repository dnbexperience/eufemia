import { isValidElement, useContext } from 'react'
import type { JSX, ReactNode } from 'react'
import type {
  TranslationArguments,
  TranslationId,
  TranslationIdAsFunction,
  TranslationValueTokens,
} from './useTranslation'
import { formatMessage, restoreValueTokens } from './useTranslation'
import type {
  TranslationCustomLocales,
  TranslationFlatToObject,
} from './Context'
import SharedContext from './Context'
import renderWithFormatting from './renderWithFormatting'

export type TranslationProps<T = TranslationCustomLocales> = {
  id?: TranslationId | TranslationIdAsFunction<TranslationFlatToObject<T>>
  children?: TranslationId

  /**
   * Render the given values as plain text, so formatting markers, such as links or bold text, in a value are not rendered. Formatting in the translation string itself is still applied. Use it when values contain user-provided text. Can also be set for all nested `Translation` components with `Translation={{ valuesAsText: true }}` on [Provider](/web/styling-and-themes/configuration/provider/). An explicit property overrides Provider. Defaults to `false`.
   */
  valuesAsText?: boolean
} & TranslationArguments

const TranslationImpl = <T = TranslationCustomLocales,>({
  id,
  children,
  valuesAsText,
  ...params
}: TranslationProps<T>) => {
  const {
    translation,
    locale,
    messageFormatter,
    Translation: translationProps,
  } = useContext(SharedContext)
  const valueTokens: TranslationValueTokens | undefined =
    (valuesAsText ?? translationProps?.valuesAsText)
      ? new Map()
      : undefined
  const restore = (node: ReactNode) =>
    valueTokens ? restoreValueTokens(node, valueTokens) : node

  const result = formatMessage(
    (id || children) as
      | string
      | TranslationIdAsFunction<TranslationCustomLocales>,
    params,
    translation,
    locale,
    messageFormatter,
    valueTokens
  )

  if (isValidElement(result) || Array.isArray(result)) {
    return <>{restore(result)}</>
  }

  if (typeof result !== 'string') {
    return <>{String(id)}</>
  }

  return <>{restore(renderWithFormatting(result))}</>
}

type TranslationFn = <T = TranslationCustomLocales>(
  props: TranslationProps<T>
) => JSX.Element

export type TranslationComponent = TranslationFn & {
  withTypes: <T = TranslationCustomLocales>() => (
    props: TranslationProps<T>
  ) => JSX.Element
}

const Translation = TranslationImpl as unknown as TranslationComponent

Translation.withTypes = function withTypes<
  T = TranslationCustomLocales,
>() {
  return function TypedTranslation(props: TranslationProps<T>) {
    return <TranslationImpl {...(props as TranslationProps)} />
  }
}

export default Translation

function isPlainObject(value: unknown): value is Record<string, any> {
  if (value === null || typeof value !== 'object') {
    return false
  }

  if (Array.isArray(value)) {
    return false
  }

  return Object.getPrototypeOf(value) === Object.prototype
}

export function mergeTranslations(
  ...translations: Array<Record<string, any>>
) {
  return translations.reduce((acc, cur) => {
    Object.keys(cur).forEach((key) => {
      const accValue = acc[key]
      const curValue = cur[key]

      // Preserve arrays and merge them as arrays
      if (Array.isArray(accValue) && Array.isArray(curValue)) {
        acc[key] = [...accValue, ...curValue]
        return
      }

      // Deep-merge only plain objects
      if (isPlainObject(accValue) && isPlainObject(curValue)) {
        acc[key] = mergeTranslations(accValue, curValue)
        return
      }

      // Default: last value wins
      acc[key] = curValue
    })

    return acc
  }, {})
}
