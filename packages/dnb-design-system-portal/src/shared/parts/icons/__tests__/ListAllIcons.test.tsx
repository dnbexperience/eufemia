import { afterEach, beforeEach, describe, it, expect } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { BrowserRouter, MemoryRouter } from 'react-router'
import { resetLevels } from '@dnb/eufemia/src/components/Heading'
import iconsMetaData from '@dnb/eufemia/src/icons/dnb/icons-meta.json'
import ListAllIcons from '../ListAllIcons'

// On the page, the list follows the page title and H2 sections
beforeEach(() => resetLevels(2))

describe('ListAllIcons', () => {
  it('renders each icon name as a real heading', () => {
    render(
      <MemoryRouter>
        <ListAllIcons variant="primary" groupBy="category" />
      </MemoryRouter>
    )

    const heading = document.querySelector('#bell').closest('.dnb-heading')

    expect(heading.tagName).toBe('H3')
    expect(
      document.querySelector('#check').closest('.dnb-heading').tagName
    ).toBe('H3')
    expect(
      document.querySelector('#essentials').closest('.dnb-heading').tagName
    ).toBe('H2')
    expect(heading.getAttribute('role')).toBeNull()
    expect(document.querySelector('figcaption')).toBeNull()
  })

  describe('animated icon links', () => {
    afterEach(() => window.history.replaceState(null, '', '/'))

    const renderList = (url: string) => {
      window.history.replaceState(null, '', url)
      return render(
        <BrowserRouter>
          <ListAllIcons groupBy="category" />
        </BrowserRouter>
      )
    }

    it('opens the animated icon linked by its heading', () => {
      renderList('/collections/icons/?animated=1#bell')

      const showAnimated = screen.getByRole<HTMLInputElement>('checkbox', {
        name: 'Show animated',
      })
      expect(showAnimated.checked).toBe(true)
      expect(document.querySelector('#bell').getAttribute('href')).toBe(
        '#bell'
      )
      expect(
        document.querySelector('.dnb-icon--animated-bell')
      ).not.toBeNull()
      expect(document.querySelector('#heart')).toBeNull()
    })

    it('updates the animated URL and keeps other URL parameters and the icon anchor', () => {
      renderList('/collections/icons/?eufemia-theme=carnegie#bell')

      expect(document.querySelector('.dnb-icon--animated-bell')).toBeNull()
      const showAnimated = screen.getByRole('checkbox', {
        name: 'Show animated',
      })
      fireEvent.click(showAnimated)

      expect(window.location.search + window.location.hash).toBe(
        '?eufemia-theme=carnegie&animated=1#bell'
      )
      expect(
        document.querySelector('.dnb-icon--animated-bell')
      ).not.toBeNull()

      // Heading links update the fragment in place when copied.
      window.history.replaceState(window.history.state, '', '#check')
      fireEvent.click(
        screen.getByRole('checkbox', { name: 'Show filled' })
      )

      expect(window.location.search + window.location.hash).toBe(
        '?eufemia-theme=carnegie#check'
      )
      expect(document.querySelector('.dnb-icon--animated-bell')).toBeNull()
      expect(document.querySelector('#heart')).not.toBeNull()
    })
  })

  describe('search', () => {
    // Without a variant, as on the icons page
    const renderList = (variant?: string) =>
      render(
        <MemoryRouter>
          <ListAllIcons variant={variant} groupBy="category" />
        </MemoryRouter>
      )

    const search = (value: string) => {
      fireEvent.change(document.querySelector('input[type="search"]'), {
        target: { value },
      })
    }

    it('filters icons by name', () => {
      renderList()

      expect(document.querySelector('#bell')).not.toBeNull()

      search('bell')

      expect(document.querySelector('#bell')).not.toBeNull()
      expect(document.querySelector('#check')).toBeNull()
    })

    it('filters icons by tag and ignores case', () => {
      renderList()

      const tag = iconsMetaData.bell.tags[0]

      search(tag.toUpperCase())

      expect(document.querySelector('#bell')).not.toBeNull()
    })

    it('hides categories without matching icons', () => {
      renderList()

      const count = () =>
        document.querySelectorAll('h2.dnb-heading').length
      const before = count()

      search('bell')

      expect(count()).toBeGreaterThan(0)
      expect(count()).toBeLessThan(before)
    })

    it('treats spaces and hyphens like underscores', () => {
      renderList()

      search('arrow right')

      expect(document.querySelector('#arrow_right')).not.toBeNull()
      expect(document.querySelector('#bell')).toBeNull()

      search('ARROW-RIGHT')

      expect(document.querySelector('#arrow_right')).not.toBeNull()
      expect(document.querySelector('#bell')).toBeNull()
    })

    it('keeps the search when Show filled is turned on, and keeps Show filled when the search is cleared', () => {
      renderList()

      search('love')

      expect(document.querySelector('#heart')).not.toBeNull()

      const showFilled = screen.getByRole('checkbox', {
        name: 'Show filled',
      })
      fireEvent.click(showFilled)

      expect(document.querySelector('#heart')).not.toBeNull()
      expect(document.querySelector('#star')).toBeNull()

      search('')

      expect(document.querySelector('#heart')).not.toBeNull()
      expect(document.querySelector('#star')).not.toBeNull()
      expect(document.querySelector('#bell')).toBeNull()
      expect((showFilled as HTMLInputElement).checked).toBe(true)
    })

    it('keeps the status region in the page before a search has no match', () => {
      renderList()

      const status = document.querySelector('[role="status"]')

      expect(status).not.toBeNull()
      expect(status.textContent).toBe('')

      search('no-such-icon-xyz')

      expect(document.querySelector('[role="status"]')).toBe(status)
      expect(status.textContent).toContain('No icons found')
    })

    it('shows a message and keeps the search field when nothing matches', () => {
      renderList()

      search('no-such-icon-xyz')

      expect(document.querySelector('h3.dnb-heading')).toBeNull()
      const messages = Array.from(
        document.querySelectorAll('[role="status"]')
      ).map((element) => element.textContent)

      expect(messages.join(' ')).toContain('No icons found')
      expect(messages.join(' ')).toContain('no-such-icon-xyz')
      expect(document.querySelector('input[type="search"]')).not.toBeNull()
    })
  })
})
