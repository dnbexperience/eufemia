import { useContext, useMemo } from 'react'
import Context from '../../shared/Context'
import type { SkeletonShow } from '../Skeleton'

/**
 * Returns the shared context that a List part passes on to its content.
 *
 * The parts always render the context with this value, also without
 * skeleton, so the content stays mounted when the skeleton state changes.
 * The value only changes when the context or the skeleton state changes,
 * so the content does not re-render on every render of the part.
 */
export default function useSkeletonContext(skeleton: SkeletonShow) {
  const context = useContext(Context)

  return useMemo(
    () =>
      skeleton || (skeleton === false && context.skeleton)
        ? { ...context, skeleton }
        : context,
    [context, skeleton]
  )
}
