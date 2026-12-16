import type { PropertiesTableProps } from '../../shared/types'
import {
  amountFontSizeProperty,
  animateProperty,
  auxiliarySizeProperty,
  auxiliaryWeightProperty,
  colorizeBySignProperty,
  currencyPositionProperty,
  currencyProperty,
  decimalsProperty,
  mainSizeProperty,
  mainWeightProperty,
  pickNumberFormatProps,
  spacingProperties,
  elementProperty,
} from './StatDocsUtils'
import { NumberFormatCurrencyProperties } from '../number-format/NumberFormatDocs'

export const NumberProperties: PropertiesTableProps = {
  ...pickNumberFormatProps(NumberFormatCurrencyProperties, [
    'value',
    'currency',
    'currencyDisplay',
    'currencyPosition',
    'decimals',
    'rounding',
    'signDisplay',
    'compact',
    'prefix',
    'suffix',
    'locale',
    'srLabel',
    'skeleton',
    'options',
  ]),
  currency: currencyProperty,
  currencyPosition: currencyPositionProperty,
  decimals: decimalsProperty,
  children: {
    doc: 'The value to format, as an alternative to `value`. Only used when `value` is not set.',
    type: ['string', 'number'],
    status: 'optional',
  },
  percent: {
    doc: 'Formats the value as a percentage.',
    type: 'boolean',
    status: 'optional',
  },
  fontSize: amountFontSizeProperty,
  mainSize: mainSizeProperty,
  mainWeight: mainWeightProperty,
  auxiliaryWeight: auxiliaryWeightProperty,
  auxiliarySize: auxiliarySizeProperty,
  colorizeBySign: colorizeBySignProperty,
  animate: animateProperty,
  element: elementProperty,
  '[Space](/web/layout-and-typography/layout/space/properties)':
    spacingProperties,
}
