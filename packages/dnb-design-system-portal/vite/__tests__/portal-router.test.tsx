import { afterEach, describe, expect, it } from 'vitest'
import { createPortalRouter } from '../client/portal-router'

afterEach(() => {
  window.history.replaceState(null, '', '/')
})

describe('createPortalRouter', () => {
  it('renders the 404 route right away on an unknown path', () => {
    window.history.replaceState(null, '', '/does-not-exist/')

    const router = createPortalRouter(
      [{ id: 'portal-not-found', path: '*', Component: () => null }],
      null
    )

    expect(router.state.initialized).toBe(true)
    expect(router.state.matches.at(-1).route.id).toBe('portal-not-found')

    router.dispose()
  })
})
