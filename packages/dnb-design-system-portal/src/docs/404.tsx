/**
 * Page not found
 *
 */

import { useEffect, useState } from 'react'
import { useLocation, useNavigate } from 'react-router'
import { allMdxNodes, regularMdxNodes } from 'virtual:portal-data'
import { GlobalError } from '@dnb/eufemia/src/components'
import { Provider } from '@dnb/eufemia/src/shared'
import Layout from '../shared/parts/Layout'
import { usePortalHead } from '../core/PortalHead'
import {
  findCaseInsensitiveMatch,
  findNotFoundSuggestions,
} from '../core/notFoundSuggestions'
import type { NotFoundSuggestion } from '../core/notFoundSuggestions'

const quickLinks = [
  { text: 'Home', url: '/' },
  { text: 'Components', url: '/web/components/overview/' },
  { text: 'Forms', url: '/web/forms/' },
]

export default function PageNotFound() {
  const location = useLocation()
  const navigate = useNavigate()
  const { pathname, search, hash } = location

  // One prerendered page serves every missing path, so path-dependent content
  // is added after hydration.
  const [requestedPath, setRequestedPath] = useState<string>()
  const [suggestions, setSuggestions] = useState<NotFoundSuggestion[]>([])

  usePortalHead({ title: 'Page not found', description: null })

  useEffect(() => {
    const match = findCaseInsensitiveMatch(pathname, allMdxNodes)
    if (match) {
      navigate(match + search + hash, { replace: true })
      return // stop here
    }

    setRequestedPath(pathname)
    setSuggestions(findNotFoundSuggestions(pathname, regularMdxNodes))
  }, [pathname, search, hash, navigate])

  return (
    <Layout
      key="layout"
      location={location as unknown as Location}
      hideSidebar
    >
      <Provider locale="en-GB">
        <GlobalError
          center
          statusCode="404"
          text={
            requestedPath
              ? `There's no page at the address: ${requestedPath}`
              : undefined
          }
          help={
            suggestions.length > 0
              ? 'Did you mean one of these pages?'
              : undefined
          }
          links={
            suggestions.length > 0
              ? suggestions.map(({ path, title }) => ({
                  text: title,
                  url: path,
                }))
              : quickLinks
          }
        />
      </Provider>
    </Layout>
  )
}
