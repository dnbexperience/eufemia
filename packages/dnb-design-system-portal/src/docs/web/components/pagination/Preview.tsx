import { Pagination } from '@dnb/eufemia/src'
import { PaginationProperties } from '@dnb/eufemia/src/components/pagination/PaginationDocs'
import DemoPreview from '../../../../shared/parts/DemoPreview'

export default function Preview() {
  return (
    <DemoPreview
      component="Pagination"
      components={{ Pagination }}
      initialValues={{
        pageCount: 8,
        align: 'left',
        paginationBarLayout: 'vertical',
        disabled: false,
        skeleton: false,
      }}
      properties={PaginationProperties}
      controls={{
        pageCount: {
          options: {
            '3': 'Three',
            '5': 'Five',
            '8': 'Eight',
            '12': 'Twelve',
          },
        },
      }}
    >
      <Pagination />
    </DemoPreview>
  )
}
