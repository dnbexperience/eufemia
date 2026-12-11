import type { HomePlay } from './play/homePlay'

const clamp = (value: number, min: number, max: number) =>
  Math.max(min, Math.min(max, value))
const gravity = 3200
const reboundHeight = (speed: number, length: number) =>
  Math.min(length * 0.45, (speed ** 2 / (2 * gravity)) * 0.3)

export default function mountHangingMotion(
  root: HTMLDivElement,
  enter = false
) {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)')
  const items = Array.from(
    root.querySelectorAll<HTMLElement>('[data-hanging-item]')
  ).map((element) => ({
    element,
    rope: element.querySelector('path'),
    angle: 0,
    velocity: 0,
    balance: 0,
    balanceVelocity: 0,
    pitch: 0,
    pitchVelocity: 0,
    lift: 0,
    releasedAt: undefined as number | undefined,
    drop: undefined as
      | {
          height: number
          rebound: number
          speed: number
          elapsed: number
          duration: number
          fall?: { x: number; y: number; vx: number }
          onReturn?: () => void
        }
      | undefined,
    length: (element.firstElementChild as HTMLElement).offsetHeight,
  }))
  const findItem = (target: EventTarget) => {
    const element = (target as Element).closest('[data-hanging-item]')
    return items.find((item) => item.element === element)
  }
  const measureLength = (item: (typeof items)[number]) =>
    Math.max(
      1,
      (item.element.firstElementChild as HTMLElement).offsetHeight -
        item.lift
    )
  let drag:
    | {
        item: (typeof items)[number]
        x: number
        y: number
        pointer: number
        moved: boolean
        touch: boolean
        anchorX: number
        anchorY: number
        gripX: number
        gripY: number
        pitch: number
        edge: number
        capture: Element
        lastTime: number
        lastX: number
        lastY: number
        speedX: number
        speed: number
      }
    | undefined
  let frame = 0
  let previous = 0
  let suppressClick = false
  let visible = true
  let suspended = false
  let restorePose: (() => void) | undefined
  let play: HomePlay | undefined
  let playTime = 0
  let returning: Animation[] = []
  let playArea = root.getBoundingClientRect()
  let playBounds: Array<{ left: number; right: number; origin: number }> =
    []

  const transition = (element: Element, before: Keyframe) => {
    const animation = element.animate([before], {
      duration: 650,
      easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
    })
    animation.onfinish = () => {
      returning = returning.filter((effect) => effect !== animation)
      animation.cancel()
      // Restart compositing after the temporary effect without rewinding idle motion.
      element.getAnimations().forEach((idle) => {
        const startTime = idle.startTime
        if ('animationName' in idle && startTime !== null) {
          idle.startTime = startTime
        }
      })
    }
    return animation
  }
  const paint = (item: (typeof items)[number]) => {
    item.element.style.setProperty('--swing', item.angle + 'rad')
    item.element.style.setProperty('--balance', item.balance + 'rad')
    item.element.style.setProperty('--pitch', item.pitch + 'rad')
    item.element.style.setProperty('--lift-y', item.lift + 'px')
    const maxBend = Math.min(18, (item.length + item.lift) * 0.08)
    const bend = clamp(
      -Math.sin(item.angle) * Math.max(0, -item.lift) * 0.6 -
        item.velocity * 5,
      -maxBend,
      maxBend
    )
    item.element.style.setProperty(
      '--rope-curve',
      String(Math.min(1, Math.abs(bend) / 2))
    )
    item.rope?.setAttribute('d', 'M32 0 Q' + (32 + bend) + ' 50 32 100')
  }
  const tick = (time: number, snap = false) => {
    const dt = snap
      ? 0
      : Math.min((time - previous) / 1000 || 1 / 60, 1 / 30)
    previous = time
    let moving = false
    for (const [index, item] of items.entries()) {
      if (!item.element.hasAttribute('data-active')) {
        continue
      }
      if (
        play?.pose &&
        (drag?.item !== item || (drag.touch && !drag.moved))
      ) {
        const pose = play.pose(
          playTime,
          index,
          item.length,
          playArea.width,
          playArea.height,
          playBounds[index]
        )
        const resume = Math.min(
          1,
          (playTime - (item.releasedAt ?? -1)) / 0.65
        )
        const blend = snap
          ? 1
          : (1 - Math.exp(-dt * 14)) * resume * resume * (3 - 2 * resume)
        const bounds = playBounds[index]
        const previousAngle = item.angle
        item.angle += (pose.angle - item.angle) * blend
        item.velocity = snap
          ? 0
          : item.velocity +
            ((item.angle - previousAngle) / dt - item.velocity) * blend
        item.lift += (pose.lift - item.lift) * blend
        item.balance += ((pose.balance ?? 0) - item.balance) * blend
        item.pitch += ((pose.pitch ?? 0) - item.pitch) * blend
        const swingX = Math.sin(item.angle) * (item.length + item.lift)
        const target =
          (pose.x ?? 0) -
          (play.space === 'page' ? playBounds[index].origin : 0) +
          swingX
        const travel = play.overflow
          ? target
          : clamp(target, bounds.left, bounds.right)
        const targetX = play.fixedAnchors ? 0 : travel - swingX
        const fromX =
          parseFloat(item.element.style.getPropertyValue('--travel-x')) ||
          0
        item.element.style.setProperty(
          '--travel-x',
          fromX + (targetX - fromX) * resume + 'px'
        )
        item.drop = undefined
        paint(item)
        moving = true
        continue
      }
      const drop = item.drop
      if (drop && drop.elapsed < 0) {
        drop.elapsed += dt
        moving = true
        continue
      }
      const held = drag?.item === item && (drag.moved || !drag.touch)
      if (!held) {
        if (!drop?.fall) {
          item.velocity +=
            (-(gravity / item.length) * Math.sin(item.angle) -
              item.velocity * 1.2) *
            dt
          item.angle += item.velocity * dt
        }
        // A little delayed leveling lets the control settle independently of its rope.
        const target = clamp(item.angle * 0.3, -0.12, 0.12)
        item.balanceVelocity +=
          ((target - item.balance) * 35 - item.balanceVelocity * 4) * dt
        item.balance += item.balanceVelocity * dt
        item.pitchVelocity +=
          (-item.pitch * 90 - item.pitchVelocity * 16) * dt
        item.pitch += item.pitchVelocity * dt
        if (!drop) {
          item.lift *= Math.exp(-dt * 4)
        }
        if (drop) {
          drop.elapsed += dt
          if (drop.fall) {
            const time = drop.elapsed
            const { y, vx } = drop.fall
            const x = drop.fall.x + vx * time
            const fallY = y + drop.speed * time + (gravity / 2) * time ** 2
            const radius = Math.hypot(x, fallY)
            item.angle = Math.atan2(x, fallY)
            item.lift = Math.min(0, radius - item.length)
            item.velocity = clamp(
              (vx * fallY - x * (drop.speed + gravity * time)) /
                radius ** 2,
              -2,
              2
            )
            if (radius >= item.length) {
              const impact =
                (vx * x + (drop.speed + gravity * time) * fallY) / radius
              drop.rebound = reboundHeight(impact, item.length)
              drop.duration = drop.elapsed
              drop.fall = undefined
            }
          }
          if (drop.elapsed < drop.duration && !drop.fall) {
            item.lift =
              Math.sign(drop.height) *
              (-Math.abs(drop.height) +
                drop.speed * drop.elapsed +
                (gravity / 2) * drop.elapsed ** 2)
          } else if (!drop.fall && drop.elapsed >= drop.duration) {
            let elapsed = drop.elapsed - drop.duration
            let height = drop.rebound
            // The same gravity sets the timing of every smaller rebound.
            while (height > 0.5) {
              const duration = Math.sqrt((8 * height) / gravity)
              if (elapsed < duration) {
                const progress = elapsed / duration
                item.lift = -4 * height * progress * (1 - progress)
                break
              }
              elapsed -= duration
              height *= 0.3
            }
            if (height <= 0.5) {
              item.lift = 0
              item.drop = undefined
            }
          }
        }
      }
      paint(item)
      if (
        drop?.onReturn &&
        (Math.abs(item.lift) <= Math.abs(drop.height) * 0.1 ||
          (!drop.fall && drop.elapsed >= drop.duration))
      ) {
        const { onReturn } = drop
        drop.onReturn = undefined
        onReturn()
      }
      const active =
        held ||
        Math.abs(item.angle) +
          Math.abs(item.velocity) +
          Math.abs(item.balance) +
          Math.abs(item.balanceVelocity) +
          Math.abs(item.pitch) +
          Math.abs(item.pitchVelocity) +
          Math.abs(item.lift) +
          (item.drop ? 1 : 0) >
          0.002
      moving ||= active
      if (!active) {
        const parts = Array.from(item.element.children)
        const before = parts.map((part) => {
          const { transform, translate } = getComputedStyle(part)
          return { transform, translate, offset: 0 }
        })
        item.element.removeAttribute('data-active')
        parts.forEach((part, index) => {
          returning.push(transition(part, before[index]))
        })
      }
    }
    playTime += dt
    frame = moving && !suspended ? requestAnimationFrame(tick) : 0
  }
  const wake = () => {
    if (!frame && !reduced.matches && !suspended) {
      previous = 0
      frame = requestAnimationFrame(tick)
    }
  }
  const updateVisibility = () => {
    const modal = !!document.querySelector('[aria-modal="true"]')
    suspended = !visible || document.hidden || modal
    root
      .closest('[data-portal-home]')
      .toggleAttribute('data-motion-hidden', suspended)
    if (modal && !reduced.matches && !restorePose) {
      const poses = items.flatMap(({ element }) =>
        Array.from(element.children, (child) => {
          const part = child as HTMLElement
          const style = getComputedStyle(part)
          const matrix = new DOMMatrix(style.transform)
          return {
            part,
            transform: part.style.transform,
            translate: part.style.translate,
            animationName: part.style.animationName,
            animations: part.getAnimations().map((animation) => ({
              animation,
              effect: animation.effect,
              currentTime: animation.currentTime,
              name:
                'animationName' in animation
                  ? animation.animationName
                  : undefined,
              resume: animation.playState === 'running',
            })),
            frozenTransform: element.hasAttribute('data-active')
              ? style.transform
              : `matrix(${[matrix.a, matrix.b, matrix.c, matrix.d, matrix.e, matrix.f].join(',')})`,
            frozenTranslate: style.translate,
          }
        })
      )
      // Paused animations still retain layers in Safari. Release them while the page moves.
      poses.forEach(({ animations }) =>
        animations.forEach(({ animation, name, resume }) => {
          if (name === undefined) {
            if (resume) {
              animation.pause()
            }
            animation.effect = null
          }
        })
      )
      poses.forEach(({ part, frozenTransform, frozenTranslate }) => {
        part.style.transform = frozenTransform
        part.style.translate = frozenTranslate
        part.style.animationName = 'none'
      })
      restorePose = () => {
        poses.forEach(({ part, transform, translate, animationName }) => {
          part.style.transform = transform
          part.style.translate = translate
          part.style.animationName = animationName
        })
        // Recreate CSS effects because WebKit loses their keyframes after detaching them.
        poses.forEach(({ part, animations }) => {
          const restored = part.getAnimations()
          animations.forEach(
            ({ animation, effect, name, currentTime, resume }) => {
              if (name !== undefined) {
                const idle = restored.find(
                  (entry) =>
                    'animationName' in entry &&
                    entry.animationName === name
                )
                if (idle) {
                  idle.currentTime = currentTime
                }
              } else {
                animation.effect = effect
                if (resume) {
                  animation.play()
                }
              }
            }
          )
        })
      }
    } else if (!modal && restorePose) {
      restorePose()
      restorePose = undefined
    }
    if (suspended) {
      cancelAnimationFrame(frame)
      frame = 0
    } else if (
      items.some(({ element }) => element.hasAttribute('data-active'))
    ) {
      wake()
    }
  }
  const intersection = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting
    updateVisibility()
  })
  intersection.observe(root)
  const modals = new MutationObserver(updateVisibility)
  modals.observe(document.body, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: ['aria-modal'],
  })
  document.addEventListener('visibilitychange', updateVisibility)
  const startItem = (item: (typeof items)[number]) => {
    if (!item.element.hasAttribute('data-active')) {
      // Transfer the compositor pose to the drag physics without moving the grip.
      const rope = new DOMMatrix(
        getComputedStyle(item.element.firstElementChild).transform
      )
      const specimen = new DOMMatrix(
        getComputedStyle(
          item.element.querySelector('[data-home-specimen]')
        ).transform
      )
      item.length = (
        item.element.firstElementChild as HTMLElement
      ).offsetHeight
      item.angle = -Math.atan2(rope.m12, rope.m11)
      item.lift = (Math.hypot(rope.m21, rope.m22) - 1) * item.length
      item.balance =
        Math.atan2(specimen.m12, specimen.m11) -
        (parseFloat(
          getComputedStyle(item.element).getPropertyValue('--tilt')
        ) *
          Math.PI) /
          180 +
        item.angle
      item.pitch = Math.atan2(specimen.m23, specimen.m33)
      item.element.dataset.active = ''
      paint(item)
    }
  }
  const down = (event: PointerEvent) => {
    if (event.button !== 0 || reduced.matches || drag) {
      return
    }
    suppressClick = false
    const item = findItem(event.target)
    if (item) {
      item.length = measureLength(item)
      startItem(item)
      returning.forEach((animation) => animation.cancel())
      returning = []
      item.velocity = item.balanceVelocity = 0
      item.pitchVelocity = 0
      item.drop = undefined
      item.releasedAt = undefined
      const box = item.element
        .querySelector('[data-home-specimen]')
        .getBoundingClientRect()
      const capture = event.target as Element
      const anchor = item.element.getBoundingClientRect()
      const radius = item.length + item.lift
      const gripX =
        event.clientX - anchor.left - Math.sin(item.angle) * radius
      const gripY =
        event.clientY - anchor.top - Math.cos(item.angle) * radius
      capture.setPointerCapture(event.pointerId)
      drag = {
        item,
        x: event.clientX,
        y: event.clientY,
        pointer: event.pointerId,
        moved: false,
        touch: event.pointerType === 'touch',
        anchorX: anchor.left,
        anchorY: anchor.top,
        gripX: gripX * Math.cos(item.angle) - gripY * Math.sin(item.angle),
        gripY: gripX * Math.sin(item.angle) + gripY * Math.cos(item.angle),
        pitch: item.pitch,
        edge: clamp(
          ((event.clientX - box.left) / box.width) * 2 - 1,
          -1,
          1
        ),
        capture,
        lastTime: event.timeStamp,
        lastX: event.clientX,
        lastY: event.clientY,
        speedX: 0,
        speed: 0,
      }
      wake()
    }
  }
  const move = (event: PointerEvent) => {
    if (!drag || drag.pointer !== event.pointerId) {
      return
    }
    const dx = event.clientX - drag.x
    const dy = event.clientY - drag.y
    if (!drag.moved && Math.hypot(dx, dy) < 5) {
      return
    }
    drag.moved = true
    const element = drag.item.element
    element.dataset.dragging = 'true'
    const x = event.clientX - drag.anchorX
    const y = Math.max(1, event.clientY - drag.anchorY)
    // Keep the grabbed point under the pointer as the control rotates.
    const { gripX, gripY } = drag
    const radius = Math.max(
      1,
      Math.sqrt(Math.max(0, x * x + y * y - gripX * gripX)) - gripY
    )
    const angle = Math.atan2(x, y) - Math.atan2(gripX, radius + gripY)
    const dt = Math.max((event.timeStamp - drag.lastTime) / 1000, 1 / 120)
    drag.item.velocity = clamp((angle - drag.item.angle) / dt, -2, 2)
    drag.item.angle = angle
    const tiltLimit = 0.12 + Math.abs(drag.edge) * 0.4
    drag.item.pitch = clamp(
      drag.pitch - (dy / 160) * tiltLimit,
      -tiltLimit,
      tiltLimit
    )
    drag.item.lift = radius - drag.item.length
    drag.speedX = clamp((event.clientX - drag.lastX) / dt, -1200, 1200)
    drag.speed = clamp((event.clientY - drag.lastY) / dt, -1200, 1200)
    drag.lastX = event.clientX
    drag.lastY = event.clientY
    drag.lastTime = event.timeStamp
    paint(drag.item)
    wake()
  }
  const dropItem = (
    item: (typeof items)[number],
    speed = 0,
    speedX = 0,
    delay = 0
  ) => {
    if (Math.abs(item.lift) > 0) {
      const { angle, lift, length } = item
      const fall =
        lift < 0
          ? {
              x: Math.sin(angle) * (length + lift),
              y: Math.cos(angle) * (length + lift),
              vx: speedX,
            }
          : undefined
      const height = fall
        ? Math.sqrt(Math.max(0, length ** 2 - fall.x ** 2)) - fall.y
        : Math.abs(lift)
      const startSpeed = clamp(
        Math.sign(-lift) * speed,
        fall ? -Math.sqrt(2 * gravity * Math.max(0, fall.y - 24)) : -1200,
        1200
      )
      const impact = Math.sqrt(startSpeed ** 2 + 2 * gravity * height)
      item.drop = {
        height: Math.sign(-lift) * height,
        fall,
        speed: startSpeed,
        rebound: reboundHeight(impact, length),
        elapsed: -delay,
        duration: (impact - startSpeed) / gravity,
      }
    } else {
      item.lift = 0
    }
  }
  const release = (event: PointerEvent) => {
    if (!drag || drag.pointer !== event.pointerId) {
      return
    }
    suppressClick = drag.moved
    const { item } = drag
    const { element, rope } = item
    delete element.dataset.dragging
    const stopped =
      event.type === 'pointercancel' ||
      event.timeStamp - drag.lastTime > 80
    dropItem(item, stopped ? 0 : drag.speed, stopped ? 0 : drag.speedX)
    if (
      !play?.pose &&
      stopped &&
      (drag.moved || event.type === 'pointercancel')
    ) {
      item.velocity = 0
    }
    item.releasedAt = play?.pose ? playTime : undefined
    const releasedPlay = play
    if (
      releasedPlay?.onPullReturn &&
      rope &&
      event.type === 'pointerup' &&
      drag.moved &&
      event.clientY - drag.y >= 24
    ) {
      const onReturn = () => {
        if (play === releasedPlay) {
          releasedPlay.onPullReturn(rope)
        }
      }
      if (item.drop) {
        item.drop.onReturn = onReturn
      } else {
        onReturn()
      }
    }
    if (drag.capture.hasPointerCapture(event.pointerId)) {
      drag.capture.releasePointerCapture(event.pointerId)
    }
    drag = undefined
    wake()
  }
  const click = (event: MouseEvent) => {
    if (suppressClick && event.detail > 0) {
      event.preventDefault()
      event.stopPropagation()
      suppressClick = false
    }
  }
  const reset = () => {
    restorePose?.()
    restorePose = undefined
    returning.forEach((animation) => animation.cancel())
    returning = []
    root.removeAttribute('data-home-play')
    cancelAnimationFrame(frame)
    frame = 0
    drag = undefined
    for (const item of items) {
      item.angle =
        item.velocity =
        item.balance =
        item.balanceVelocity =
        item.pitch =
        item.pitchVelocity =
        item.lift =
          0
      item.drop = undefined
      item.releasedAt = undefined
      item.element.style.removeProperty('--travel-x')
      delete item.element.dataset.dragging
      delete item.element.dataset.active
      paint(item)
    }
  }
  const onMotionChange = () => {
    if (reduced.matches) {
      play?.dispose?.()
      play = undefined
      reset()
    }
  }
  root.addEventListener('pointerdown', down)
  window.addEventListener('pointermove', move)
  window.addEventListener('pointerup', release)
  window.addEventListener('pointercancel', release)
  root.addEventListener('click', click, true)
  reduced.addEventListener('change', onMotionChange)
  const destroy = () => {
    play?.dispose?.()
    reset()
    intersection.disconnect()
    modals.disconnect()
    document.removeEventListener('visibilitychange', updateVisibility)
    root.removeEventListener('pointerdown', down)
    window.removeEventListener('pointermove', move)
    window.removeEventListener('pointerup', release)
    window.removeEventListener('pointercancel', release)
    root.removeEventListener('click', click, true)
    reduced.removeEventListener('change', onMotionChange)
  }
  if (enter && !reduced.matches) {
    items.forEach((item, index) => {
      item.element.dataset.active = ''
      item.length = measureLength(item)
      item.lift = -Math.max(0, item.length - 48)
      item.angle = (index % 2 ? -1 : 1) * 0.5
      dropItem(item, 0, 0, index * 0.09)
      paint(item)
    })
    wake()
  }
  const setPlay = (
    next?: (root: HTMLElement) => HomePlay,
    keepPhysics = false
  ) => {
    if (!play?.pose && (keepPhysics || !next)) {
      play?.dispose?.()
      play = reduced.matches ? undefined : next?.(root)
      return
    }
    const parts = !reduced.matches
      ? items.flatMap(({ element }) => [
          element,
          ...Array.from(element.children),
        ])
      : []
    const snapshot = (element: Element): Keyframe => {
      const style = getComputedStyle(element)
      return {
        ...Object.fromEntries(
          ['transform', 'translate', 'top', 'left', 'height'].map(
            (property) => [property, style.getPropertyValue(property)]
          )
        ),
        zIndex: style.zIndex,
      }
    }
    const before = parts.map(snapshot)
    const positions = parts.map((element) =>
      element.getBoundingClientRect()
    )
    play?.dispose?.()
    reset()
    play = reduced.matches ? undefined : next?.(root)
    if (play?.space) {
      root.dataset.homePlay = play.space
    }
    playArea = (
      play?.space === 'page' || play?.fixedAnchors
        ? root.closest('[data-portal-home]')
        : root
    ).getBoundingClientRect()
    playBounds = items.map(({ element }) => {
      const box = element
        .querySelector('[data-home-specimen]')
        .getBoundingClientRect()
      return {
        left: playArea.left - box.left + 12,
        right: playArea.right - box.right - 12,
        origin: element.getBoundingClientRect().left - playArea.left,
      }
    })
    items.forEach((item) => {
      item.length = measureLength(item)
    })
    if (play?.pose) {
      items.forEach(({ element }) => {
        element.dataset.active = ''
      })
      playTime = 0
      tick(0, true)
    }
    returning = parts.map((element, index) => {
      const after = snapshot(element)
      if (element.hasAttribute('data-hanging-item')) {
        const bounds = element.getBoundingClientRect()
        const travelX = parseFloat(String(after.translate)) || 0
        before[index] = {
          ...before[index],
          left: after.left,
          top: after.top,
          translate: `${positions[index].left - bounds.left + travelX}px ${positions[index].top - bounds.top}px`,
        }
      }
      // Blend into the live pose, including the default sleep motion.
      return transition(element, { ...before[index], offset: 0 })
    })
    wake()
  }
  return { destroy, down, move, release, setPlay }
}
