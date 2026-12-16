import type {
  IconFunction,
  IconSVGProps,
} from '../../components/icon/Icon'
import chevronLeftIcon from '../dnb/chevron_left_medium'
import './style/dnb-chevron.scss'

const chevron_left_medium = ((props?: IconSVGProps) =>
  chevronLeftIcon(props)) as IconFunction

chevron_left_medium.__iconAnimation = 'chevron-left'
Object.defineProperty(chevron_left_medium, 'name', {
  value: chevronLeftIcon.name,
})

export default chevron_left_medium
