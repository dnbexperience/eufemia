import {
  Fragment,
  cloneElement,
  isValidElement,
  useCallback,
  useContext,
  useMemo,
  useRef,
} from 'react'
import type { ReactNode } from 'react'
import type {
  Translation,
  TranslationLocale,
  TranslationCustomLocales,
  InternalLocale,
  TranslationFlatToObject,
} from './Context'
import Context from './Context'
import defaultLocales from './locales'
import { escapeRegexChars, isObject, warn } from './component-helper'
import type { ICUFormatMessage } from './icuFormatMessage'
import { LOCALE } from './defaults'

// A message path such as "Field.errorRequired", as opposed to an already
// translated sentence such as "Feltet må fylles ut."
// eslint-disable-next-line security/detect-unsafe-regex -- the repeated group starts with '.', which the preceding character class cannot match, so the quantifiers cannot overlap (no ReDoS)
export const translationKeyPattern = /^[A-Za-z0-9_]+(?:\.[A-Za-z0-9_]+)+$/

export type TranslationId = string
export type TranslationIdAsFunction<T = TranslationCustomLocales> = (
  messages: T & Translation
) => string
export type TranslationArguments = Record<TranslationId, unknown>
export type TranslationValueTokens = Map<string, string>
export type UseTranslationMessages<T = Translation> =
  | TranslationId
  | Translation
  | TranslationCustomLocales
  | Record<TranslationLocale, T>
export type UseTranslationArgs<T = Translation> = {
  messages?: UseTranslationMessages<T>
  fallbackLocale?: TranslationLocale
  base?: Translation
  warnLabel?: string
}

export default function useTranslation<
  T extends Record<string, unknown> = Translation,
>(
  messages?: UseTranslationMessages<T> | UseTranslationArgs<T>,
  args?: TranslationArguments
) {
  const { locale, translation, messageFormatter } = useContext(Context)
  const { translations: contextTranslations } = useContext(Context)
  const { assignUtils } = useAdditionalUtils(messageFormatter)

  const { extMessages, fallbackLocale, baseOverride, warnLabel } =
    useMemo(() => {
      // Cache Object.keys() result for performance
      const defaultLocaleKeys = Object.keys(defaultLocales)
      const defaultLocale = defaultLocaleKeys[0]

      const arg: Partial<UseTranslationArgs<T>> =
        isObject(messages) &&
        ('messages' in (messages as Translation) ||
          'fallbackLocale' in (messages as Translation))
          ? (messages as UseTranslationArgs<T>)
          : { messages }

      return {
        extMessages: arg.messages,
        fallbackLocale: arg.fallbackLocale ?? defaultLocale,
        baseOverride: arg.base,
        warnLabel: arg.warnLabel || 'useTranslation',
      }
    }, [messages])

  return useMemo<
    TranslationFlatToObject<T> & AdditionalReturnUtils
  >(() => {
    const id = typeof messages === 'string' ? messages : undefined
    if (id) {
      return formatMessage(id, args, translation)
    }

    // Handle translation fallback logic
    let translationLocale = locale

    // If e.g. en-US translations don't exist, fallback to en-GB
    // Cache Object.keys() result for performance
    if (
      locale.startsWith('en-') &&
      !Object.keys(defaultLocales).some((l) => l === locale)
    ) {
      translationLocale = 'en-GB'
    }

    const base = assignUtils(
      combineWithExternalTranslations({
        translation: (baseOverride || translation) as Translation,
        messages: extMessages as TranslationCustomLocales,
        locale: translationLocale,
      }),
      translationLocale
    ) as TranslationFlatToObject<T> & AdditionalReturnUtils

    // Inline fallback behavior (opt-in via object arg)
    if (!fallbackLocale) {
      return base
    }

    // Apply pointer fallback only if an explicit current-locale translation exists
    const explicitMessages = extMessages as
      | Record<string, unknown>
      | undefined
    let hasExplicitCurrent = false
    let currentMessages = undefined as T | undefined
    if (
      explicitMessages &&
      Object.prototype.hasOwnProperty.call(explicitMessages, locale)
    ) {
      hasExplicitCurrent = true
      currentMessages = explicitMessages[locale] as T | undefined
    } else if (
      contextTranslations &&
      Object.prototype.hasOwnProperty.call(contextTranslations, locale)
    ) {
      hasExplicitCurrent = true
      currentMessages = contextTranslations[locale] as T | undefined
    }

    const fallbackMessages =
      ((explicitMessages?.[fallbackLocale] as T | undefined) ||
        (contextTranslations?.[fallbackLocale] as T | undefined) ||
        ((defaultLocales as Record<string, unknown>)[fallbackLocale] as
          | T
          | undefined)) ??
      undefined

    if (!fallbackMessages || !hasExplicitCurrent) {
      return base
    }

    // Cache Object.keys() result for performance
    const currentHasContent =
      isObject(currentMessages) && Object.keys(currentMessages).length > 0

    if (!currentHasContent) {
      warnMissing(locale, warnLabel)
      const obj = generateTranslationKeyReferences(
        '',
        fallbackMessages
      ) as TranslationFlatToObject<T>
      return withUtils(base, obj)
    }

    const { result, hasMissing } = mergeMissingKeys<T>(
      base as TranslationFlatToObject<T>,
      fallbackMessages
    )
    if (hasMissing) {
      warnMissing(locale, warnLabel)
      return withUtils(base, result)
    }

    return base
  }, [
    messages,
    locale,
    assignUtils,
    baseOverride,
    translation,
    extMessages,
    fallbackLocale,
    contextTranslations,
    args,
    warnLabel,
  ])
}

