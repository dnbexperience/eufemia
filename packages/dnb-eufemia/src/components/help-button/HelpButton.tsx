/**
 * Web HelpButton Component
 *
 */

import { useContext } from 'react'
import type { ReactElement, ReactNode } from 'react'
import Context from '../../shared/Context'
import Dialog from '../dialog/Dialog'
import HelpButtonInstance from './HelpButtonInstance'
import type { ButtonProps } from '../button/Button'
import { extendPropsWithContext } from '../../shared/component-helper'
import withComponentMarkers from '../../shared/helpers/withComponentMarkers'

const helpButtonDefaultProps: Partial<HelpButtonProps> = {
  variant: 'secondary',
  iconPosition: 'left',
}

export type HelpButtonProps = {
  /**
   * Accepts a function that returns a valid React Element. See example below.
   */
  render?: (children: ReactNode, props: ButtonProps) => ReactElement
} & ButtonProps

export default function HelpButton(localProps: HelpButtonProps) {
  const context = useContext(Context)
  const props = extendPropsWithContext(localProps, helpButtonDefaultProps)

  const { children, render, ...params } = props

  if (params.size === 'small') {
    params.bounding = true
  }

  if (params.icon === null) {
    params.icon = 'question'
  }

  if (children) {
    if (!params.title) {
      params.title = context.getTranslation(props).HelpButton.title
    }

    if (typeof render === 'function') {
      return render(children, params)
    }

    return <Dialog triggerProps={params}>{children}</Dialog>
  }

  return <HelpButtonInstance {...params} />
}

withComponentMarkers(HelpButton, { _supportsSpacingProps: true })
