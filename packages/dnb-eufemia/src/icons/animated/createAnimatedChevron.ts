import type { CSSProperties } from 'react'
import type { IconFunction } from '../../components/icon/Icon'

export default function createAnimatedChevron(
  icon: IconFunction,
  direction: 'left' | 'right',
  extendedPath: string
): IconFunction {
  const chevron: IconFunction = (props) =>
    icon({
      ...props,
      style: {
        ...props?.style,
        '--icon-chevron-offset': direction === 'left' ? '-0.2em' : '0.2em',
        '--icon-chevron-path': `path('${extendedPath}')`,
      } as CSSProperties,
    })

  chevron.__iconAnimation = `chevron-${direction}`
  Object.defineProperty(chevron, 'name', { value: icon.name })
  return chevron
}