function withUtils<T extends Record<string, unknown>>(
  base: TranslationFlatToObject<T> & AdditionalReturnUtils,
  obj: TranslationFlatToObject<T>
): TranslationFlatToObject<T> & AdditionalReturnUtils {
  return Object.assign({}, base, obj, {
    formatMessage: base.formatMessage,
    renderMessage: base.renderMessage,
    countries: base.countries,
  })
}

function mergeMissingKeys<T extends Record<string, unknown>>(
  target: TranslationFlatToObject<T>,
  source: T
): { result: TranslationFlatToObject<T>; hasMissing: boolean } {
  const resultLocal = {
    ...(target as Record<string, unknown>),
  }
  let hasMissing = false

  const keys = Object.keys(source as Record<string, unknown>)
  for (const key of keys) {
    const sourceValue = (source as Record<string, unknown>)[key]
    const targetValue = (resultLocal as Record<string, unknown>)[key]

    if (isObject(sourceValue)) {
      if (!targetValue) {
        resultLocal[key] = generateTranslationKeyReferences(
          key,
          sourceValue
        )
        hasMissing = true
      } else if (isObject(targetValue)) {
        const nested = mergeMissingKeys(
          targetValue as TranslationFlatToObject<Record<string, unknown>>,
          sourceValue as Record<string, unknown>
        )
        ;(resultLocal as Record<string, unknown>)[key] =
          nested.result as Record<string, unknown>
        if (nested.hasMissing) {
          hasMissing = true
        }
      }
    } else if (targetValue === undefined) {
      resultLocal[key] = key
      hasMissing = true
    }
  }

  return { result: resultLocal as TranslationFlatToObject<T>, hasMissing }
}

function generateTranslationKeyReferences(
  baseKey: string,
  sourceValue: unknown
): unknown {
  if (!isObject(sourceValue)) {
    return baseKey ? baseKey : sourceValue
  }

  const result = {}
  const entries = Object.entries(sourceValue)
  for (const [key, value] of entries) {
    const translationKey = baseKey ? `${baseKey}.${key}` : key
    result[key] = isObject(value)
      ? generateTranslationKeyReferences(translationKey, value)
      : translationKey
  }
  return result
}

function warnMissing(locale: string, label = 'useTranslation') {
  warn(`${label}: No translations found for locale "${locale}"!`)
}

