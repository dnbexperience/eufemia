import { Filter } from '@dnb/eufemia/src'
import { RootProperties } from '@dnb/eufemia/src/components/filter/FilterDocs'
import DemoPreview from '../../../../shared/parts/DemoPreview'

export default function Preview() {
  return (
    <DemoPreview
      component="Filter.Root"
      components={{
        'Filter.Root': Filter.Root,
        'Filter.Header': Filter.Header,
        'Filter.Toolbar': Filter.Toolbar,
        'Filter.Search': Filter.Search,
        'Filter.Toolbar.Actions': Filter.Toolbar.Actions,
        'Filter.PanelButton': Filter.PanelButton,
        'Filter.Panel': Filter.Panel,
        'Filter.Selection': Filter.Selection,
        'Filter.ActiveFilters': Filter.ActiveFilters,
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
        <Filter.Header>
          <Filter.Toolbar>
            <Filter.Search label="Search transactions" />
            <Filter.Toolbar.Actions>
              <Filter.PanelButton />
            </Filter.Toolbar.Actions>
          </Filter.Toolbar>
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
          <Filter.ActiveFilters />
          <Filter.ResultCount />
        </Filter.Header>
      </Filter.Root>
    </DemoPreview>
  )
}
