import Button, {
  type ButtonProps,
} from '@dnb/eufemia/src/components/Button'
import { ButtonProperties } from '@dnb/eufemia/src/components/button/ButtonDocs'
import ComponentPreview from '../../../../shared/parts/ComponentPreview'

// Figma's icon-only sizes are 24, 32, and 40 px.
const iconButtonSizes = {
  default: 'small',
  medium: 'medium',
  large: 'default',
} as const

const initialValues = {
  text: 'Button label',
  variant: 'primary' as ButtonProps['variant'],
  size: 'default' as keyof typeof iconButtonSizes,
  icon: '',
  iconPosition: 'right' as ButtonProps['iconPosition'],
  disabled: false,
  selected: false,
  tooltip: '',
  status: '',
  statusState: 'error' as ButtonProps['statusState'],
  wrap: false,
  stretch: false,
  skeleton: false,
}

export default function Preview() {
  return (
    <ComponentPreview
      component="Button"
      initialValues={initialValues}
      properties={ButtonProperties}
      primary={['variant', 'text', 'icon']}
      controls={{
        variant: {
          options: {
            primary: 'Primary',
            secondary: 'Secondary',
            tertiary: 'Tertiary',
          },
        },
        text: { label: 'Label' },
        size: {
          options: ({ text, icon, variant }) => {
            if (!text.trim() && icon) {
              return {
                default: 'Default',
                medium: 'Medium',
                large: 'Large',
              }
            }
            if (variant === 'tertiary') {
              return { default: 'Default' }
            }
            return { default: 'Default', large: 'Large' }
          },
        },
        icon: {
          options: {
            '': 'None',
            chevron_right: 'Chevron right',
            bell: 'Bell',
            download: 'Download',
          },
        },
        iconPosition: {
          options: { left: 'Left', right: 'Right', top: 'Top (tertiary)' },
        },
        selected: { label: 'Selected (icon only)' },
        status: { label: 'Status message' },
      }}
    >
      {({
        text,
        variant,
        size,
        icon,
        iconPosition,
        disabled,
        selected,
        tooltip,
        status,
        statusState,
        wrap,
        stretch,
        skeleton,
      }) => {
        const hasText = Boolean(text.trim())
        const iconOnly = !hasText && Boolean(icon)
        const buttonSize = iconOnly
          ? iconButtonSizes[size]
          : size === 'large'
            ? size
            : undefined

        return (
          <Button
            text={hasText ? text : undefined}
            variant={
              variant === 'primary' && (hasText || !icon)
                ? undefined
                : variant
            }
            size={buttonSize}
            aria-label={hasText ? undefined : 'Preview button'}
            icon={icon || (variant === 'tertiary' ? false : undefined)}
            iconPosition={
              hasText &&
              icon &&
              (iconPosition === 'left' ||
                (iconPosition === 'top' && variant === 'tertiary'))
                ? iconPosition
                : undefined
            }
            selected={(iconOnly && selected) || undefined}
            disabled={disabled || undefined}
            tooltip={tooltip || undefined}
            status={status || undefined}
            statusState={
              status && statusState !== 'error' ? statusState : undefined
            }
            wrap={wrap || undefined}
            stretch={stretch || undefined}
            skeleton={skeleton || undefined}
          />
        )
      }}
    </ComponentPreview>
  )
}
