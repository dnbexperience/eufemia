import { createContext } from 'react'
import type { SyntheticEvent } from 'react'
import type { ChipChangeEvent, ChipGroupProps, ChipValue } from './types'

type ChipGroupContextValue = Pick<
  ChipGroupProps,
  | 'name'
  | 'variant'
  | 'size'
  | 'selectionMode'
  | 'disabled'
  | 'readOnly'
  | 'skeleton'
> & {
  value?: ChipValue
  values: ChipValue[]
  invalid: boolean
  describedBy?: string
  onChange: (event: ChipChangeEvent) => void
  /** Called before a removable chip is removed. */
  prepareRemove: (event: SyntheticEvent) => void
  /** Called when a chip unmounts. */
  chipUnmounted: () => void
}

export default createContext<ChipGroupContextValue | undefined>(undefined)
