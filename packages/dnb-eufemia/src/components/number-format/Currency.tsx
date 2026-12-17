import type { NumberFormatAllProps } from './NumberFormatBase'
import { formatCurrency } from './utils'
import { withFormatter } from './withFormatter'

export type NumberFormatCurrencyProps = NumberFormatAllProps

const NumberFormatCurrency = withFormatter<NumberFormatCurrencyProps>(
  'NumberFormat.Currency',
  formatCurrency,
  { currency: true }
)

export default NumberFormatCurrency
