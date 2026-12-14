import { Section } from '@dnb/eufemia/src'
import { SectionProperties } from '@dnb/eufemia/src/components/section/SectionDocs'
import type { SectionProps } from '@dnb/eufemia/src/components/section/types'
import type { SpacePositiveSize } from '@dnb/eufemia/src/components/space/types'
import ComponentPreview from '../../../../shared/parts/ComponentPreview'
import { elementCode } from '../../../../shared/parts/DemoPreview'

const components = { Section }
const initialValues = {
  variant: '',
  innerSpace: '' as '' | SpacePositiveSize,
  surface: '' as '' | NonNullable<SectionProps['surface']>,
  backgroundColor: '',
  textColor: '',
  outline: false,
  outlineWidth: '',
  roundedCorner: false,
  dropShadow: false,
  layout: '',
}

function usesPresetColors({ variant, surface }: typeof initialValues) {
  return Boolean(variant) || surface === 'dark'
}

export default function Preview() {
  return (
    <ComponentPreview
      component="Section"
      initialValues={initialValues}
      properties={SectionProperties}
      code={(element) => elementCode(element, components)}
      sourceImports={["import { Section } from '@dnb/eufemia'"]}
      controls={{
        variant: {
          options: {
            '': 'Default',
            error: 'Error',
            information: 'Information',
            warning: 'Warning',
            success: 'Success',
            divider: 'Divider',
            transparent: 'Transparent',
          },
        },
        innerSpace: {
          options: {
            '': 'Default',
            'xx-small': 'Extra extra small',
            'x-small': 'Extra small',
            small: 'Small',
            medium: 'Medium',
            large: 'Large',
            'x-large': 'Extra large',
            'xx-large': 'Extra extra large',
          },
        },
        surface: { options: { '': 'Default', dark: 'Dark' } },
        backgroundColor: {
          options: {
            '': 'Default',
            'var(--token-color-background-neutral-subtle)':
              'Neutral subtle',
            'var(--token-color-background-neutral-base)': 'Neutral base',
            'var(--token-color-background-marketing-subtle)':
              'Marketing subtle',
            'var(--token-color-background-info-subtle)': 'Info subtle',
            'var(--token-color-background-positive-subtle)':
              'Positive subtle',
            'var(--token-color-background-warning-subtle)':
              'Warning subtle',
            'var(--token-color-background-error-subtle)': 'Error subtle',
          },
          disabled: usesPresetColors,
        },
        textColor: {
          options: {
            '': 'Default',
            'var(--token-color-text-neutral-alternative)':
              'Neutral alternative',
            'var(--token-color-text-positive)': 'Positive',
            'var(--token-color-text-warning)': 'Warning',
            'var(--token-color-text-error)': 'Error',
          },
          disabled: usesPresetColors,
        },
        outlineWidth: {
          options: {
            '': 'Default',
            '0.125rem': '2 px',
            '0.25rem': '4 px',
          },
          disabled: ({ outline }) => !outline,
        },
        layout: {
          label: 'Background layout',
          options: {
            '': 'Breakout (default)',
            contained: 'Contained',
            outset: 'Outset',
          },
        },
      }}
    >
      {(values) => {
        const customColors = !usesPresetColors(values)

        return (
          <Section
            variant={values.variant || undefined}
            innerSpace={values.innerSpace || undefined}
            surface={values.surface || undefined}
            backgroundColor={
              customColors
                ? values.backgroundColor || undefined
                : undefined
            }
            textColor={
              customColors ? values.textColor || undefined : undefined
            }
            outline={values.outline || undefined}
            outlineWidth={
              values.outline ? values.outlineWidth || undefined : undefined
            }
            roundedCorner={values.roundedCorner || undefined}
            dropShadow={values.dropShadow || undefined}
            breakout={values.layout === 'contained' ? false : undefined}
            outset={values.layout === 'outset' || undefined}
          >
            A section groups related content.
          </Section>
        )
      }}
    </ComponentPreview>
  )
}
