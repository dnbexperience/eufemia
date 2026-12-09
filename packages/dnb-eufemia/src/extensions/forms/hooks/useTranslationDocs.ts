import type { PropertiesTableProps } from '../../../shared/types'

/**
 * Documentation for the useTranslation hook parameters.
 *
 * The useTranslation hook provides localized strings and translation utilities
 * for Forms components. It merges custom translations with built-in forms locales.
 */
export const useTranslationParameters: PropertiesTableProps = {
  messages: {
    doc: 'Custom translation messages to merge with built-in forms translations. Can be a flat object or locale-keyed object.',
    type: ['FormsTranslation', 'Record<locale, FormsTranslation>'],
    status: 'optional',
  },
  fallbackLocale: {
    doc: 'Locale to use when translations are missing in the current locale. Defaults to "nb-NO".',
    type: 'string',
    status: 'optional',
  },
}

/**
 * Documentation for the useTranslation hook return values.
 *
 * Returns utility functions for formatting messages, plus translation
 * string objects for each Forms domain (Field, Section, Wizard, Iterate).
 */
export const useTranslationReturns: PropertiesTableProps = {
  formatMessage: {
    doc: 'Formats a translation key with ICU MessageFormat syntax. Supports pluralization, select, and variable interpolation.',
    type: '(id: string, values?: Record<string, unknown>) => string',
    status: 'required',
  },
  renderMessage: {
    doc: 'Renders a string with line breaks. It converts `{br}` to a JSX line break.',
    type: '(message: string | Array<React.ReactNode>) => React.ReactNode',
    status: 'required',
  },
  countries: {
    doc: 'Array of country names in the current locale, for use in country selection components.',
    type: 'Array<string>',
    status: 'required',
  },
  Field: {
    doc: 'Translation string object for Field.* components. Contains keys such as `errorRequired`, `errorPattern`, and component-specific labels, error messages, and placeholders.',
    type: 'object',
    status: 'required',
  },
  SectionViewContainer: {
    doc: 'Translation string object for Form.Section.ViewContainer, such as `editButton`.',
    type: 'object',
    status: 'required',
  },
  SectionEditContainer: {
    doc: 'Translation string object for Form.Section.EditContainer, such as `doneButton` and `cancelButton`.',
    type: 'object',
    status: 'required',
  },
  Step: {
    doc: 'Translation string object for Wizard steps, such as `summaryTitle`. The Wizard buttons use `WizardEditButton`, `WizardPreviousButton` and `WizardNextButton`.',
    type: 'object',
    status: 'required',
  },
  IterateArray: {
    doc: 'Translation string object for Iterate.Array, such as `errorMinItems`. The Iterate containers use `IterateViewContainer`, `IterateEditContainer` and `IteratePushContainer`.',
    type: 'object',
    status: 'required',
  },
}
