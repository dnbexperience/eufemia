import { createContext } from 'react'
import type { RefObject } from 'react'
import type { Path } from '../../types'
import type { SnapshotName } from './Snapshot'

export type SnapshotMap = RefObject<Map<Path, unknown>>

export type SnapshotContextState = {
  /**
   * A unique name for the sliced snapshot area.
   */
  name: SnapshotName
  setMountedField: (
    path: Path,
    { isMounted }: { isMounted: boolean }
  ) => void
}

const SnapshotContext = createContext<SnapshotContextState>(null)

export default SnapshotContext
