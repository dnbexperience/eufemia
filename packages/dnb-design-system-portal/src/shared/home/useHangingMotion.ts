import { useCallback, useLayoutEffect, useRef } from 'react'
import type mountHangingMotion from './hangingMotion'
import {
  isChristmasSeason,
  isHomePlay,
  loadHomePlay,
} from './play/homePlay'

export default function useHangingMotion() {
  const ref = useRef<HTMLDivElement>(null)
  const query = useRef<(value: string) => void>(() => undefined)
  const onQuery = useCallback((value: string) => query.current(value), [])
  const enter = useRef(
    typeof document !== 'undefined' &&
      document.documentElement.hasAttribute('data-portal-ready')
  )

  useLayoutEffect(() => {
    const root = ref.current
    const updateOffset = () => {
      root.style.setProperty(
        '--anchor-offset',
        root.getBoundingClientRect().top + window.scrollY + 'px'
      )
    }
    updateOffset()
    root.dataset.motionReady = ''
    const resize = new ResizeObserver(updateOffset)
    resize.observe(root)
    resize.observe(root.previousElementSibling)

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)')
    let disposed = false
    let pending: Promise<void> | undefined
    let playRevision = 0
    let requestedPlay: string | undefined
    let physics: ReturnType<typeof mountHangingMotion> | undefined
    let pointer: PointerEvent | undefined
    let latest: PointerEvent | undefined
    let entranceTimer: ReturnType<typeof setTimeout>

    const load = (event?: PointerEvent) => {
      if (
        event?.type === 'pointerdown' &&
        event.button === 0 &&
        (event.target as Element).closest('[data-home-specimen]')
      ) {
        pointer = latest = event
      }
      if (reduced.matches || physics) {
        return Promise.resolve()
      }
      if (pending) {
        return pending
      }
      pending = import('./hangingMotion')
        .then(
          (motion) => motion.default,
          () => null
        )
        .then((mount) => {
          if (!mount || disposed || reduced.matches) {
            return
          }
          physics = mount(
            root,
            enter.current && root.style.visibility === 'hidden'
          )
          if (pointer) {
            physics.down(pointer)
            if (latest !== pointer) {
              physics.move(latest)
            }
          }
        })
        .catch(() => {
          // Brand, appearance and settings controls remain available.
        })
        .finally(() => {
          clearTimeout(entranceTimer)
          pending = undefined
          root.style.removeProperty('visibility')
        })
      return pending
    }
    query.current = (value) => {
      const command = value.trim().toLowerCase()
      const next = isHomePlay(command)
        ? command
        : isChristmasSeason()
          ? 'christmas'
          : ''
      if (reduced.matches || next === requestedPlay) {
        return
      }
      requestedPlay = next
      const revision = ++playRevision
      const module = loadHomePlay(next)
      if (!module) {
        physics?.setPlay()
      } else {
        void Promise.all([module, load()])
          .then(([effect]) => {
            if (
              !disposed &&
              revision === playRevision &&
              !reduced.matches
            ) {
              if (physics) {
                physics.setPlay(effect.default, next === 'christmas')
              } else {
                requestedPlay = undefined
              }
            }
          })
          .catch(() => {
            if (revision === playRevision) {
              requestedPlay = undefined
            }
          })
      }
    }
    const onMotionChange = () => {
      if (!reduced.matches) {
        void load()
        query.current('')
      } else {
        requestedPlay = undefined
        playRevision++
      }
    }
    reduced.addEventListener('change', onMotionChange)
    if (enter.current && !reduced.matches) {
      root.style.visibility = 'hidden'
      entranceTimer = setTimeout(
        () => root.style.removeProperty('visibility'),
        300
      )
    }
    void load()
    query.current('')
    const move = (event: PointerEvent) => {
      if (pointer?.pointerId === event.pointerId) {
        latest = event
      }
    }
    const release = (event: PointerEvent) => {
      if (pointer?.pointerId === event.pointerId) {
        pointer = latest = undefined
      }
    }
    const preventSelection = (event: Event) => {
      if (pointer && !reduced.matches) {
        event.preventDefault()
      }
    }
    root.addEventListener('pointerdown', load)
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', release)
    window.addEventListener('pointercancel', release)
    document.addEventListener('selectstart', preventSelection)
    return () => {
      disposed = true
      query.current = () => undefined
      clearTimeout(entranceTimer)
      resize.disconnect()
      physics?.destroy()
      reduced.removeEventListener('change', onMotionChange)
      root.removeEventListener('pointerdown', load)
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', release)
      window.removeEventListener('pointercancel', release)
      document.removeEventListener('selectstart', preventSelection)
    }
  }, [])

  return { ref, onQuery }
}
