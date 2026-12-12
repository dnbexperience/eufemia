/**
 * Page not found
 *
 */

import { GlobalError } from '@dnb/eufemia/src/components'
import { Provider } from '@dnb/eufemia/src/shared'
import { usePortalHead } from '../core/PortalHead'

export default function Error500() {
  usePortalHead({ title: 'Server error', description: null })

  return (
    <Provider locale="en-GB">
      <main>
        <GlobalError center statusCode="500" />
      </main>
    </Provider>
  )
}
