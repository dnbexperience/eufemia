import {
  Children,
  cloneElement,
  isValidElement,
  useEffect,
  useContext,
  useMemo,
  useRef,
} from 'react'
import type { HTMLAttributes } from 'react'
import { clsx } from 'clsx'
import type { ListVariant } from './ListContext'
import { ListContext } from './ListContext'
import type { StackProps as FlexProps } from '../flex/Stack'
import FlexContainer from '../flex/Stack'
import type { SkeletonShow } from '../Skeleton'
import HeightAnimation, {
  supportsOpenOnFind,
} from '../height-animation/HeightAnimation'
import SharedContext from '../../shared/Context'
import { useSharedState } from '../../shared/helpers/useSharedState'
import type { ListShowMoreButtonSharedState } from './ListShowMoreButton'
import withComponentMarkers from '../../shared/helpers/withComponentMarkers'
import useCombinedRef from '../../shared/helpers/useCombinedRef'

export type ListContainerProps = {
  /**
   * The `id` of the list element. When used with `visibleCount`, a `List.ShowMoreButton` with the same `id` expands and collapses the list.
   */
  id?: string
  /**
   * Select the internal Flex layout engine. Defaults to `css`. Use `legacy` only as a temporary compatibility fallback while migrating an existing custom list integration.
   * Default: `'css'`
   */
  layoutEngine?: FlexProps['layoutEngine']
  /**
   * Define the HTML element used for the list. Defaults to `ul`. Change the `element` of the items too, so the markup stays valid.
   * Default: `'ul'`
   */
  element?: FlexProps['element']
  /**
   * Limits the number of visible child items. When used without an `id`, the list is always capped at this count. When paired with `List.ShowMoreButton` via a shared `id`, the list starts collapsed and expands to show all items on toggle. Hidden items stay mounted in the DOM to preserve internal state (e.g. open accordions). The list is wrapped in a `HeightAnimation` so expand/collapse transitions are animated.
   */
  visibleCount?: number
  /**
   * Makes items hidden by `visibleCount` findable with browser find-in-page. Matching content is revealed and expands a list connected to `List.ShowMoreButton`. Defaults to `true` when `visibleCount` is used.
   * Default: `true`
   */
  openOnFind?: boolean
  /**
   * Defines the appearance of the list items. Only `basic` is available. Defaults to `basic`.
   * Default: `'basic'`
   */
  variant?: ListVariant
  /**
   * When `true`, adds row gap between items so each row keeps its own outline and border radius instead of running edge-to-edge.
   */
  separated?: boolean
  /**
   * Applies alternating row background colors to the list items. Use `true` or `odd` to color odd items, or `even` to color even items.
   * Default: `false`
   */
  striped?: boolean | 'odd' | 'even'
  /**
   * When `true`, applies skeleton font styling to all child items. Individual items can override this with their own `skeleton` prop.
   */
  skeleton?: SkeletonShow
  /**
   * When `true`, all child items are visually dimmed and interaction is prevented. Individual items can override this with their own `disabled` prop.
   */
  disabled?: boolean
} & Omit<FlexProps, 'layoutEngine' | 'element'>

function ListContainer(props: ListContainerProps) {
  const {
    className,
    children,
    visibleCount,
    openOnFind = true,
    variant = 'basic',
    separated = false,
    striped = false,
    skeleton,
    disabled,
    layoutEngine = 'css',
    wrapChildrenInSpace = false,
    ref,
    ...rest
  } = props
  const containerRef = useRef<HTMLElement>(null)
  const combinedRef = useCombinedRef(ref, containerRef)

  const parentContext = useContext(ListContext)
  const globalContext = useContext(SharedContext)
  const appliedSkeleton =
    skeleton ?? parentContext?.skeleton ?? globalContext?.skeleton
  const appliedDisabled = disabled ?? parentContext?.disabled

  const hasVisibleCount =
    typeof visibleCount === 'number' &&
    Number.isFinite(visibleCount) &&
    visibleCount > 0

  const hasToggle = hasVisibleCount && props.id !== undefined

  const { data: toggleData, update: updateToggle } =
    useSharedState<ListShowMoreButtonSharedState>(
      hasToggle ? props.id : undefined,
      { expanded: false }
    )

  const expanded = hasToggle ? (toggleData?.expanded ?? false) : false
  const shouldLimit = hasVisibleCount && !expanded
  const canOpenOnFind = openOnFind && supportsOpenOnFind()

  useEffect(() => {
    const element = containerRef.current
    if (!element || !canOpenOnFind || !shouldLimit) {
      return undefined
    }

    const hiddenItems = Array.from(
      element.querySelectorAll<HTMLElement>(':scope > [hidden]')
    )
    hiddenItems.forEach((item) => {
      item.setAttribute('hidden', 'until-found')
    })

    const handleBeforeMatch = (event: Event) => {
      ;(event.currentTarget as HTMLElement).removeAttribute('hidden')
      updateToggle({ expanded: true })
    }
    hiddenItems.forEach((item) => {
      item.addEventListener('beforematch', handleBeforeMatch)
    })

    return () => {
      hiddenItems.forEach((item) => {
        item.removeEventListener('beforematch', handleBeforeMatch)
      })
    }
  }, [canOpenOnFind, shouldLimit, updateToggle])

  const renderedChildren = useMemo(() => {
    if (!hasVisibleCount) {
      return children
    }

    const childArray = Children.toArray(children)

    if (!shouldLimit) {
      return childArray
    }

    return childArray.map((child, index) => {
      if (index < visibleCount) {
        return child
      }

      if (isValidElement<HTMLAttributes<HTMLElement>>(child)) {
        return cloneElement(child, {
          hidden: true,
        })
      }

      return null
    })
  }, [children, hasVisibleCount, shouldLimit, visibleCount])

  const listContent = (
    <FlexContainer
      element="ul"
      ref={combinedRef}
      layoutEngine={layoutEngine}
      rowGap={separated ? 'small' : false}
      wrap={false}
      wrapChildrenInSpace={wrapChildrenInSpace}
      className={clsx(
        'dnb-list',
        'dnb-list__container',
        variant && `dnb-list--variant-${variant}`,
        separated && 'dnb-list--separated',
        striped && 'dnb-list--striped',
        striped === 'even' && 'dnb-list--striped-even',
        className
      )}
      {...rest}
    >
      {renderedChildren}
    </FlexContainer>
  )

  return (
    <ListContext
      value={{
        variant,
        separated,
        skeleton: appliedSkeleton,
        disabled: appliedDisabled,
      }}
    >
      {hasToggle ? (
        <HeightAnimation>{listContent}</HeightAnimation>
      ) : (
        listContent
      )}
    </ListContext>
  )
}

withComponentMarkers(ListContainer, {
  _supportsSpacingProps: true,
})

export default ListContainer
