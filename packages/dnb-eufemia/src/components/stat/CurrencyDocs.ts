import type { PropertiesTableProps } from '../../shared/types'
import { NumberFormatCurrencyProperties } from '../number-format/NumberFormatDocs'
import {
  currencyPositionProperty,
  currencyProperty,
  SharedValueProperties,
} from './StatDocsUtils'

export const CurrencyProperties: PropertiesTableProps = {
  currency: currencyProperty,
  currencyDisplay: NumberFormatCurrencyProperties.currencyDisplay,
  currencyPosition: currencyPositionProperty,
  children: {
    doc: 'The value to format, as an alternative to `value`. Only used when `value` is not set.',
    type: ['string', 'number'],
    status: 'optional',
  },
  ...SharedValueProperties,
}
