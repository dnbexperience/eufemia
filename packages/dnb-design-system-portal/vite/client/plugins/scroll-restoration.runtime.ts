/** Restore a refreshed SSG page as soon as its content has been parsed. */
;(() => {
  const pending = document.getElementById('portal-page-scroll-restoration')
  try {
    const navigation = performance.getEntriesByType('navigation')[0] as
      | PerformanceNavigationTiming
      | undefined
    if (
      navigation?.type !== 'reload' ||
      new URLSearchParams(location.search).has('focusmode') ||
      !document.getElementById('root')?.childElementCount
    ) {
      pending?.remove()
      return
    }

    let restore: () => void
    if (location.hash) {
      const id = location.hash.slice(1)
      const target =
        document.getElementById(id) ??
        document.getElementById(decodeURIComponent(id))
      if (!target) {
        pending?.remove()
        return
      }

      restore = () => target.scrollIntoView({ behavior: 'instant' })
    } else {
      const position = Number(sessionStorage.getItem('scroll-window'))
      if (!Number.isFinite(position) || position <= 0) {
        pending?.remove()
        return
      }

      restore = () =>
        window.scrollTo({ top: position, behavior: 'instant' })
    }

    history.scrollRestoration = 'manual'
    restore()

    if (pending) {
      const events = ['wheel', 'touchstart', 'pointerdown', 'keydown']
      const cancel = () => {
        document.documentElement.setAttribute(
          'data-portal-scroll-interacted',
          'true'
        )
        finish()
      }
      const finish = () => {
        pending.remove()
        clearTimeout(timeout)
        events.forEach((event) =>
          window.removeEventListener(event, cancel)
        )
      }
      const timeout = setTimeout(cancel, 1000)
      events.forEach((event) =>
        window.addEventListener(event, cancel, {
          once: true,
          passive: true,
        })
      )
      const reveal = () => {
        if (pending.isConnected) {
          restore()
        }
        finish()
      }
      document.fonts.ready.then(
        () => requestAnimationFrame(reveal),
        reveal
      )
    }
  } catch {
    pending?.remove()
    // The browser can still restore the page when storage is unavailable.
  }
})()
