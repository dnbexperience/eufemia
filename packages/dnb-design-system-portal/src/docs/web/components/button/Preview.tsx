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

const iconOptions = {
  chevron_right: 'Chevron right',
  bell: 'Bell',
  download: 'Download',
}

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
      normalizeValues={(values) =>
        values.variant === 'tertiary' && !values.icon
          ? { ...values, icon: 'chevron_right' }
          : values
      }
      properties={ButtonProperties}
      primary="variant"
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
          options: ({ variant }) =>
            variant === 'tertiary'
              ? iconOptions
              : { '': 'None', ...iconOptions },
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
            icon={icon || undefined}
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
