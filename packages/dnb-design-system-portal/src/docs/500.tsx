/**
 * Server error
 *
 */

import { GlobalError } from '@dnb/eufemia/src/components'
import { Provider } from '@dnb/eufemia/src/shared'
import { usePortalHead } from '../core/PortalHead'

export default function Error500() {
  usePortalHead({ title: 'Server error', description: null })

  return (
    <main>
      <Provider locale="en-GB">
        <GlobalError center statusCode="500" />
      </Provider>
    </main>
  )
}