export type CombineWithExternalTranslationsArgs = {
  translation: Translation
  messages?: TranslationCustomLocales
  locale?: InternalLocale
}
export type AdditionalReturnUtils = {
  formatMessage: typeof formatMessage
  renderMessage: typeof renderMessage
  countries: Array<string>
}
export type CombineWithExternalTranslationsReturn = Translation &
  TranslationCustomLocales &
  AdditionalReturnUtils

export function useAdditionalUtils(messageFormatter?: ICUFormatMessage) {
  const translationsRef =
    useRef<CombineWithExternalTranslationsReturn>(undefined)
  const localeRef = useRef<string>(LOCALE)
  const messageFormatterRef = useRef<ICUFormatMessage | undefined>(
    messageFormatter
  )
  messageFormatterRef.current = messageFormatter

  const fM = useCallback(
    (id: TranslationId, args: TranslationArguments) => {
      return formatMessage(
        id,
        args,
        translationsRef.current,
        localeRef.current,
        messageFormatterRef.current
      )
    },
    []
  )

  const rM = useCallback((message: string) => {
    return renderMessage(message)
  }, [])

  const assignUtils = useCallback(
    (
      translations: CombineWithExternalTranslationsReturn,
      locale?: string
    ) => {
      translationsRef.current = translations
      if (locale) {
        localeRef.current = locale
      }
      Object.assign(translations, { formatMessage: fM, renderMessage: rM })
      return translations
    },
    [fM, rM]
  )

  return { assignUtils }
}

export function combineWithExternalTranslations({
  translation,
  messages,
  locale,
}: CombineWithExternalTranslationsArgs): CombineWithExternalTranslationsReturn {
  let combined = {
    ...translation,
  } as CombineWithExternalTranslationsReturn

  if (messages) {
    if (Object.keys(defaultLocales).some((locale) => messages[locale])) {
      if (messages[locale]) {
        combined = messages[locale]
      }
    }

    for (const key in messages as TranslationCustomLocales) {
      combined[key] = { ...translation[key], ...messages[key] }
    }
  }

  return combined
}

export function formatMessage(
  id: TranslationId | TranslationIdAsFunction,
  args?: TranslationArguments,
  messages?: TranslationCustomLocales,
  locale?: string,
  messageFormatter?: ICUFormatMessage,
  valueTokens?: TranslationValueTokens
) {
  let str = undefined

  if (typeof id === 'string') {
    let found = false
    if (messages[id]) {
      str = messages[id]
      found = true
    } else if (id?.includes?.('.')) {
      const keys = id.split('.')
      for (const key of keys) {
        if (messages[key]) {
          messages = messages[key]
        } else {
          break
        }
      }
      if (typeof messages === 'string') {
        str = messages
        found = true
      }
    }
    if (!found && typeof id === 'string') {
      // Raw strings passed directly (e.g. already-resolved translations) are not missing keys.
      if (translationKeyPattern.test(id)) {
        warn(
          `formatMessage: Could not resolve translation key "${id}". It may be missing or incorrectly formatted.`
        )
      }
      str = id
    }
  } else if (typeof id === 'function') {
    str = id(messages)
  }

  if (typeof str === 'string') {
    if (args && messageFormatter && messageFormatter.isICU(str)) {
      try {
        const result = messageFormatter.format(
          str,
          valueTokens ? tokenizeICUValues(str, args, valueTokens) : args,
          locale || LOCALE
        )

        if (Array.isArray(result)) {
          return (
            <>
              {result.map((part, i) => (
                <Fragment key={i}>{part as ReactNode}</Fragment>
              ))}
            </>
          )
        }

        return result
      } catch (e) {
        warn(
          `formatMessage: ICU formatting failed for "${typeof id === 'string' ? id : '(function)'}":`,
          e
        )

        return typeof id === 'string' ? id : str
      }
    }

    let hasTagHandlers = false

    for (const t in args) {
      if (typeof args[t] === 'function' && str.includes(`<${t}>`)) {
        hasTagHandlers = true
        continue
      }

      const value = typeof args[t] === 'function' ? args[t]() : args[t]
      const regex = new RegExp(`{${escapeRegexChars(t)}}`, 'g')
      // A replacer function inserts the value as-is, so `$&` and friends
      // in the value are not treated as replacement patterns.
      str = str.replace(regex, () =>
        valueTokens
          ? createValueToken(String(value), valueTokens)
          : String(value)
      )
    }

    // Warn about unreplaced placeholders (e.g. missing variables).
    // Exclude {br} which is handled by renderWithFormatting.
    const unreplaced = str.match(/\{(\w+)\}/g)?.filter((p) => p !== '{br}')
    if (unreplaced?.length > 0) {
      warn(
        `formatMessage: Unreplaced placeholder(s) ${unreplaced.join(', ')} in "${typeof id === 'string' ? id : '(function)'}".`
      )
    }

    if (hasTagHandlers) {
      return renderTags(str, args, valueTokens)
    }
  }

  return str ?? id
}

