import type { ReactNode } from 'react'
import ValueProviderContext from './ValueProviderContext'
import type { Path, ValueProps } from '../../types'
import useValueProvider from './useValueProvider'
import withComponentMarkers from '../../../../shared/helpers/withComponentMarkers'

export type ValueProviderProps = {
  /**
   * Contents.
   */
  children: ReactNode
  /**
   * Overwrite properties of nested Value.* components. The keys are matched against the last segment of the `path` of each Value component, e.g. `{ firstName: { label: "Name" } }`.
   */
  overwriteProps?: {
    [key: Path]: ValueProps
  }
} & ValueProps

function ValueProviderProvider(props: ValueProviderProps) {
  const { children, ...restProps } = props
  const providerValue = useValueProvider(restProps)

  return (
    <ValueProviderContext value={providerValue}>
      {children}
    </ValueProviderContext>
  )
}

withComponentMarkers(ValueProviderProvider, {
  _supportsSpacingProps: 'passthrough',
})

export default ValueProviderProvider
