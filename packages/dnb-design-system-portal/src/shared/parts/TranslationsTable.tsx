import { useMemo } from 'react'
import styled from '@emotion/styled'
import { Anchor, P, Table, Td, Th, Tr } from '@dnb/eufemia/src'
import { extendDeep, warn } from '@dnb/eufemia/src/shared/component-helper'
import globalTranslations from '@dnb/eufemia/src/shared/locales'
import formsTranslations from '@dnb/eufemia/src/extensions/forms/constants/locales'
import chatTranslations from '@dnb/eufemia/src/extensions/chat/constants/locales'
import { FormattedCode } from './PropertiesTable'
import type { Translation } from '@dnb/eufemia/src/shared/Context'
import svSE from '@dnb/eufemia/src/shared/locales/sv-SE'
import svSE_forms from '@dnb/eufemia/src/extensions/forms/constants/locales/sv-SE'
import svSE_forms_countries from '@dnb/eufemia/src/shared/constants/locales/countries/sv-SE'
import daDK from '@dnb/eufemia/src/shared/locales/da-DK'
import daDK_forms from '@dnb/eufemia/src/extensions/forms/constants/locales/da-DK'
import daDK_forms_countries from '@dnb/eufemia/src/shared/constants/locales/countries/da-DK'
import svSE_chat from '@dnb/eufemia/src/extensions/chat/constants/locales/sv-SE'
import daDK_chat from '@dnb/eufemia/src/extensions/chat/constants/locales/da-DK'
import { languageDisplayNames } from '../../core/ChangeLocale'

const translationSources = {
  components: [
    globalTranslations,
    svSE,
    svSE_forms_countries,
    daDK,
    daDK_forms_countries,
  ],
  forms: [formsTranslations, svSE_forms, daDK_forms],
  chat: [chatTranslations, svSE_chat, daDK_chat],
}

type TranslationSource = keyof typeof translationSources

const defaultSources: Array<TranslationSource> = [
  'components',
  'forms',
  'chat',
]

const StyledTable = styled(Table)`
  td {
    white-space: nowrap;
  }
`

export default function TranslationsTable({
  localeKey,
  source = null,
  sources = defaultSources,
}: {
  localeKey?: string | Array<string>
  source?: Record<string, Translation>
  /**
   * Which translation files to read when no `source` is given.
   * Use `['components']` when a key name also exists in Forms, but the page documents the base component.
   */
  sources?: Array<TranslationSource>
}) {
  const sourcesKey = sources.join()
  source = useMemo(() => {
    return (
      source ||
      extendDeep(
        {},
        ...sourcesKey
          .split(',')
          .flatMap((name) => translationSources[name])
      )
    )
  }, [source, sourcesKey])

  const entries = {}
  const allowList = {}
  const localeKeys = (
    Array.isArray(localeKey) ? localeKey : [localeKey]
  ).map((key) => {
    if (key.includes('.')) {
      const first = key.split('.')[0]
      allowList[first] = allowList[first] || []
      allowList[first].push(key)
      return first
    }

    return key
  })

  const addToEntries = (key, translation, locale, localeKey) => {
    key = `${localeKey}.${key}`
    if (allowList[localeKey] && !allowList[localeKey].includes(key)) {
      return
    }
    entries[key] = Object.assign(entries[key] || {}, {
      [locale]: translation,
    })
  }

  Object.entries(source).forEach(([locale, translations]) => {
    localeKeys.forEach((localeKey) => {
      const translationsObj = translations[localeKey]
      if (!translationsObj) {
        warn(
          `TranslationsTable: Could not find any translations for key: "${localeKey}", perhaps you misspelled the key's name?`
        )
        return
      }
      Object.entries(translationsObj).forEach(([key, translation]) => {
        if (typeof translation === 'object') {
          const nestedKey = `${localeKey}.${key}`
          Object.entries(translation).forEach(([key, translation]) => {
            addToEntries(key, translation, locale, nestedKey)
          })
        } else {
          addToEntries(key, translation, locale, localeKey)
        }
      })
    })
  })

  const locales = Object.keys(source)
  const tableRows = Object.entries(entries).map(([key, values]) => {
    return (
      <Tr key={key}>
        <Td>
          <FormattedCode variant="prop">{key}</FormattedCode>
        </Td>
        {Object.entries(values).map(([locale, value], i) => {
          return (
            <Td key={i + locale}>
              {typeof value === 'string' ? (
                value
              ) : (
                <pre>{JSON.stringify(value, null, 2)}</pre>
              )}
            </Td>
          )
        })}
      </Tr>
    )
  })

  if (tableRows.length == 0) {
    warn(
      `TranslationsTable: Not able to find any translations for input : "${localeKey}", hence not rendering the translations table.`
    )
    return
  }

  return (
    <>
      <P>
        More info about translations can be found in the{' '}
        <Anchor href="/web/styling-and-themes/configuration/localization/">
          general localization
        </Anchor>{' '}
        and{' '}
        <Anchor href="/web/forms/localization/">
          Eufemia Forms localization
        </Anchor>{' '}
        docs.
      </P>
      <Table.ScrollView bottom="medium">
        <StyledTable border={false}>
          <thead>
            <Tr>
              <Th>Key</Th>
              {locales.map((locale) => {
                const { status } = languageDisplayNames[locale]
                return (
                  <Th key={locale}>
                    {locale}
                    {status ? ` (${status})` : null}
                  </Th>
                )
              })}
            </Tr>
          </thead>
          <tbody>{tableRows}</tbody>
        </StyledTable>
      </Table.ScrollView>
    </>
  )
}
