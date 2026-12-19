import { useContext } from 'react'
import type { AllHTMLAttributes, ReactNode } from 'react'
import { clsx } from 'clsx'

// Components
import FormStatus from '../form-status/FormStatus'
import IconPrimary from '../icon-primary/IconPrimary'
import type { IconIcon } from '../icon/Icon'
import { createSkeletonClass } from '../skeleton/SkeletonHelper'

// Icons
import checkIcon from '../../icons/check'
import calendarIcon from '../../icons/calendar'
import pinIcon from '../../icons/pin'

// Shared
import Context from '../../shared/Context'
import type { SkeletonShow } from '../skeleton/Skeleton'
import { extendPropsWithContext } from '../../shared/component-helper'
import AlignmentHelper from '../../shared/AlignmentHelper'
import TimelineContext from './TimelineContext'

export type TimelineItemState = 'completed' | 'current' | 'upcoming'

export type TimelineItemProps = {
  /**
   * Override icon displaying on the left side (Not recommended). Defaults to `check` for state `completed`, `pin` for state `current`, and `calendar` for state `upcoming`.
   */
  icon?: IconIcon

  /**
   * Alt label describing the icon provided.
   */
  iconAlt?: string

  /**
   * Title of the Timeline item.
   */
  title: ReactNode

  /**
   * Subtitle of the Timeline item, displayed below the `title`. Also supports passing an array of subtitles. The subtitle is usually a date of the timeline item.
   */
  subtitle?: ReactNode | ReactNode[]

  /**
   * Info message, displayed in a [FormStatus of state information](/web/components/form-status#info), below the `subtitle` if it exists.
   */
  infoMessage?: ReactNode

  /**
   * The component state. Options: `completed` | `current` | `upcoming`.
   */
  state: TimelineItemState

  /**
   * If set to `true`, an overlaying skeleton with animation will be shown.
   */
  skeleton?: SkeletonShow
}

export type TimelineItemAllProps = TimelineItemProps &
  Omit<AllHTMLAttributes<HTMLLIElement>, 'title' | 'name'>

const timelineItemDefaultProps: Partial<TimelineItemAllProps> = {}

const TimelineItem = (localProps: TimelineItemAllProps) => {
  // Every component should have a context
  const context = useContext(Context)
  const timelineContext = useContext(TimelineContext)

  // Extract additional props from global context
  const allProps = extendPropsWithContext(
    localProps,
    timelineItemDefaultProps,
    { skeleton: context?.skeleton },
    context?.TimelineItem,
    timelineContext
  )

  const {
    icon,
    iconAlt,
    title,
    subtitle,
    infoMessage,
    state,
    skeleton,
    className,
    ...props
  } = allProps

  const skeletonClasses = createSkeletonClass('font', skeleton, context)
  const classes = clsx(
    'dnb-timeline__item',
    skeletonClasses,
    `dnb-timeline__item--${state}`,
    className
  )

  return (
    <li
      className={classes}
      aria-current={state === 'current' ? 'step' : undefined}
      {...props}
    >
      <TimelineItemLabel
        state={state}
        title={title}
        icon={icon}
        iconAlt={iconAlt}
        skeleton={skeleton}
        translations={
          context.translation.TimelineItem as TimeLineIconAltTranslations
        }
      />
      <TimelineItemContent
        subtitle={subtitle}
        infoMessage={infoMessage}
        skeleton={skeleton}
      />
    </li>
  )
}

// Label

type TimelineItemLabelProps = TimeLineIconProps & TimelineItemTitleProps

const TimelineItemLabel = ({
  title,
  ...iconProps
}: TimelineItemLabelProps) => {
  return (
    <span className="dnb-timeline__item__label">
      <TimelineItemIcon {...iconProps} />
      <TimelineItemTitle title={title} />
    </span>
  )
}

type TimeLineIconProps = Pick<
  TimelineItemProps,
  'icon' | 'iconAlt' | 'state' | 'skeleton'
> & { translations: TimeLineIconAltTranslations }

type TimeLineIconAltTranslations = {
  altLabelCompleted: string
  altLabelCurrent: string
  altLabelUpcoming: string
}

const TimelineItemIcon = ({
  icon,
  state,
  iconAlt,
  skeleton,
  translations,
}: TimeLineIconProps) => {
  const { altLabelCompleted, altLabelCurrent, altLabelUpcoming } =
    translations

  const icons: Record<TimelineItemState, IconIcon> = {
    completed: checkIcon,
    current: pinIcon,
    upcoming: calendarIcon,
  }

  const labels: Record<TimelineItemState, string> = {
    completed: altLabelCompleted,
    current: altLabelCurrent,
    upcoming: altLabelUpcoming,
  }

  const currentIcon = icon || icons[state]
  const currentAltLabel = iconAlt || labels[state]

  return (
    <span className="dnb-timeline__item__label__icon">
      <AlignmentHelper pseudoElementOnly />
      {!skeleton && currentIcon && (
        <IconPrimary
          icon={currentIcon}
          alt={currentAltLabel}
          size={state === 'completed' ? 'small' : undefined}
          skeleton={skeleton}
        />
      )}
    </span>
  )
}

type TimelineItemTitleProps = Pick<TimelineItemProps, 'title'>

const TimelineItemTitle = ({ title }: TimelineItemTitleProps) => {
  return <span className="dnb-timeline__item__label__title">{title}</span>
}

// Content

type TimeLineItemContentProps = Pick<
  TimelineItemProps,
  'subtitle' | 'infoMessage' | 'skeleton'
>

const TimelineItemContent = ({
  subtitle,
  infoMessage,
  skeleton,
}: TimeLineItemContentProps) => {
  const renderSubtitles = () => {
    if (!subtitle) {
      return null
    }

    if (Array.isArray(subtitle)) {
      return subtitle.map((subtitle, i) => (
        <TimelineItemSubtitle key={i} subtitle={subtitle} />
      ))
    }
    return <TimelineItemSubtitle subtitle={subtitle} />
  }

  return (
    <div className="dnb-timeline__item__content">
      {renderSubtitles()}
      {infoMessage && (
        <FormStatus
          text={infoMessage}
          state="information"
          className="dnb-timeline__item__content__info"
          stretch
          skeleton={skeleton}
        />
      )}
    </div>
  )
}

type TimelineItemSubtitleProps = {
  subtitle: ReactNode
}

const TimelineItemSubtitle = ({ subtitle }: TimelineItemSubtitleProps) => (
  <div className="dnb-timeline__item__content__subtitle">{subtitle}</div>
)

export default TimelineItem
