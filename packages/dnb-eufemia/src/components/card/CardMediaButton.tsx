import { useContext, useEffect, useRef, useState } from 'react'
import type { MouseEvent, RefObject } from 'react'
import { clsx } from 'clsx'
import Button from '../button/Button'
import type { ButtonProps } from '../button/Button'
import type { ButtonClickEvent } from '../button/types'
import Icon from '../icon/Icon'
import play from '../../icons/dnb/play'
import pause from '../../icons/dnb/pause'
import Context from '../../shared/Context'
import useMediaQuery from '../../shared/useMediaQuery'
import withComponentMarkers from '../../shared/helpers/withComponentMarkers'

type PlaybackClickHandler = (
  event: MouseEvent<HTMLButtonElement>
) => void | boolean

export type CardMediaButtonProps = Omit<
  ButtonProps,
  'href' | 'type' | 'icon' | 'transitionState' | 'onClick'
> & {
  /**
   * Accessible play label. Defaults to the translated Card.playTitle for background video. Provide a label describing the media when using a custom player.
   */
  playTitle?: string
  /**
   * Accessible pause label. Defaults to the translated Card.pauseTitle for background video. Provide a label describing the media when using a custom player.
   */
  pauseTitle?: string
  /**
   * Required with playing: handle playback in your player and update playing from its playback events. With videoRef, runs before toggling video playback; return false or preventDefault() to cancel the toggle. Video playback resumes from the current position.
   */
  onClick?: PlaybackClickHandler
} & (
    | {
        /**
         * Stable ref attached to the video element. Required unless playing is provided. Mount the video and control together. After a render commits, the control detects replacement video elements, removes old listeners, and applies playback preferences to the new element. Native play, pause, ended, emptied, and error events update the control. Cannot be combined with playing.
         */
        videoRef: RefObject<HTMLVideoElement | null>
        /**
         * Only available with videoRef. Automatically plays muted video when reduced motion is not requested. Enabling reduced motion pauses playback. Manual playback remains available. A browser may block autoplay.
         * Default: `true`
         */
        autoPlay?: boolean
        playing?: never
      }
    | {
        /**
         * Current playback state for a custom player, such as Lottie. Use with onClick instead of videoRef. The application owns playback, reduced-motion preferences, loading, and errors. The control only displays this state. Cannot be combined with videoRef or autoPlay.
         */
        playing: boolean
        /**
         * Required with playing: handle playback in your player and update playing from its playback events. With videoRef, runs before toggling video playback; return false or preventDefault() to cancel the toggle. Video playback resumes from the current position.
         */
        onClick: PlaybackClickHandler
        videoRef?: never
        autoPlay?: never
      }
  )

const playbackIcon = Icon.transition({
  play: (props) =>
    play({
      ...props,
      style: { ...props?.style, translate: '0.0625rem 0' },
    }),
  pause,
})

function CardMediaButton(props: CardMediaButtonProps) {
  const context = useContext(Context)
  const {
    videoRef,
    playing: controlledPlaying,
    autoPlay = true,
    playTitle,
    pauseTitle,
    onClick,
    className,
    title,
    ...rest
  } = props
  const [videoPlaying, setVideoPlaying] = useState(false)
  const playing = controlledPlaying ?? videoPlaying
  const allowMotion = useMediaQuery({
    query: '(prefers-reduced-motion: no-preference)',
  })
  const translations = context.getTranslation(props).Card
  const binding = useRef<{
    video: HTMLVideoElement | null
    allowMotion: boolean
    autoPlay: boolean
    cleanup: () => void
  }>(undefined)

  // Ref values change during commit, so inspect the element after every render.
  useEffect(() => {
    const video = videoRef?.current ?? null
    const previous = binding.current
    if (
      previous?.video === video &&
      previous.allowMotion === allowMotion &&
      previous.autoPlay === autoPlay
    ) {
      return
    }
    previous?.cleanup()
    const events = ['play', 'pause', 'ended', 'emptied', 'error'] as const
    const update = () =>
      setVideoPlaying(
        Boolean(video && !video.paused && !video.ended && !video.error)
      )
    events.forEach((event) => video?.addEventListener(event, update))
    binding.current = {
      video,
      allowMotion,
      autoPlay,
      cleanup: () => {
        events.forEach((event) =>
          video?.removeEventListener(event, update)
        )
      },
    }
    update()

    if (!video) {
      return
    }
    if (!allowMotion) {
      video.pause()
    } else if (autoPlay && video.muted) {
      // Autoplay may be blocked. Keep the manual control available.
      video.play().catch(() => undefined)
    }
  })

  useEffect(
    () => () => {
      binding.current?.cleanup()
      binding.current = undefined
    },
    []
  )

  return (
    <Button
      variant="tertiary"
      bounding
      title={
        title ??
        (playing
          ? (pauseTitle ?? translations.pauseTitle)
          : (playTitle ?? translations.playTitle))
      }
      space={0}
      {...rest}
      className={clsx('dnb-card__media-button', className)}
      type="button"
      icon={
        <Icon
          icon={playbackIcon}
          transitionState={playing ? 'pause' : 'play'}
          size="default"
          style={{ width: '1rem', height: '1rem' }}
        />
      }
      onClick={({ event }: ButtonClickEvent) => {
        if (
          onClick?.(event as MouseEvent<HTMLButtonElement>) === false ||
          event.defaultPrevented
        ) {
          return
        }
        const video = videoRef?.current
        if (!video) {
          return
        }
        if (video.paused) {
          video.play().catch(() => undefined)
        } else {
          video.pause()
        }
      }}
    />
  )
}

withComponentMarkers(CardMediaButton, { _supportsSpacingProps: true })

export default CardMediaButton
