import type {
  NumberFormatAllProps,
  NumberFormatProps,
} from './NumberFormatBase'
import { formatNumber } from './utils'
import { withFormatter } from './withFormatter'

export type NumberFormatNumberProps = Omit<
  NumberFormatAllProps,
  'currency' | 'currencyDisplay' | 'currencyPosition' | 'compact'
> & {
  /**
   * Shortens any number or currency including an abbreviation. Available on both `NumberFormat.Number` and `NumberFormat.Currency`. It gives you zero decimal by default `decimals={0}`. Use either `short` or `long`. If `true` is given, locales that end with `no`, `nb` or `nn` (such as `nb-NO`) use `long` for values below 1 000 000 and `short` from 1 000 000. Other locales use `short`. For a currency, the long form only shows when `currencyDisplay` is `name`.
   */
  compact?: NumberFormatProps['compact']
}

const NumberFormatNumber = withFormatter<NumberFormatNumberProps>(
  'NumberFormat.Number',
  formatNumber
)

export default NumberFormatNumber
