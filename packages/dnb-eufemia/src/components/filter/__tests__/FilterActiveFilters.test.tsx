import { act, render, fireEvent, waitFor } from '@testing-library/react'
import { axeComponent } from '../../../core/test-utils/testSetup'
import FilterRoot from '../FilterRoot'
import FilterActiveFilters from '../FilterActiveFilters'
import FilterSearch from '../FilterSearch'
import FilterSelection from '../FilterSelection'
import FilterPanel from '../FilterPanel'
import FilterPanelButton from '../FilterPanelButton'
import { useFilterContext } from '../hooks/useFilter'

describe('Filter.ActiveFilters', () => {
  it('is hidden when no filters are active', () => {
    render(
      <FilterRoot>
        <FilterActiveFilters />
      </FilterRoot>
    )

    const content = document.querySelector('.dnb-filter__active-filters')

    expect(content).not.toBeInTheDocument()
  })

  it('renders active filter tags', () => {
    function SetFilter() {
      const ctx = useFilterContext()
      return (
        <button
          onClick={() =>
            ctx.setFilter('type', {
              value: 'incoming',
              label: 'Innkommende',
            })
          }
        >
          Set
        </button>
      )
    }

    render(
      <FilterRoot>
        <SetFilter />
        <FilterActiveFilters />
      </FilterRoot>
    )

    fireEvent.click(document.querySelector('button'))

    const tag = document.querySelector('.dnb-chip__button')

    expect(tag).toBeInTheDocument()
    expect(tag.textContent).toContain('Innkommende')
  })

  it('shows category label in tag when showCategoryLabel is true', () => {
    function SetFilter() {
      const ctx = useFilterContext()
      return (
        <button
          onClick={() =>
            ctx.setFilter('type', {
              value: 'incoming',
              label: 'Innkommende',
              categoryLabel: 'Betalingstype',
            })
          }
        >
          Set
        </button>
      )
    }

    render(
      <FilterRoot>
        <SetFilter />
        <FilterActiveFilters showCategoryLabel />
      </FilterRoot>
    )

    fireEvent.click(document.querySelector('button'))

    const tag = document.querySelector('.dnb-chip__button')

    expect(tag.textContent).toContain('Betalingstype: Innkommende')
  })

  it('hides filter label in tag by default', () => {
    function SetFilter() {
      const ctx = useFilterContext()
      return (
        <button
          onClick={() =>
            ctx.setFilter('type', {
              value: 'incoming',
              label: 'Innkommende',
              categoryLabel: 'Betalingstype',
            })
          }
        >
          Set
        </button>
      )
    }

    render(
      <FilterRoot>
        <SetFilter />
        <FilterActiveFilters />
      </FilterRoot>
    )

    fireEvent.click(document.querySelector('button'))

    const tag = document.querySelector('.dnb-chip__button')

    expect(tag.textContent).toContain('Innkommende')
    expect(tag.textContent).not.toContain('Betalingstype')
  })

  it('moves focus to the next chip, the previous chip, and then the panel button when filters are removed', () => {
    function SetFilters() {
      const ctx = useFilterContext()
      return (
        <button
          data-testid="set"
          onClick={() => {
            ctx.setFilter('a', { value: 'a', label: 'A' })
            ctx.setFilter('b', { value: 'b', label: 'B' })
            ctx.setFilter('c', { value: 'c', label: 'C' })
          }}
        >
          Set
        </button>
      )
    }

    render(
      <FilterRoot>
        <SetFilters />
        <FilterPanelButton />
        <FilterActiveFilters />
      </FilterRoot>
    )

    fireEvent.click(document.querySelector('[data-testid="set"]'))

    const chip = (name: string) =>
      Array.from(
        document.querySelectorAll<HTMLButtonElement>('.dnb-chip__button')
      ).find((button) => button.textContent.endsWith(name))

    chip('B').focus()
    fireEvent.keyDown(chip('B'), { key: 'Delete' })
    expect(chip('B')).toBeUndefined()
    expect(document.activeElement).toBe(chip('C'))

    fireEvent.click(chip('C'))
    expect(chip('C')).toBeUndefined()
    expect(document.activeElement).toBe(chip('A'))

    fireEvent.click(chip('A'))
    expect(chip('A')).toBeUndefined()
    expect(document.activeElement).toBe(
      document.querySelector('button[aria-expanded]')
    )
  })

  it('keeps focus on the next chip when a removal reaches the collapsible threshold', async () => {
    function SetFilters() {
      const ctx = useFilterContext()
      return (
        <button
          data-testid="set"
          onClick={() => {
            ctx.setFilter('a', { value: 'a', label: 'A' })
            ctx.setFilter('b', { value: 'b', label: 'B' })
            ctx.setFilter('c', { value: 'c', label: 'C' })
            ctx.setFilter('d', { value: 'd', label: 'D' })
          }}
        >
          Set
        </button>
      )
    }

    render(
      <FilterRoot>
        <SetFilters />
        <FilterPanelButton />
        <FilterActiveFilters collapsibleThreshold={2} />
      </FilterRoot>
    )

    fireEvent.click(document.querySelector('[data-testid="set"]'))
    fireEvent.click(
      document.querySelector('.dnb-accordion__tertiary-button')
    )

    const chip = (name: string) =>
      Array.from(
        document.querySelectorAll<HTMLButtonElement>('.dnb-chip__button')
      ).find((button) => button.textContent.endsWith(name))

    await waitFor(() => expect(chip('B')).toBeInTheDocument())

    // 4 to 3 filters: still above the threshold
    chip('B').focus()
    fireEvent.keyDown(chip('B'), { key: 'Delete' })
    await waitFor(() => expect(chip('B')).toBeUndefined())
    expect(document.activeElement).toBe(chip('C'))

    // 3 to 2 filters: the list stops being collapsible and mounts the chips again
    fireEvent.keyDown(chip('C'), { key: 'Delete' })
    await waitFor(() => expect(chip('C')).toBeUndefined())
    expect(
      document.querySelector('.dnb-accordion__tertiary-button')
    ).not.toBeInTheDocument()
    expect(document.activeElement).toBe(chip('D'))
  })

  it('moves focus to the search field after the last chip without a panel button', () => {
    function SetFilters() {
      const ctx = useFilterContext()
      return (
        <button
          data-testid="set"
          onClick={() => {
            ctx.setFilter('a', { value: 'a', label: 'A' })
            ctx.setFilter('b', { value: 'b', label: 'B' })
          }}
        >
          Set
        </button>
      )
    }

    render(
      <FilterRoot>
        <SetFilters />
        <FilterSearch label="Search" />
        <FilterActiveFilters />
      </FilterRoot>
    )

    fireEvent.click(document.querySelector('[data-testid="set"]'))

    const chip = (name: string) =>
      Array.from(
        document.querySelectorAll<HTMLButtonElement>('.dnb-chip__button')
      ).find((button) => button.textContent.endsWith(name))

    chip('A').focus()
    fireEvent.keyDown(chip('A'), { key: 'Delete' })
    expect(document.activeElement).toBe(chip('B'))

    fireEvent.keyDown(chip('B'), { key: 'Delete' })
    expect(chip('B')).toBeUndefined()
    expect(document.activeElement).toBe(
      document.querySelector('.dnb-filter__search input')
    )
  })

  it('moves focus to the search field after clear all without a panel button', () => {
    function SetFilters() {
      const ctx = useFilterContext()
      return (
        <button
          data-testid="set"
          onClick={() => {
            ctx.setFilter('a', { value: 'a', label: 'A' })
            ctx.setFilter('b', { value: 'b', label: 'B' })
          }}
        >
          Set
        </button>
      )
    }

    render(
      <FilterRoot>
        <SetFilters />
        <FilterSearch label="Search" />
        <FilterActiveFilters />
      </FilterRoot>
    )

    fireEvent.click(document.querySelector('[data-testid="set"]'))

    const clearAll = document.querySelector<HTMLButtonElement>(
      '.dnb-filter__active-filters__header .dnb-button'
    )
    clearAll.focus()
    fireEvent.click(clearAll)
    expect(clearAll).not.toBeInTheDocument()
    expect(document.activeElement).toBe(
      document.querySelector('.dnb-filter__search input')
    )
  })

  it('removes filter when tag is clicked', () => {
    function SetFilter() {
      const ctx = useFilterContext()
      return (
        <button
          data-testid="set"
          onClick={() => ctx.setFilter('type', { value: 'a', label: 'A' })}
        >
          Set
        </button>
      )
    }

    function FilterState() {
      const ctx = useFilterContext()
      return (
        <span data-testid="count">{Object.keys(ctx.filters).length}</span>
      )
    }

    render(
      <FilterRoot>
        <SetFilter />
        <FilterActiveFilters />
        <FilterState />
      </FilterRoot>
    )

    fireEvent.click(document.querySelector('[data-testid="set"]'))

    expect(
      document.querySelector('[data-testid="count"]').textContent
    ).toBe('1')

    const removeButton = document.querySelector('.dnb-chip__button')
    fireEvent.click(removeButton)

    expect(
      document.querySelector('[data-testid="count"]').textContent
    ).toBe('0')
  })

  it('shows tags when FilterSelection checkbox is checked', () => {
    render(
      <FilterRoot>
        <FilterPanelButton>Filters</FilterPanelButton>
        <FilterPanel>
          <FilterSelection
            label="Type"
            filterKey="/type"
            defaultOpen
            data={[
              { value: 'card', label: 'Card' },
              { value: 'transfer', label: 'Transfer' },
            ]}
          />
        </FilterPanel>
        <FilterActiveFilters />
      </FilterRoot>
    )

    fireEvent.click(document.querySelector('.dnb-button'))

    const checkbox = document.querySelector('.dnb-checkbox__input')
    fireEvent.click(checkbox)

    const tag = document.querySelector('.dnb-chip__button')

    expect(tag).toBeInTheDocument()
    expect(tag.textContent).toContain('Card')
  })
})

