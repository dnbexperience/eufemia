import type { NumberFormatAllProps } from './NumberFormatBase'
import { formatNumber } from './utils'
import { withFormatter } from './withFormatter'

export type NumberFormatNumberProps = Omit<
  NumberFormatAllProps,
  'currency' | 'currencyDisplay' | 'currencyPosition'
>

const NumberFormatNumber = withFormatter<NumberFormatNumberProps>(
  'NumberFormat.Number',
  formatNumber
)

export default NumberFormatNumber
