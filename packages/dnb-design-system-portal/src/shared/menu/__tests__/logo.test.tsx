import { afterEach, expect, it, vi } from 'vitest'
import { render } from '@testing-library/react'
import { renderToString } from 'react-dom/server'
import PortalLogo from '../graphics/logo'

afterEach(() => {
  vi.useRealTimers()
})

it.each([
  ['2026-11-30', false],
  ['2026-12-24', true],
])('shows the Santa hat on %s: %s', (date, festive) => {
  vi.setSystemTime(new Date(date + 'T12:00:00'))

  render(<PortalLogo />)

  expect(Boolean(document.querySelector('svg circle'))).toBe(festive)
})

it('leaves the hat out of the prerendered logo', () => {
  vi.setSystemTime(new Date('2026-12-24T12:00:00'))

  expect(renderToString(<PortalLogo />)).not.toContain('<circle')
})
