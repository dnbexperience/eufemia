import { createContext } from 'react'
import type { DlProps } from '../../../../elements/Dl'

export type SummaryListContextProps = {
  /**
   * Use `grid`, `horizontal` or `vertical`. Defaults to `vertical`.
   */
  layout?: DlProps['layout']
  isNested?: boolean
  verifyChild?: () => void
}

const SummaryListContext = createContext<
  SummaryListContextProps | undefined
>(undefined)

export default SummaryListContext
