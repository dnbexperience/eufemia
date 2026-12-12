/**
 * Page not found
 *
 */

import { useLocation } from 'react-router'
import { GlobalError } from '@dnb/eufemia/src/components'
import { Provider } from '@dnb/eufemia/src/shared'
import Layout from '../shared/parts/Layout'
import { usePortalHead } from '../core/PortalHead'

export default function PageNotFound() {
  const location = useLocation()
  const { pathname } = location

  usePortalHead({ title: 'Page not found', description: null })

  return (
    <Layout
      key="layout"
      location={location as unknown as Location}
      hideSidebar
    >
      <Provider
        locale="en-GB"
        translations={{
          'en-GB': {
            GlobalError: {
              404: {
                text: `There's no page at the address: ${pathname}`,
              },
            },
          },
        }}
      >
        <GlobalError center statusCode="404" />
      </Provider>
    </Layout>
  )
}
