import { P } from '@dnb/eufemia/src'
import InfinityScroller from '@dnb/eufemia/src/components/pagination/InfinityScroller'
import { PaginationProperties } from '@dnb/eufemia/src/components/pagination/PaginationDocs'
import ComponentPreview from '../../../../../shared/parts/ComponentPreview'

export default function Preview() {
  return (
    <ComponentPreview
      component="InfinityScroller"
      initialValues={{
        useLoadButton: true,
        pageCount: 5,
        hideProgressIndicator: false,
        parallelLoadCount: 1,
      }}
      primary={['useLoadButton', 'pageCount', 'hideProgressIndicator']}
      properties={PaginationProperties}
      controls={{
        pageCount: { options: { 3: '3', 5: '5', 8: '8' } },
        parallelLoadCount: { options: { 1: '1', 2: '2', 3: '3' } },
      }}
      sourceImports={[
        "import InfinityScroller from '@dnb/eufemia/components/pagination/InfinityScroller'",
        "import { P } from '@dnb/eufemia'",
      ]}
      code={({ props }) => `<InfinityScroller
  useLoadButton={${props.useLoadButton}}
  pageCount={${props.pageCount}}
  hideProgressIndicator={${props.hideProgressIndicator}}
  parallelLoadCount={${props.parallelLoadCount}}
  onLoad={({ pageNumber, setContent }) => {
    setContent(pageNumber, <P>Page {pageNumber}</P>)
  }}
/>`}
    >
      {(values) => (
        <InfinityScroller
          {...values}
          onLoad={({ pageNumber, setContent }) => {
            setContent(pageNumber, <P>Page {pageNumber}</P>)
          }}
        />
      )}
    </ComponentPreview>
  )
}