const valueTokenPattern = /x\uE000[a-z0-9]*\uE001\d+\uE000x/g

// Values are replaced by tokens that formatting markers do not match,
// so they can be restored as plain text after the message is formatted.
function createValueToken(
  value: string,
  valueTokens: TranslationValueTokens
) {
  const nonce = Math.random().toString(36).slice(2)
  const token = `x\uE000${nonce}\uE001${valueTokens.size}\uE000x`
  valueTokens.set(token, value)
  return token
}

function tokenizeICUValues(
  message: string,
  args: TranslationArguments,
  valueTokens: TranslationValueTokens
) {
  const result = { ...args }

  for (const key in args) {
    const value = args[key]

    // Arguments such as select or plural need the original value
    const isFormatArgument = new RegExp(
      `\\{\\s*${escapeRegexChars(key)}\\s*,`
    ).test(message)

    if (typeof value === 'string' && !isFormatArgument) {
      result[key] = createValueToken(value, valueTokens)
    }
  }

  return result
}

export function restoreValueTokens(
  node: ReactNode,
  valueTokens: TranslationValueTokens
): ReactNode {
  if (typeof node === 'string') {
    return node.replace(
      valueTokenPattern,
      (token) => valueTokens.get(token) ?? token
    )
  }

  if (Array.isArray(node)) {
    return node.map((child) => restoreValueTokens(child, valueTokens))
  }

  if (isValidElement<{ children?: ReactNode; href?: unknown }>(node)) {
    const { children, href } = node.props
    const props: { children?: ReactNode; href?: ReactNode } = {}

    if (typeof href === 'string') {
      props.href = restoreValueTokens(href, valueTokens)
    }

    if (children !== undefined) {
      props.children = restoreValueTokens(children, valueTokens)
    }

    return cloneElement(node, props)
  }

  return node
}

export function renderMessage(
  text: string | Array<ReactNode>
): string | ReactNode {
  let element = text

  if (typeof text === 'string') {
    element = text.split('{br}')
  }

  if (Array.isArray(element)) {
    return element.map((item, index) => (
      <Fragment key={index}>
        {item}
        <br />
      </Fragment>
    ))
  }

  return text
}

function renderTags(
  str: string,
  args: Record<string, unknown>,
  valueTokens?: TranslationValueTokens
): ReactNode {
  const TAG_RE = /<(\w+)>([\s\S]*?)<\/\1>/
  const parts: ReactNode[] = []
  let remaining = str
  let match: RegExpExecArray | null

  while ((match = TAG_RE.exec(remaining)) !== null) {
    const [fullMatch, tagName, content] = match

    if (match.index > 0) {
      parts.push(remaining.slice(0, match.index))
    }

    const handler = args[tagName]
    if (typeof handler === 'function') {
      parts.push(
        handler(
          valueTokens ? restoreValueTokens(content, valueTokens) : content
        )
      )
    } else {
      parts.push(fullMatch)
    }

    remaining = remaining.slice(match.index + fullMatch.length)
  }

  if (remaining) {
    parts.push(remaining)
  }

  if (parts.length === 1 && typeof parts[0] === 'string') {
    return parts[0]
  }

  return (
    <>
      {parts.map((part, i) => (
        <Fragment key={i}>{part}</Fragment>
      ))}
    </>
  )
}
