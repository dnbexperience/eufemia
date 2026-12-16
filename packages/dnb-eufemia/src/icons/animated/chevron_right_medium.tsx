import type {
  IconFunction,
  IconSVGProps,
} from '../../components/icon/Icon'
import chevronRightIcon from '../dnb/chevron_right_medium'
import './style/dnb-chevron.scss'

const chevron_right_medium = ((props?: IconSVGProps) =>
  chevronRightIcon(props)) as IconFunction

chevron_right_medium.__iconAnimation = 'chevron-right'
Object.defineProperty(chevron_right_medium, 'name', {
  value: chevronRightIcon.name,
})

export default chevron_right_medium
