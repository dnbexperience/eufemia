import type { HomePlay } from './homePlay'
import darkMode from './darkMode'
import './christmas.scss'

export default function christmas(root: HTMLElement): HomePlay {
  const restoreTheme = darkMode()
  const home = root.closest('[data-portal-home]')
  const snow = document.createElement('span')
  snow.className = 'dnb-home-snow'
  snow.setAttribute('aria-hidden', 'true')
  root.appendChild(snow)
  root.classList.add('dnb-home-christmas')

  let burst: HTMLSpanElement | undefined
  let shake: SVGAnimateElement | undefined

  const shakeRope = (rope: SVGPathElement) => {
    const animation = document.createElementNS(
      'http://www.w3.org/2000/svg',
      'animate'
    )
    animation.setAttribute('attributeName', 'd')
    // Bend the middle of the live rope while its anchors follow the physics.
    animation.setAttribute('additive', 'sum')
    animation.setAttribute(
      'values',
      [0, 46, -38, 29, -21, 14, -8, 3, 0]
        .map((bend) => `M0 0 Q${bend} 0 0 0`)
        .join(';')
    )
    animation.setAttribute('begin', 'indefinite')
    animation.setAttribute('dur', '2.6s')
    animation.setAttribute(
      'keyTimes',
      '0;0.055;0.14;0.245;0.37;0.51;0.66;0.82;1'
    )
    animation.setAttribute('calcMode', 'spline')
    animation.setAttribute(
      'keySplines',
      Array(8).fill('0.4 0 0.6 1').join(';')
    )
    animation.addEventListener(
      'endEvent',
      () => {
        animation.remove()
        if (shake === animation) {
          shake = undefined
        }
      },
      { once: true }
    )
    rope.appendChild(animation)
    shake = animation
    animation.beginElementAt(0.11)
  }

  return {
    onPullReturn: (rope) => {
      const matrix = rope.getScreenCTM()
      if (!matrix) {
        return
      }

      burst?.remove()
      shake?.remove()
      const layer = document.createElement('span')
      layer.className = 'dnb-home-christmas__burst'
      layer.setAttribute('aria-hidden', 'true')

      const bounds = home.getBoundingClientRect()
      const length = rope.getTotalLength()
      const pointOnRope = (progress: number) =>
        rope.getPointAtLength(length * progress).matrixTransform(matrix)
      const center = pointOnRope(0.65)
      layer.style.setProperty('--glow-x', center.x - bounds.left + 'px')
      layer.style.setProperty('--glow-y', center.y - bounds.top + 'px')

      const sparkCount = 48
      for (let index = 0; index < sparkCount; index++) {
        const spark = document.createElement('span')
        const progress = (index / (sparkCount - 1)) * 0.84 + 0.13
        const origin = pointOnRope(progress)
        const direction = index % 2 === 0 ? -1 : 1
        spark.className = 'dnb-home-christmas__spark'
        spark.style.left = origin.x - bounds.left + 'px'
        spark.style.top = origin.y - bounds.top + 'px'
        spark.style.setProperty(
          '--spark-x',
          direction * (72 + ((index * 131) % 440)) + 'px'
        )
        spark.style.setProperty(
          '--spark-y',
          ((index * 97) % 480) - 170 + 'px'
        )
        spark.style.setProperty(
          '--burst-stagger',
          (1 - progress) * 105 + 'ms'
        )
        layer.appendChild(spark)
      }

      layer.addEventListener('animationstart', (event) => {
        if (
          event.target === layer &&
          burst === layer &&
          event.animationName === 'dnb-home-christmas-glow'
        ) {
          shakeRope(rope)
        }
      })
      layer.addEventListener('animationend', (event) => {
        if (
          event.target === layer &&
          burst === layer &&
          event.animationName === 'dnb-home-christmas-fade'
        ) {
          layer.remove()
          burst = undefined
        }
      })
      home.appendChild(layer)
      burst = layer
    },
    dispose: () => {
      restoreTheme()
      burst?.remove()
      burst = undefined
      shake?.remove()
      snow.remove()
      root.classList.remove('dnb-home-christmas')
    },
  }
}
