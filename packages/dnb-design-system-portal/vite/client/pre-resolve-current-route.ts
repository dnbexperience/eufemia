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

  // Index routes match when the parent path matches the current URL
  const matchesCurrentPath = (route: RouteLike) =>
    route.index
      ? currentPath === '/'
      : route.path &&
        (route.path.replace(/\/+$/, '') || '/') === currentPath

  let matchingRoutes = routes.filter(matchesCurrentPath)
  let isNotFound = false

  // Unknown paths render the catch-all 404 route, so resolve it up front
  if (matchingRoutes.length === 0) {
    matchingRoutes = routes.filter((route) => route.path === '*')
    isNotFound = matchingRoutes.length > 0
  }

  await Promise.all(
    matchingRoutes
      .filter((route) => route.lazy)
      .map(async (route) => {
        try {
          const resolved = await route.lazy()
          Object.assign(route, resolved)
          route.lazy = undefined
        } catch {
          // If pre-resolution fails, React Router will handle it.
        }
      })
  )

  return { isNotFound }
}
