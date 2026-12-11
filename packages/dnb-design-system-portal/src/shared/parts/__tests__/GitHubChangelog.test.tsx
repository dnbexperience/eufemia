import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  cleanup,
  fireEvent,
  render,
  waitFor,
} from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { resetLevels } from '@dnb/eufemia/src/components/Heading'
import GitHubChangelog, {
  getReleaseType,
  prepareReleaseNotes,
} from '../../../docs/web/releases-and-upgrades/change-log-history/GitHubChangelog'
import type { GitHubRelease } from '../../../../vite/client/plugins/github-releases'

beforeEach(() => resetLevels(2))
afterEach(() => {
  cleanup()
  delete Element.prototype.scrollIntoView
})

const releases: GitHubRelease[] = Array.from(
  { length: 11 },
  (_, index) => ({
    body: `## [11.${index}.0](https://example.com) (2026-08-25)\n\n### :sparkles: Features\n\n* A release change`,
    name: `v11.${index}.0`,
    prerelease: false,
    publishedAt: '2026-08-25T10:56:24Z',
    tagName: `v11.${index}.0`,
  })
)

describe('GitHubChangelog', () => {
  it('reveals releases in batches', () => {
    render(
      <MemoryRouter>
        <GitHubChangelog releases={releases} />
      </MemoryRouter>
    )

    expect(document.querySelectorAll('article')).toHaveLength(10)

    fireEvent.click(document.querySelector('button') as HTMLButtonElement)

    expect(document.querySelectorAll('article')).toHaveLength(11)
    expect(document.querySelector('button')).toBeNull()
  })

  it('gives every release unique ids', () => {
    render(
      <MemoryRouter>
        <GitHubChangelog releases={releases} />
      </MemoryRouter>
    )

    fireEvent.click(document.querySelector('button') as HTMLButtonElement)

    const idCounts = new Map<string, number>()
    document.querySelectorAll('[id]').forEach(({ id }) => {
      if (id) {
        idCounts.set(id, (idCounts.get(id) ?? 0) + 1)
      }
    })

    expect(
      Array.from(idCounts)
        .filter(([, count]) => count > 1)
        .map(([id, count]) => `${id} (${count}×)`)
    ).toEqual([])

    expect(document.querySelector('h3 a[id]').id).toBe('v1100-features')
  })

  it('reveals and scrolls to the release a link points to', async () => {
    const scrollIntoView = vi.fn()
    Element.prototype.scrollIntoView = scrollIntoView

    render(
      <MemoryRouter initialEntries={['/releases/#v11100-features']}>
        <GitHubChangelog releases={releases} />
      </MemoryRouter>
    )

    await waitFor(() => {
      expect(scrollIntoView).toHaveBeenCalledTimes(1)
    })
    expect(document.querySelectorAll('article')).toHaveLength(11)
    expect(document.getElementById('v11100-features')).not.toBeNull()
  })

  it('does not reveal more releases for unrelated links', () => {
    render(
      <MemoryRouter initialEntries={['/releases/#v110-features']}>
        <GitHubChangelog releases={releases} />
      </MemoryRouter>
    )

    expect(document.querySelectorAll('article')).toHaveLength(10)
  })

  it('removes color codes listed as closed issues', () => {
    const issue = (ref: string) =>
      `[#${ref}](https://github.com/dnbexperience/eufemia/issues/${ref})`

    expect(
      prepareReleaseNotes(
        `* **DrawerList:** use token background (${issue('10042')}), closes ${issue('EBEBEB')} ${issue('333')}`
      )
    ).toBe(`* **DrawerList:** use token background (${issue('10042')})`)
    expect(
      prepareReleaseNotes(
        `* **Button:** fix focus, closes ${issue('1234')}`
      )
    ).toBe(`* **Button:** fix focus, closes ${issue('1234')}`)
  })

  it('prepares GitHub release notes for the portal', () => {
    expect(prepareReleaseNotes(releases[0].body)).toBe(
      '### Features\n\n* A release change'
    )
    expect(getReleaseType(releases[0])).toBe('Feature release')
    expect(getReleaseType({ ...releases[0], tagName: 'v11.0.1' })).toBe(
      'Patch release'
    )
  })
})
