/**
 * Page not found
 *
 */

import { useEffect, useState, useSyncExternalStore } from 'react'
import { useLocation, useNavigate } from 'react-router'
import { regularMdxNodes } from 'virtual:portal-data'
import { GlobalError } from '@dnb/eufemia/src/components'
import { Provider } from '@dnb/eufemia/src/shared'
import Layout from '../shared/parts/Layout'
import { usePortalHead } from '../core/PortalHead'
import {
  findCaseInsensitiveMatch,
  findNotFoundSuggestions,
} from '../core/notFoundSuggestions'
import type { NotFoundSuggestion } from '../core/notFoundSuggestions'

const subscribe = () => () => null

const quickLinks = [
  { text: 'Home', url: '/' },
  { text: 'Components', url: '/web/components/overview/' },
  { text: 'Forms', url: '/web/forms/' },
]

export default function PageNotFound() {
  const location = useLocation()
  const navigate = useNavigate()
  const { pathname, search, hash } = location
  const [suggestions, setSuggestions] = useState<NotFoundSuggestion[]>([])

  // The prerendered page is served for every unknown address, so only the
  // client knows which address was visited
  const isClient = useSyncExternalStore(
    subscribe,
    () => true,
    () => false
  )

  usePortalHead({ title: 'Page not found', description: null })

  useEffect(() => {
    let canceled = false

    void import('virtual:portal-pages')
      .then(({ routes }) =>
        findCaseInsensitiveMatch(
          pathname,
          routes.map(({ path }) => path).filter(Boolean)
        )
      )
      .catch(() => undefined)
      .then((match) => {
        if (canceled) {
          return // stop here
        }

        if (match && match !== `${pathname.replace(/\/+$/, '')}/`) {
          navigate(match + search + hash, { replace: true })
          return // stop here
        }

        setSuggestions(findNotFoundSuggestions(pathname, regularMdxNodes))
      })

    return () => {
      canceled = true
    }
  }, [pathname, search, hash, navigate])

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
        <GlobalError
          center
          statusCode="404"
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
