/**
 * Web RadioGroup Context
 *
 */

import { createContext } from 'react'
import type { SyntheticEvent } from 'react'

import type { RadioGroupLabelPosition, RadioGroupSize } from './RadioGroup'
import type { SkeletonShow } from '../skeleton/Skeleton'

export type RadioGroupContextValue = {
  name?: string
  value?: string
  size?: RadioGroupSize
  disabled?: boolean
  readOnly?: boolean
  labelPosition?: RadioGroupLabelPosition
  skeleton?: SkeletonShow
  onChange?: (args: { value: string; event: SyntheticEvent }) => void
}

const RadioGroupContext = createContext<RadioGroupContextValue>({})

export default RadioGroupContext
