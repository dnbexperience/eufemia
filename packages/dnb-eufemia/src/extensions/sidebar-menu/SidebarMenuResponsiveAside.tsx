import { useRef, useState } from 'react'
import type {
  ComponentPropsWithRef,
  CSSProperties,
  HTMLAttributes,
  ReactNode,
} from 'react'
import { clsx } from 'clsx'
import ScrollView from '../../components/scroll-view/ScrollView'
import type { ScrollViewAllProps } from '../../components/scroll-view/ScrollView'
import useCombinedRef from '../../shared/helpers/useCombinedRef'
import useId from '../../shared/helpers/useId'
import useIsomorphicLayoutEffect from '../../shared/helpers/useIsomorphicLayoutEffect'
import SidebarMenuResizeHandle from './SidebarMenuResizeHandle'
import type { SidebarMenuResizeHandleProps } from './SidebarMenuResizeHandle'
import { SidebarMenuResponsiveInline } from './SidebarMenuResponsive'
import type { SidebarMenuResponsiveInlineProps } from './SidebarMenuResponsive'
import {
  SidebarMenuResponsiveAsideContext,
  useSidebarMenuResponsiveContext,
} from './SidebarMenuResponsiveContext'

export type SidebarMenuResponsiveAsideProps = Omit<
  ComponentPropsWithRef<'aside'>,
  'children'
> & {
  children: ReactNode
  /** Width of the full inline sidebar. Default: 18rem. */
  expandedWidth?: SidebarMenuResponsiveInlineProps['expandedWidth']
  /** Width reserved while the inline sidebar is compact. Minimum and default: 4rem. */
  compactWidth?: SidebarMenuResponsiveInlineProps['compactWidth']
  /** Show the embedded full-width toggle. Default: true. Keep an external restore control available. */
  showToggle?: SidebarMenuResponsiveInlineProps['showToggle']
  /** Enables the inline ResizeHandle. Default: false. */
  resizable?: boolean
  /** Properties forwarded to the ScrollView. */
  scrollViewProps?: Omit<ScrollViewAllProps, 'children'>
  /** Properties forwarded to the content wrapper inside ScrollView. */
  contentProps?: HTMLAttributes<HTMLDivElement>
  /** Properties forwarded to ResizeHandle. */
  resizeHandleProps?: Omit<
    SidebarMenuResizeHandleProps,
    'cssProperty' | 'scopeSelector' | 'targetRef'
  >
  /** Called when the width reserved by the inline sidebar changes. */
  onWidthChange?: (width: number) => void
}

export default function SidebarMenuResponsiveAside({
  children,
  expandedWidth = '18rem',
  compactWidth = '4rem',
  showToggle = true,
  resizable = false,
  scrollViewProps,
  contentProps,
  resizeHandleProps,
  onWidthChange,
  className,
  id,
  ref,
  style,
  ...props
}: SidebarMenuResponsiveAsideProps) {
  const asideRef = useRef<HTMLElement>(null)
  const [inlineElement, setInlineElement] =
    useState<HTMLDivElement | null>(null)
  const [scrollView, setScrollView] = useState<HTMLDivElement | null>(null)
  const [hasOverflow, setHasOverflow] = useState(false)
  const combinedRef = useCombinedRef(ref, asideRef)
  const scrollViewRef = useCombinedRef(scrollViewProps?.ref, setScrollView)
  const internalId = useId(id)
  const { collapseInline, scopeId } = useSidebarMenuResponsiveContext()
  const {
    className: scrollViewClassName,
    interactive = 'auto',
    scrollbarGutter = 'stable',
    ...restScrollViewProps
  } = scrollViewProps ?? {}
  const { className: contentClassName, ...restContentProps } =
    contentProps ?? {}
  const {
    className: resizeHandleClassName,
    minWidth = 240,
    onCollapse,
    ...restResizeHandleProps
  } = resizeHandleProps ?? {}

  useIsomorphicLayoutEffect(() => {
    if (!scrollView) {
      return undefined
    }

    const update = () => {
      setHasOverflow(scrollView.scrollHeight > scrollView.clientHeight)
    }
    update()
    if (typeof ResizeObserver === 'undefined') {
      return undefined
    }

    const observer = new ResizeObserver(update)
    observer.observe(scrollView)
    if (scrollView.firstElementChild) {
      observer.observe(scrollView.firstElementChild)
    }
    return () => observer.disconnect()
  }, [scrollView])

  useIsomorphicLayoutEffect(() => {
    if (!onWidthChange) {
      return undefined
    }
    if (!inlineElement) {
      onWidthChange(0)
      return undefined
    }

    const reportWidth = () => {
      onWidthChange(inlineElement.getBoundingClientRect().width)
    }
    reportWidth()
    if (typeof ResizeObserver === 'undefined') {
      return undefined
    }
    const observer = new ResizeObserver(reportWidth)
    observer.observe(inlineElement)
    return () => observer.disconnect()
  }, [inlineElement, onWidthChange])

  return (
    <SidebarMenuResponsiveAsideContext value={true}>
      <SidebarMenuResponsiveInline
        ref={setInlineElement}
        expandedWidth={expandedWidth}
        compactWidth={compactWidth}
        showToggle={showToggle}
      >
        <aside
          {...props}
          id={internalId}
          ref={combinedRef}
          className={clsx('dnb-sidebar-menu-responsive-aside', className)}
          data-sidebar-menu-responsive-resizable={resizable || undefined}
          style={
            {
              '--sidebar-menu-resize-min-width': `${minWidth}px`,
              ...style,
            } as CSSProperties
          }
        >
          <ScrollView
            {...restScrollViewProps}
            ref={scrollViewRef}
            style={{
              overscrollBehaviorY: hasOverflow ? 'contain' : 'auto',
              ...scrollViewProps?.style,
            }}
            className={clsx(
              'dnb-sidebar-menu-responsive-aside__scroll-view',
              scrollViewClassName
            )}
            interactive={interactive}
            scrollbarGutter={scrollbarGutter}
          >
            <div
              {...restContentProps}
              className={clsx(
                'dnb-sidebar-menu-responsive-aside__content',
                contentClassName
              )}
            >
              {children}
            </div>
          </ScrollView>
          {resizable && (
            <SidebarMenuResizeHandle
              {...restResizeHandleProps}
              className={clsx(
                'dnb-sidebar-menu-responsive-aside__resize-handle',
                resizeHandleClassName
              )}
              targetRef={asideRef}
              scopeSelector={`[data-sidebar-menu-responsive-provider="${scopeId}"]`}
              cssProperty="--sidebar-menu-runtime-expanded-width"
              minWidth={minWidth}
              aria-controls={
                restResizeHandleProps['aria-controls'] ?? internalId
              }
              onCollapse={() => {
                onCollapse?.()
                collapseInline()
              }}
            />
          )}
        </aside>
      </SidebarMenuResponsiveInline>
    </SidebarMenuResponsiveAsideContext>
  )
}
