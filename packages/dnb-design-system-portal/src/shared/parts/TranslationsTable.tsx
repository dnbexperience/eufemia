import { useMemo } from 'react'
import styled from '@emotion/styled'
import { Anchor, P, Table, Td, Th, Tr } from '@dnb/eufemia/src'
import { extendDeep, warn } from '@dnb/eufemia/src/shared/component-helper'
import globalTranslations from '@dnb/eufemia/src/shared/locales'
import formsTranslations from '@dnb/eufemia/src/extensions/forms/constants/locales'
import chatTranslations from '@dnb/eufemia/src/extensions/chat/constants/locales'
import { FormattedCode } from './PropertiesTable'
import type { Translation } from '@dnb/eufemia/src/shared/Context'
import { mergeTranslations } from '@dnb/eufemia/src/shared'
import svSE from '@dnb/eufemia/src/shared/locales/sv-SE'
import svSE_forms from '@dnb/eufemia/src/extensions/forms/constants/locales/sv-SE'
import svSE_forms_countries from '@dnb/eufemia/src/shared/constants/locales/countries/sv-SE'
import daDK from '@dnb/eufemia/src/shared/locales/da-DK'
import daDK_forms from '@dnb/eufemia/src/extensions/forms/constants/locales/da-DK'
import daDK_forms_countries from '@dnb/eufemia/src/shared/constants/locales/countries/da-DK'
import svSE_chat from '@dnb/eufemia/src/extensions/chat/constants/locales/sv-SE'
import daDK_chat from '@dnb/eufemia/src/extensions/chat/constants/locales/da-DK'
import { languageDisplayNames } from '../../core/ChangeLocale'

const additionalTranslations = mergeTranslations(
  svSE,
  svSE_forms,
  svSE_forms_countries,
  svSE_chat,
  daDK,
  daDK_forms,
  daDK_forms_countries,
  daDK_chat
)

const StyledTable = styled(Table)`
  td {
    white-space: nowrap;
  }

  /* Stack each key with its translations on small screens */
  @media screen and (max-width: 40em) {
    &,
    tbody,
    tr {
      display: block;
    }

    thead {
      position: absolute;
      width: 1px;
      height: 1px;
      overflow: hidden;
      clip-path: inset(50%);
    }

    &&& td {
      display: block;
      white-space: normal;
      overflow-wrap: anywhere;
    }

    &&& td[data-locale] {
      padding-top: 0;

      &::before {
        /* Hide the label from screen readers, which read the column
        header. The first line is for browsers without this syntax. */
        content: attr(data-locale);
        content: attr(data-locale) / '';
        display: block;
        font-size: var(--font-size-small);
        color: var(--token-color-text-neutral-alternative);
      }
    }
  }
`

export default function TranslationsTable({
  localeKey,
  source = null,
}: {
  localeKey?: string | Array<string>
  source?: Record<string, Translation>
}) {
  source = useMemo(() => {
    return (
      source ||
      Object.assign(
        extendDeep(
          {},
          globalTranslations,
          formsTranslations,
          chatTranslations
        ),
        additionalTranslations
      )
    )
  }, [source])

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
      <Tr key={key} role="row">
        <Td role="cell">
          <FormattedCode variant="prop">{key}</FormattedCode>
        </Td>
        {Object.entries(values).map(([locale, value], i) => {
          return (
            <Td key={i + locale} role="cell" data-locale={locale}>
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
        <StyledTable
          border={false}
          // Keep the table semantics when CSS stacks the rows on small screens
          role="table"
        >
          <thead>
            <Tr role="row">
              <Th role="columnheader">Key</Th>
              {locales.map((locale) => {
                const { status } = languageDisplayNames[locale]
                return (
                  <Th key={locale} role="columnheader">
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
