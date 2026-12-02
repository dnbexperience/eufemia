import { List } from '@dnb/eufemia/src'
import { ContainerProperties } from '@dnb/eufemia/src/components/list/ListDocs'
import DemoPreview from '../../../../shared/parts/DemoPreview'

export default function Preview() {
  return (
    <DemoPreview
      component="List.Container"
      components={{
        'List.Container': List.Container,
        'List.Item.Basic': List.Item.Basic,
      }}
      initialValues={{
        separated: false,
        striped: false,
        visibleCount: 3,
        skeleton: false,
        disabled: false,
      }}
      properties={ContainerProperties}
      controls={{
        visibleCount: {
          options: { '1': 'One', '2': 'Two', '3': 'Three' },
        },
      }}
    >
      <List.Container>
        <List.Item.Basic>Account overview</List.Item.Basic>
        <List.Item.Basic>Recent transactions</List.Item.Basic>
        <List.Item.Basic>Saved payments</List.Item.Basic>
      </List.Container>
    </DemoPreview>
  )
}