describe('Filter.ActiveFilters events', () => {
  it('calls onRemove when a filter tag is removed', () => {
    const onRemove = vi.fn()

    function SetFilter() {
      const ctx = useFilterContext()
      return (
        <button
          onClick={() =>
            ctx.setFilter('type', { value: 'a', label: 'Type A' })
          }
        >
          Set
        </button>
      )
    }

    render(
      <FilterRoot>
        <SetFilter />
        <FilterActiveFilters onRemove={onRemove} />
      </FilterRoot>
    )

    fireEvent.click(document.querySelector('button'))

    const removeButton = document.querySelector('.dnb-chip__button')
    fireEvent.click(removeButton)

    expect(onRemove).toHaveBeenCalledTimes(1)
    expect(onRemove).toHaveBeenCalledWith('type')
  })
})

describe('Filter.ActiveFilters accessibility', () => {
  it('hides the visual label from screen readers', () => {
    function SetFilter() {
      const ctx = useFilterContext()
      return (
        <button
          onClick={() =>
            ctx.setFilter('type', {
              value: 'a',
              label: 'A',
            })
          }
        >
          Set
        </button>
      )
    }

    render(
      <FilterRoot>
        <SetFilter />
        <FilterActiveFilters />
      </FilterRoot>
    )

    fireEvent.click(document.querySelector('button'))

    const label = document.querySelector(
      '.dnb-filter__active-filters__label'
    )

    expect(label).toHaveAttribute('aria-hidden', 'true')
  })

  it('has no axe violations', async () => {
    function SetFilter() {
      const ctx = useFilterContext()
      return (
        <button
          onClick={() =>
            ctx.setFilter('type', {
              value: 'a',
              label: 'A',
            })
          }
        >
          Set
        </button>
      )
    }

    const { container } = render(
      <FilterRoot>
        <SetFilter />
        <FilterActiveFilters />
      </FilterRoot>
    )

    fireEvent.click(document.querySelector('button'))

    expect(await axeComponent(container)).toHaveNoViolations()
  })
})

