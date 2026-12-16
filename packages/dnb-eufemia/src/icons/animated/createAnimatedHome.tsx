import type { IconFunction } from '../../components/icon/Icon'
import './style/dnb-home.scss'

export default function createAnimatedHome(
  name: string,
  size: number,
  outline: string,
  doorway: string
): IconFunction {
  const icon: IconFunction = (props) => (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      fill="none"
      viewBox={`0 0 ${size} ${size}`}
      {...props}
    >
      <path
        d={outline}
        stroke="#000"
        strokeWidth={1.5}
        strokeLinejoin="round"
      />
      <path
        d={doorway}
        stroke="#000"
        strokeWidth={1.5}
        strokeLinejoin="round"
      />
    </svg>
  )

  icon.__iconAnimation = 'home'
  Object.defineProperty(icon, 'name', { value: name })

  return icon
}
