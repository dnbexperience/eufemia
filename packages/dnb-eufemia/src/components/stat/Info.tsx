import { useContext } from 'react'
import type { HTMLProps, JSX } from 'react'
import { clsx } from 'clsx'
import type { SpacingProps } from '../../shared/types'
import { warn } from '../../shared/component-helper'
import type { SkeletonShow } from '../skeleton/Skeleton'
import StatValueContext from './StatValueContext'
import StatRootContext from './StatRootContext'
import { TextInternal as Text } from './Text'
import withComponentMarkers from '../../shared/helpers/withComponentMarkers'

const infoContextValue = {
  useBasisSize: true,
  defaultMainWeight: 'regular',
} as const

type InfoOwnProps = {
  /**
   * Define the HTML element of the component. Defaults to `span`.
   */
  element?: keyof JSX.IntrinsicElements
  /**
   * Info color style variant.
   * Default: `"subtle"`
   */
  variant?: 'plain' | 'subtle' | 'prominent'
  /**
   * Applies skeleton loading state.
   */
  skeleton?: SkeletonShow
}

export type InfoProps = Omit<
  HTMLProps<HTMLElement>,
  keyof InfoOwnProps | 'ref'
> &
  InfoOwnProps &
  SpacingProps

function Info(props: InfoProps) {
  const { inRoot } = useContext(StatRootContext)

  const {
    children,
    id = null,
    element: Element = 'span',
    className = null,
    style = null,
    variant = 'subtle',
    skeleton = null,
    ...rest
  } = props

  if (!inRoot) {
    warn('Stat.Info should be used inside Stat.Root')
  }

  return (
    <Text
      {...rest}
      id={id}
      element={Element}
      className={clsx(
        'dnb-stat',
        'dnb-stat__info',
        `dnb-stat__info--${variant}`,
        className
      )}
      style={style}
      skeleton={skeleton}
      textClassName={false}
    >
      <StatValueContext value={infoContextValue}>
        {children}
      </StatValueContext>
    </Text>
  )
}

withComponentMarkers(Info, {
  _supportsSpacingProps: true,
})

export default Info
