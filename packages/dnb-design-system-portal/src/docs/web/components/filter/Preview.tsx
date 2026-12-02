import { Filter } from '@dnb/eufemia/src'
import { RootProperties } from '@dnb/eufemia/src/components/filter/FilterDocs'
import DemoPreview from '../../../../shared/parts/DemoPreview'

export default function Preview() {
  return (
    <DemoPreview
      component="Filter.Root"
      components={{
        'Filter.Root': Filter.Root,
        'Filter.Search': Filter.Search,
        'Filter.PanelButton': Filter.PanelButton,
        'Filter.Panel': Filter.Panel,
        'Filter.Selection': Filter.Selection,
        'Filter.ResultCount': Filter.ResultCount,
      }}
      initialValues={{
        behavior: 'realtime',
        resultCount: 12,
        resultLoading: false,
      }}
      properties={RootProperties}
    >
      <Filter.Root id="filter-preview" aria-label="Filter preview">
        <Filter.Search label="Search transactions" />
        <Filter.PanelButton />
        <Filter.Panel>
          <Filter.Selection
            label="Payment type"
            filterKey="/type"
            data={[
              { value: 'card', label: 'Card' },
              { value: 'transfer', label: 'Transfer' },
            ]}
          />
        </Filter.Panel>
        <Filter.ResultCount alwaysVisible />
      </Filter.Root>
    </DemoPreview>
  )
}
