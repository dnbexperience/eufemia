import type {
  IconFunction,
  IconSVGProps,
} from '../../components/icon/Icon'
import chevronRightIcon from '../dnb/chevron_right'
import './style/dnb-chevron.scss'

const chevron_right = ((props?: IconSVGProps) =>
  chevronRightIcon(props)) as IconFunction

chevron_right.__iconAnimation = 'chevron-right'
Object.defineProperty(chevron_right, 'name', {
  value: chevronRightIcon.name,
})

export default chevron_right
