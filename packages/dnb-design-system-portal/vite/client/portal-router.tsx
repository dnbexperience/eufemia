import { createBrowserRouter, type RouteObject } from 'react-router'
import type { ReactNode } from 'react'
import { discoverPortalRoutes } from './load-portal-routes'
import { openDocument } from './open-document'

export function createPortalRouter(
  routes: RouteObject[],
  rootElement: ReactNode
) {
  const router = createBrowserRouter(
    [
      {
        id: 'portal-root',
        path: '/',
        element: rootElement,
        children: routes,
      },
    ],
    {
      // Every page is prerendered and no route has a loader, so the initial
      // route can render right away. Without this, a match on the catch-all
      // 404 route waits for route discovery and the prerendered page cannot
      // be hydrated.
      hydrationData: {},
      async patchRoutesOnNavigation({ patch, path, signal }) {
        try {
          patch('portal-root', await discoverPortalRoutes(path))
        } catch (error) {
          if (signal.aborted) {
            throw error
          }

          const pending = router.state.navigation.location
          return openDocument(
            pending
              ? pending.pathname + pending.search + pending.hash
              : path
          )
        }
      },
    }
  )

  return router
}
