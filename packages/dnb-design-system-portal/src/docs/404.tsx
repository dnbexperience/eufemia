/**
 * Page not found
 *
 */

import { useSyncExternalStore } from 'react'
import { useLocation } from 'react-router'
import { GlobalError } from '@dnb/eufemia/src/components'
import { Provider } from '@dnb/eufemia/src/shared'
import Layout from '../shared/parts/Layout'
import { usePortalHead } from '../core/PortalHead'

const subscribe = () => () => null

export default function PageNotFound() {
  const location = useLocation()
  const { pathname } = location

  // The prerendered page is served for every unknown address, so only the
  // client knows which address was visited
  const isClient = useSyncExternalStore(
    subscribe,
    () => true,
    () => false
  )

  usePortalHead({ title: 'Page not found', description: null })

  return (
    <Layout
      key="layout"
      location={location as unknown as Location}
      hideSidebar
    >
      <Provider
        locale="en-GB"
        translations={
          isClient
            ? {
                'en-GB': {
                  GlobalError: {
                    404: {
                      text: `There's no page at the address: ${pathname}`,
                    },
                  },
                },
              }
            : undefined
        }
      >
        <GlobalError center statusCode="404" />
      </Provider>
    </Layout>
  )
}
