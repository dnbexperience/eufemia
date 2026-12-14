import { Card, P } from '@dnb/eufemia/src'
import type { CardProps } from '@dnb/eufemia/src/components/card/Card'
import { CardProperties } from '@dnb/eufemia/src/components/card/CardDocs'
import ComponentPreview from '../../../../shared/parts/ComponentPreview'
import { elementCode } from '../../../../shared/parts/DemoPreview'

const components = { Card, 'Card.Action': Card.Action, P }
const initialValues = {
  layoutEngine: 'legacy' as 'legacy' | 'css',
  filled: false,
  interactive: false,
  title: 'Related content',
  stack: false,
  direction: 'vertical' as 'vertical' | 'horizontal',
  gap: '' as '' | 'none' | NonNullable<CardProps['gap']>,
  outset: false,
  outlineWidth: '',
  backgroundColor: '',
  dropShadow: false,
}

export default function Preview() {
  return (
    <ComponentPreview
      component="Card"
      initialValues={initialValues}
      properties={CardProperties}
      code={(element) => elementCode(element, components)}
      sourceImports={["import { Card, P } from '@dnb/eufemia'"]}
      controls={{
        layoutEngine: { options: { legacy: 'Legacy', css: 'CSS' } },
        interactive: { label: 'Interactive card' },
        gap: {
          options: {
            '': 'Default',
            none: 'None',
            'xx-small': 'Extra extra small',
            'x-small': 'Extra small',
            small: 'Small',
            medium: 'Medium',
            large: 'Large',
            'x-large': 'Extra large',
            'xx-large': 'Extra extra large',
          },
        },
        outlineWidth: {
          options: {
            '': 'Default',
            '0': 'None',
            '0.125rem': '2 px',
            '0.25rem': '4 px',
          },
        },
        backgroundColor: {
          options: {
            '': 'Default',
            'var(--token-color-background-neutral-subtle)':
              'Neutral subtle',
            'var(--token-color-background-marketing-subtle)':
              'Marketing subtle',
          },
          disabled: ({ filled }) => filled,
        },
      }}
    >
      {({ interactive, layoutEngine, gap, direction, ...values }) => {
        const props = {
          title: values.title,
          layoutEngine: layoutEngine === 'css' ? layoutEngine : undefined,
          filled: values.filled || undefined,
          stack: values.stack || undefined,
          direction: direction === 'horizontal' ? direction : undefined,
          gap: gap === 'none' ? (false as const) : gap || undefined,
          outset: values.outset || undefined,
          outlineWidth: values.outlineWidth || undefined,
          ...(!values.filled && values.backgroundColor
            ? { backgroundColor: values.backgroundColor }
            : {}),
          dropShadow: values.dropShadow || undefined,
        }
        const content = <P>Keep related content together in a card.</P>

        return interactive ? (
          <Card.Action href="#demos" {...props}>
            {content}
          </Card.Action>
        ) : (
          <Card {...props}>{content}</Card>
        )
      }}
    </ComponentPreview>
  )
}
