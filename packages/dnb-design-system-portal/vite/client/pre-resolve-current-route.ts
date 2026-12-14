import { matchRoutes } from 'react-router'
import type { RouteObject } from 'react-router'

type RouteLike = {
  path?: string
  index?: boolean
  lazy?: (() => Promise<Record<string, unknown>>) | undefined
} & Record<string, unknown>

export async function preResolveCurrentRoute(
  routes: RouteLike[],
  pathname: string
) {
  const currentPath = pathname.replace(/\/+$/, '') || '/'

  let matchingRoutes = routes.filter((route) => {
    if (!route.lazy) {
      return false
    }

    // Index routes match when the parent path matches the current URL
    return route.index
      ? currentPath === '/'
      : route.path &&
          (route.path.replace(/\/+$/, '') || '/') === currentPath
  })

  // Paths without an exact page fall through to the route the router renders,
  // such as the catch-all not-found page.
  if (matchingRoutes.length === 0) {
    matchingRoutes = (matchRoutes(routes as RouteObject[], pathname) ?? [])
      .map(({ route }) => route as RouteLike)
      .filter((route) => route.lazy)
  }

  await Promise.all(
    matchingRoutes.map(async (route) => {
      try {
        const resolved = await route.lazy()
        Object.assign(route, resolved)
        route.lazy = undefined
      } catch {
        // If pre-resolution fails, React Router will handle it.
      }
    })
  )
}
