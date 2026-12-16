import type {
  IconFunction,
  IconSVGProps,
} from '../../components/icon/Icon'
import chevronLeftIcon from '../dnb/chevron_left'
import './style/dnb-chevron.scss'

const chevron_left = ((props?: IconSVGProps) =>
  chevronLeftIcon(props)) as IconFunction

chevron_left.__iconAnimation = 'chevron-left'
Object.defineProperty(chevron_left, 'name', {
  value: chevronLeftIcon.name,
})

export default chevron_left
