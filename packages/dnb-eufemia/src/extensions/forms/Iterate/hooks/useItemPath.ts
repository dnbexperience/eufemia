import { useContext } from 'react'
import IterateItemContext from '../IterateItemContext'
import usePath from '../../hooks/usePath'
import type { Path } from '../../types'

export default function useItemPath(itemPath: Path) {
  const { makeIteratePath } = usePath()
  const iterateItemContext = useContext(IterateItemContext)

  // Resolve against the parent iterate path the same way fields do,
  // so section paths, "//" and "../" give a real absolute path.
  // A parent that iterates over an itemPath already has an absolute path.
  const nestedIteratePath = iterateItemContext?.nestedIteratePath
  const absolutePath =
    itemPath &&
    iterateItemContext &&
    (nestedIteratePath
      ? makeIteratePath(itemPath, nestedIteratePath, {
          omitSectionPath: true,
        })
      : makeIteratePath(itemPath))

  return { absolutePath }
}
