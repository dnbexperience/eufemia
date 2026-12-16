import type {
  NumberFormatAllProps,
  NumberFormatProps,
} from './NumberFormatBase'
import { formatCurrency } from './utils'
import { withFormatter } from './withFormatter'

export type NumberFormatCurrencyProps = Omit<
  NumberFormatAllProps,
  'compact'
> & {
  /**
   * Currency code (ISO 4217) or `true` to use the `currency` of the Provider, which is `NOK` by default. Defaults to `true` when using `NumberFormat.Currency`. Uses two decimals by default.
   */
  currency?: NumberFormatProps['currency']
  /**
   * Shortens any number or currency including an abbreviation. Available on both `NumberFormat.Number` and `NumberFormat.Currency`. It gives you zero decimal by default `decimals={0}`. Use either `short` or `long`. If `true` is given, locales that end with `no`, `nb` or `nn` (such as `nb-NO`) use `long` for values below 1 000 000 and `short` from 1 000 000. Other locales use `short`. For a currency, the long form only shows when `currencyDisplay` is `name`.
   */
  compact?: NumberFormatProps['compact']
}

const NumberFormatCurrency = withFormatter<NumberFormatCurrencyProps>(
  'NumberFormat.Currency',
  formatCurrency,
  { currency: true }
)

export default NumberFormatCurrency
