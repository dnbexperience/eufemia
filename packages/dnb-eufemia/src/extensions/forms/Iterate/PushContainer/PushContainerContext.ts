import { createContext } from 'react'
import type { RefObject } from 'react'
import type { Path } from '../../types'
import type { ContainerMode } from '../Array'

type PushContainerContext = {
  /**
   * The path to the array to add the new item to. Required when `itemPath` is not given.
   */
  path: Path
  /**
   * The path to the item in a nested array, to add the new item to. Required when `path` is not given.
   */
  itemPath: Path
  entries?: Array<unknown>
  commitHandleRef: RefObject<() => void>
  switchContainerMode?: (mode: ContainerMode) => void
}

const PushContainerContext = createContext<PushContainerContext>(null)

export default PushContainerContext
