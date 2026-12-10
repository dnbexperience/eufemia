import Breadcrumb, {
  type BreadcrumbProps,
} from '@dnb/eufemia/src/components/Breadcrumb'
import ComponentPreview from '../../../../shared/parts/ComponentPreview'
import { elementCode } from '../../../../shared/parts/DemoPreview'

const intermediateItems = [
  { text: 'Accounts', href: '/web/components/' },
  { text: 'Savings', href: '/web/components/' },
  { text: 'Savings accounts', href: '/web/components/' },
  { text: 'Account overview', href: '/web/components/' },
]

export default function Preview() {
  return (
    <ComponentPreview
      component="Breadcrumb"
      initialValues={{
        variant: 'responsive' as BreadcrumbProps['variant'],
        itemCount: 3,
        collapsed: false as boolean,
        navText: 'Account navigation',
      }}
      controls={{
        variant: {
          options: {
            responsive: 'Responsive (collapsible on small screens)',
            single: 'Back button',
            multiple: 'Full trail',
            collapse: 'Collapsible',
          },
        },
        itemCount: {
          label: 'Items',
          disabled: ({ variant }) => variant === 'single',
          stepper: {
            minimum: 2,
            maximum: intermediateItems.length + 2,
            decimalLimit: 0,
          },
        },
        collapsed: {
          disabled: ({ variant }) =>
            variant === 'single' || variant === 'multiple',
        },
        navText: { label: 'Navigation label' },
      }}
      code={(element) => elementCode(element, { Breadcrumb })}
    >
      {({ variant, itemCount, collapsed, navText }, updateValues) => {
        const canCollapse =
          variant === 'responsive' || variant === 'collapse'

        return (
          <Breadcrumb
            variant={variant}
            href={variant === 'single' ? '/web/components/' : undefined}
            data={
              variant !== 'single'
                ? [
                    { text: 'Home', href: '/' },
                    ...intermediateItems.slice(0, itemCount - 2),
                    { text: 'Account details' },
                  ]
                : undefined
            }
            navText={navText.trim() || 'Account navigation'}
            collapsed={canCollapse ? collapsed : undefined}
            onToggle={
              canCollapse
                ? (collapsed) => updateValues({ collapsed })
                : undefined
            }
          />
        )
      }}
    </ComponentPreview>
  )
}
