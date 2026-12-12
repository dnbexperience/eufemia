import type { ComponentType } from 'react'
import { preResolveCurrentRoute } from './pre-resolve-current-route'
import { renderPortalApp } from './render-portal-app'

type RouteLike = {
  path?: string
  lazy?: (() => Promise<Record<string, unknown>>) | undefined
} & Record<string, unknown>

type BootstrapPortalAppOptions = {
  pathname?: string
  hasWindow?: boolean
  preResolveCurrentRouteFn?: typeof preResolveCurrentRoute
  renderPortalAppFn?: typeof renderPortalApp
}

export async function bootstrapPortalApp(
  AppComponent: ComponentType<{ routes: RouteLike[] }>,
  routes: RouteLike[],
  {
    pathname = '/',
    hasWindow = typeof window !== 'undefined',
    preResolveCurrentRouteFn = preResolveCurrentRoute,
    renderPortalAppFn = renderPortalApp,
  }: BootstrapPortalAppOptions = {}
) {
  let hydrate = true

  if (hasWindow) {
    const result = await preResolveCurrentRouteFn(routes, pathname)

    // The prerendered 404 page is served for any unknown path, so its
    // markup cannot match what the client renders for the visited path
    hydrate = !result?.isNotFound
  }

  renderPortalAppFn(AppComponent, { props: { routes }, hydrate })
}
