import { useCallback } from 'react'
import Button from '../button/Button'
import type { ButtonProps } from '../button/Button'
import ChevronDown from '../../icons/chevron_down'
import ChevronUp from '../../icons/chevron_up'
import { useSharedState } from '../../shared/helpers/useSharedState'
import useTranslation from '../../shared/useTranslation'
import withComponentMarkers from '../../shared/helpers/withComponentMarkers'

export type ListShowMoreButtonSharedState = {
  expanded: boolean
}

export type ListShowMoreButtonProps = {
  /**
   * Shared identifier that links this button to a `List.Container` with the same `id`. Controls the expanded/collapsed state via `useSharedState`.
   */
  id: string
  /**
   * Button label shown when the list is collapsed. Defaults to the localized `List.showMore` translation.
   */
  showMore?: string
  /**
   * Button label shown when the list is expanded. Defaults to the localized `List.showLess` translation.
   */
  showLess?: string
} & Omit<ButtonProps, 'id' | 'text' | 'icon' | 'onClick' | 'variant'>

function ListShowMoreButton(props: ListShowMoreButtonProps) {
  const { id, showMore, showLess, ...rest } = props

  const {
    List: {
      showMore: showMoreTranslation,
      showLess: showLessTranslation,
    } = {},
  } = useTranslation()

  const resolvedShowMore = showMore ?? showMoreTranslation
  const resolvedShowLess = showLess ?? showLessTranslation

  const { data, update } = useSharedState<ListShowMoreButtonSharedState>(
    id,
    {
      expanded: false,
    }
  )

  const expanded = data?.expanded ?? false

  const handleClick = useCallback(() => {
    update({ expanded: !expanded })
  }, [expanded, update])

  return (
    <Button
      variant="tertiary"
      text={expanded ? resolvedShowLess : resolvedShowMore}
      icon={expanded ? ChevronUp : ChevronDown}
      iconPosition="right"
      aria-expanded={expanded}
      aria-controls={typeof id === 'string' ? id : undefined}
      {...rest}
      onClick={handleClick}
    />
  )
}

withComponentMarkers(ListShowMoreButton, {
  _supportsSpacingProps: true,
})

export default ListShowMoreButton