describe('Filter.ActiveFilters collapsible', () => {
  function SetManyFilters({ count }: { count: number }) {
    const ctx = useFilterContext()
    return (
      <button
        data-testid="set-many"
        onClick={() => {
          for (let i = 0; i < count; i++) {
            ctx.setFilter(`/type/${i}`, {
              value: String(i),
              label: `Filter ${i}`,
            })
          }
        }}
      >
        Set
      </button>
    )
  }

  it('does not show collapsible when below threshold', () => {
    render(
      <FilterRoot>
        <SetManyFilters count={3} />
        <FilterActiveFilters collapsibleThreshold={5} />
      </FilterRoot>
    )

    fireEvent.click(document.querySelector('[data-testid="set-many"]'))

    expect(
      document.querySelector('.dnb-filter__active-filters__label')
    ).toBeInTheDocument()
    expect(
      document.querySelector('.dnb-accordion')
    ).not.toBeInTheDocument()
  })

  it('shows a clear all button without collapsibleThreshold', () => {
    render(
      <FilterRoot>
        <SetManyFilters count={2} />
        <FilterActiveFilters />
      </FilterRoot>
    )

    fireEvent.click(document.querySelector('[data-testid="set-many"]'))

    const buttons = document.querySelectorAll(
      '.dnb-filter__active-filters .dnb-button--tertiary'
    )
    const clearButton = Array.from(buttons).find((btn) =>
      btn.textContent.includes('Fjern alle')
    )

    expect(clearButton).toBeInTheDocument()
    expect(clearButton.querySelector('.dnb-icon')).not.toBeInTheDocument()
  })

  it('uses the CSS gap layout engine for the header', () => {
    render(
      <FilterRoot>
        <SetManyFilters count={2} />
        <FilterActiveFilters />
      </FilterRoot>
    )

    fireEvent.click(document.querySelector('[data-testid="set-many"]'))

    expect(
      document.querySelector('.dnb-filter__active-filters__header')
    ).toHaveClass('dnb-flex-container--css-gap')
  })

  it('clears all filters when clear all is clicked without collapsibleThreshold', () => {
    function FilterState() {
      const ctx = useFilterContext()
      return (
        <span data-testid="count">{Object.keys(ctx.filters).length}</span>
      )
    }

    render(
      <FilterRoot>
        <SetManyFilters count={3} />
        <FilterActiveFilters />
        <FilterState />
      </FilterRoot>
    )

    fireEvent.click(document.querySelector('[data-testid="set-many"]'))

    expect(
      document.querySelector('[data-testid="count"]').textContent
    ).toBe('3')

    const buttons = document.querySelectorAll(
      '.dnb-filter__active-filters .dnb-button--tertiary'
    )
    const clearButton = Array.from(buttons).find((btn) =>
      btn.textContent.includes('Fjern alle')
    )
    fireEvent.click(clearButton)

    expect(
      document.querySelector('[data-testid="count"]').textContent
    ).toBe('0')
  })

  it('preserves search when clear all is clicked', () => {
    function FilterState() {
      const ctx = useFilterContext()
      return (
        <>
          <span data-testid="count">
            {Object.keys(ctx.filters).length}
          </span>
          <span data-testid="search">{ctx.search}</span>
        </>
      )
    }

    render(
      <FilterRoot>
        <FilterSearch label="Søk" />
        <SetManyFilters count={3} />
        <FilterPanelButton>Filters</FilterPanelButton>
        <FilterPanel>
          <p>Content</p>
        </FilterPanel>
        <FilterActiveFilters />
        <FilterState />
      </FilterRoot>
    )

    const input = document.querySelector('input')

    fireEvent.change(input, { target: { value: 'card' } })
    fireEvent.click(document.querySelector('[data-testid="set-many"]'))
    fireEvent.click(document.querySelector('button[aria-expanded]'))

    expect(
      document.querySelector('.dnb-filter__panel')
    ).toBeInTheDocument()

    const buttons = document.querySelectorAll(
      '.dnb-filter__active-filters .dnb-button--tertiary'
    )
    const clearButton = Array.from(buttons).find((btn) =>
      btn.textContent.includes('Fjern alle')
    )
    fireEvent.click(clearButton)

    expect(
      document.querySelector('[data-testid="count"]').textContent
    ).toBe('0')
    expect(
      document.querySelector('[data-testid="search"]').textContent
    ).toBe('card')
    expect(input).toHaveValue('card')
    expect(
      document.querySelector('.dnb-filter__panel')
    ).not.toBeInTheDocument()
    expect(document.querySelector('button[aria-expanded]')).toHaveFocus()
  })

  it('shows collapsible accordion when above threshold', () => {
    render(
      <FilterRoot>
        <SetManyFilters count={6} />
        <FilterActiveFilters collapsibleThreshold={5} />
      </FilterRoot>
    )

    fireEvent.click(document.querySelector('[data-testid="set-many"]'))

    expect(document.querySelector('.dnb-accordion')).toBeInTheDocument()
    expect(
      document.querySelector('.dnb-filter__active-filters__label')
    ).not.toBeInTheDocument()
  })

  it('gives the accordion an id that is a valid CSS identifier', () => {
    render(
      <FilterRoot>
        <SetManyFilters count={6} />
        <FilterActiveFilters collapsibleThreshold={5} />
      </FilterRoot>
    )

    fireEvent.click(document.querySelector('[data-testid="set-many"]'))

    const button = document.querySelector(
      '.dnb-accordion__tertiary-button'
    )
    const contentId = button.getAttribute('aria-controls')

    expect(contentId).toMatch(/^id-[a-zA-Z0-9-]+-content$/)
    expect(document.getElementById(contentId)).toBeInTheDocument()
    expect(() => document.querySelector(`#${contentId}`)).not.toThrow()
  })

  it('shows filter count in the accordion title', () => {
    render(
      <FilterRoot>
        <SetManyFilters count={6} />
        <FilterActiveFilters collapsibleThreshold={5} />
      </FilterRoot>
    )

    fireEvent.click(document.querySelector('[data-testid="set-many"]'))

    const accordion = document.querySelector('.dnb-accordion')

    expect(accordion.textContent).toContain('6')
  })

  it('shows a clear all button', () => {
    render(
      <FilterRoot>
        <SetManyFilters count={6} />
        <FilterActiveFilters collapsibleThreshold={5} />
      </FilterRoot>
    )

    fireEvent.click(document.querySelector('[data-testid="set-many"]'))

    const buttons = document.querySelectorAll(
      '.dnb-filter__active-filters .dnb-button--tertiary'
    )
    const clearButton = Array.from(buttons).find((btn) =>
      btn.textContent.includes('Fjern alle')
    )

    expect(clearButton).toBeInTheDocument()
    expect(clearButton.querySelector('.dnb-icon')).not.toBeInTheDocument()
  })

  it('clears all filters when clear all is clicked', () => {
    function FilterState() {
      const ctx = useFilterContext()
      return (
        <span data-testid="count">{Object.keys(ctx.filters).length}</span>
      )
    }

    render(
      <FilterRoot>
        <SetManyFilters count={6} />
        <FilterActiveFilters collapsibleThreshold={5} />
        <FilterState />
      </FilterRoot>
    )

    fireEvent.click(document.querySelector('[data-testid="set-many"]'))

    expect(
      document.querySelector('[data-testid="count"]').textContent
    ).toBe('6')

    const buttons = document.querySelectorAll(
      '.dnb-filter__active-filters .dnb-button--tertiary'
    )
    const clearButton = Array.from(buttons).find((btn) =>
      btn.textContent.includes('Fjern alle')
    )
    fireEvent.click(clearButton)

    expect(
      document.querySelector('[data-testid="count"]').textContent
    ).toBe('0')
  })

  it('wraps tags in a scroll view when accordion is expanded', () => {
    render(
      <FilterRoot>
        <SetManyFilters count={6} />
        <FilterActiveFilters collapsibleThreshold={5} />
      </FilterRoot>
    )

    fireEvent.click(document.querySelector('[data-testid="set-many"]'))

    // Expand the accordion
    const accordionButton = document.querySelector(
      '.dnb-accordion__tertiary-button'
    )
    fireEvent.click(accordionButton)

    expect(
      document.querySelector('.dnb-filter__active-filters__scroll')
    ).toBeInTheDocument()
    expect(document.querySelector('.dnb-scroll-view')).toBeInTheDocument()
  })

  it('renders tags inside the accordion content when expanded', () => {
    render(
      <FilterRoot>
        <SetManyFilters count={6} />
        <FilterActiveFilters collapsibleThreshold={5} />
      </FilterRoot>
    )

    fireEvent.click(document.querySelector('[data-testid="set-many"]'))

    // Expand the accordion
    const accordionButton = document.querySelector(
      '.dnb-accordion__tertiary-button'
    )
    fireEvent.click(accordionButton)

    const tags = document.querySelectorAll('.dnb-chip__button')

    expect(tags.length).toBe(6)
  })

  it('opens collapsed active filters when matching content is found', () => {
    render(
      <FilterRoot>
        <SetManyFilters count={6} />
        <FilterActiveFilters collapsibleThreshold={5} openOnFind />
      </FilterRoot>
    )

    fireEvent.click(document.querySelector('[data-testid="set-many"]'))

    const accordionButton = document.querySelector(
      '.dnb-accordion__tertiary-button'
    )
    const animation = document.querySelector(
      '.dnb-accordion__content.dnb-height-animation'
    )

    expect(accordionButton).toHaveAttribute('aria-expanded', 'false')
    expect(animation).toHaveAttribute('hidden', 'until-found')

    act(() => {
      animation.dispatchEvent(new Event('beforematch'))
    })

    expect(accordionButton).toHaveAttribute('aria-expanded', 'true')
  })
})
