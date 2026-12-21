import {
  act,
  render,
  fireEvent,
  screen,
  waitFor,
  within,
} from '@testing-library/react'
import { afterAll, beforeEach, vi } from 'vitest'
import { axeComponent } from '../../../../../core/test-utils/testSetup'
import { Provider } from '../../../../../shared'
import { Field, Form, Value, makeAjvInstance } from '../../..'
import type { MultiSelectionCustomItem } from '../MultiSelection'
import { createMultiSelectionVirtualization } from '../Virtualization'

const originalScrollIntoView = Object.getOwnPropertyDescriptor(
  HTMLElement.prototype,
  'scrollIntoView'
)

const scrollIntoViewMock = vi.fn()

Object.defineProperty(HTMLElement.prototype, 'scrollIntoView', {
  configurable: true,
  value: scrollIntoViewMock,
  writable: true,
})

describe('MultiSelection', () => {
  beforeEach(() => {
    scrollIntoViewMock.mockClear()
  })

  afterAll(() => {
    if (originalScrollIntoView) {
      Object.defineProperty(
        HTMLElement.prototype,
        'scrollIntoView',
        originalScrollIntoView
      )
      return
    }

    delete (HTMLElement.prototype as Partial<HTMLElement>).scrollIntoView
  })

  describe('virtualization', () => {
    const data = Array.from({ length: 1000 }, (_, index) => ({
      value: `item-${index}`,
      title: `Item ${index}`,
    }))
    const listDriver = createMultiSelectionVirtualization({ overscan: 2 })

    it('renders a window while retaining the full selection data', async () => {
      const onChange = vi.fn()
      render(
        <Field.MultiSelection
          data={data}
          listDriver={listDriver}
          onChange={onChange}
        />
      )

      fireEvent.click(document.querySelector('button'))
      await waitFor(() => {
        expect(
          document.querySelectorAll(
            '.dnb-forms-field-multi-selection__item'
          ).length
        ).toBeGreaterThan(0)
      })
      expect(
        document.querySelectorAll('.dnb-forms-field-multi-selection__item')
          .length
      ).toBeLessThan(data.length)

      fireEvent.click(screen.getByText('Item 0'))
      expect(onChange).toHaveBeenCalledWith(['item-0'], expect.any(Object))
    })

    it('filters the full data set and renders the matching item', async () => {
      render(
        <Field.MultiSelection
          data={data}
          listDriver={listDriver}
          showSearchField
        />
      )

      fireEvent.click(document.querySelector('button'))
      const input = document.querySelector<HTMLInputElement>(
        '.dnb-forms-field-multi-selection__search input'
      )
      fireEvent.change(input, { target: { value: '999' } })

      expect(
        await screen.findByRole('checkbox', { name: 'Item 999' })
      ).toBeInTheDocument()
      expect(screen.queryByText('Item 0')).not.toBeInTheDocument()
    })

    it('keeps nested parent and child selection behavior', async () => {
      const onChange = vi.fn()
      render(
        <Field.MultiSelection
          data={[
            {
              value: 'parent',
              title: 'Parent',
              children: [
                { value: 'child-1', title: 'Child 1' },
                { value: 'child-2', title: 'Child 2' },
              ],
            },
          ]}
          listDriver={listDriver}
          onChange={onChange}
        />
      )

      fireEvent.click(document.querySelector('button'))
      fireEvent.click(await screen.findByText('Parent'))

      expect(onChange).toHaveBeenCalledWith(
        expect.arrayContaining(['parent', 'child-1', 'child-2']),
        expect.any(Object)
      )
      expect(screen.getByText('Child 1').closest('li')).toHaveClass(
        'dnb-forms-field-multi-selection__item--level-1'
      )
    })

    it('reattaches virtualization after reopening', async () => {
      render(<Field.MultiSelection data={data} listDriver={listDriver} />)

      const trigger = document.querySelector<HTMLButtonElement>('button')
      fireEvent.click(trigger)
      await waitFor(() => {
        expect(screen.getByText('Item 0')).toBeInTheDocument()
      })

      fireEvent.click(trigger)
      await waitFor(() => {
        expect(
          document.querySelector(
            '.dnb-forms-field-multi-selection__virtual-content'
          )
        ).not.toBeInTheDocument()
      })

      fireEvent.click(trigger)
      await waitFor(() => {
        expect(screen.getByText('Item 0')).toBeInTheDocument()
      })
    })

    it('keeps Select all operating on the full data set', async () => {
      const onChange = vi.fn()
      render(
        <Field.MultiSelection
          data={data}
          listDriver={listDriver}
          showSelectAll
          onChange={onChange}
        />
      )

      fireEvent.click(document.querySelector('button'))
      fireEvent.click(await screen.findByText('Velg alle'))

      expect(onChange.mock.calls.at(-1)[0]).toHaveLength(data.length)
    })

    it('constrains the inline list when virtualized', () => {
      render(
        <Field.MultiSelection
          variant="inline"
          data={data}
          listDriver={listDriver}
        />
      )

      expect(
        document.querySelector<HTMLElement>(
          '.dnb-forms-field-multi-selection__items'
        ).style.maxHeight
      ).toBe('32rem')
      expect(
        document.querySelectorAll('.dnb-forms-field-multi-selection__item')
          .length
      ).toBeLessThan(data.length)
    })

    it('has valid accessibility semantics', async () => {
      const result = render(
        <Field.MultiSelection
          label="Select items"
          data={data}
          listDriver={listDriver}
          showSearchField
          showSelectAll
        />
      )

      fireEvent.click(document.querySelector('button'))
      await waitFor(() => {
        expect(screen.getByText('Item 0')).toBeInTheDocument()
      })

      // The virtualized list renders again in the next animation frame
      await act(async () => {
        await new Promise((resolve) => requestAnimationFrame(resolve))
      })

      expect(await axeComponent(result)).toHaveNoViolations()
    })

    it('navigates to virtualized items with the arrow keys', async () => {
      render(
        <Field.MultiSelection
          data={data}
          listDriver={listDriver}
          showSearchField
        />
      )

      const trigger = document.querySelector<HTMLButtonElement>('button')
      fireEvent.click(trigger)
      const searchInput = document.querySelector<HTMLInputElement>(
        '.dnb-forms-field-multi-selection__search input'
      )
      act(() => {
        searchInput.focus()
      })
      fireEvent.keyDown(searchInput, { key: 'ArrowDown' })

      await waitFor(() => {
        expect(document.activeElement).toBe(
          screen.getByRole('checkbox', { name: 'Item 0' })
        )
      })
    })
  })

  it('renders with label and trigger button', async () => {
    const data = [
      { value: 'option1', title: 'Option 1' },
      { value: 'option2', title: 'Option 2' },
    ]

    render(
      <Provider locale="en-GB">
        <Field.MultiSelection label="Select items" data={data} />
      </Provider>
    )

    expect(screen.getByText('Select items')).toBeInTheDocument()

    await waitFor(
      () => {
        expect(
          document.querySelector('.dnb-dropdown__text__inner')
        ).toHaveTextContent('0 of 2 selected')
      },
      { timeout: 3000 }
    )
  })

  it('should update options when "dataPath" data changes', async () => {
    function ChangeOptions() {
      const { update } = Form.useData()

      return (
        <button
          type="button"
          onClick={() => {
            update('/myList', [{ value: 'baz', title: 'Baz!' }])
          }}
        >
          Change options
        </button>
      )
    }

    render(
      <Form.Handler
        data={{
          myList: [{ value: 'foo', title: 'Foo!' }],
          mySelection: ['foo'],
        }}
      >
        <Field.MultiSelection path="/mySelection" dataPath="/myList" />
        <ChangeOptions />
      </Form.Handler>
    )

    fireEvent.click(document.querySelector('.dnb-dropdown__trigger'))

    await waitFor(() => {
      expect(screen.getByText('Foo!')).toBeInTheDocument()
    })
    expect(screen.queryByText('Baz!')).not.toBeInTheDocument()

    fireEvent.click(screen.getByText('Change options'))

    await waitFor(() => {
      expect(screen.getByText('Baz!')).toBeInTheDocument()
    })
    expect(screen.queryByText('Foo!')).not.toBeInTheDocument()
  })

  it('renders trigger with dropdown styling classes', () => {
    const data = [
      { value: 'option1', title: 'Option 1' },
      { value: 'option2', title: 'Option 2' },
    ]

    render(<Field.MultiSelection data={data} />)

    const triggerButton = document.querySelector('button')
    expect(triggerButton).toHaveClass('dnb-dropdown__trigger')

    const shell = triggerButton.closest('.dnb-dropdown__shell')
    expect(shell).toBeInTheDocument()

    const wrapper = shell?.closest('.dnb-dropdown--stretch')
    expect(wrapper).toBeInTheDocument()
    expect(wrapper).toHaveClass('dnb-dropdown--icon-position-right')
  })

  it('opens popover when label is clicked', async () => {
    const data = [
      { value: 'option1', title: 'Option 1' },
      { value: 'option2', title: 'Option 2' },
    ]

    render(<Field.MultiSelection label="Select items" data={data} />)

    fireEvent.click(screen.getByText('Select items'))

    await waitFor(
      () => {
        expect(screen.getByText('Option 1')).toBeInTheDocument()
      },
      { timeout: 3000 }
    )
  })

  it('opens popover when trigger button is clicked', async () => {
    const data = [
      { value: 'option1', title: 'Option 1' },
      { value: 'option2', title: 'Option 2' },
    ]

    render(<Field.MultiSelection data={data} />)

    const triggerButton = document.querySelector('button')
    fireEvent.click(triggerButton)

    await waitFor(
      () => {
        expect(screen.getByText('Option 1')).toBeInTheDocument()
      },
      { timeout: 3000 }
    )
  })

  it('exposes the selection count through aria-describedby in the zero-selected state', () => {
    const data = [
      { value: 'option1', title: 'Option 1' },
      { value: 'option2', title: 'Option 2' },
      { value: 'option3', title: 'Option 3' },
      { value: 'option4', title: 'Option 4' },
      { value: 'option5', title: 'Option 5' },
    ]

    const { container } = render(
      <Provider locale="en-GB">
        <Field.MultiSelection label="Select items" data={data} />
      </Provider>
    )

    const triggerButton = document.querySelector('button')
    const describedBy = triggerButton.getAttribute('aria-describedby')
    const selectionCountId = `${triggerButton.id}-selection-count`

    expect(describedBy).toBeTruthy()
    expect(describedBy).toContain(selectionCountId)

    const selectionCount = container.querySelector(`#${selectionCountId}`)
    const visibleCount = container.querySelector(
      '.dnb-dropdown__text.dnb-button__text'
    )

    expect(selectionCount).toHaveTextContent('0 of 5 selected')
    expect(selectionCount).toHaveClass('dnb-sr-only')
    expect(visibleCount).toHaveAttribute('aria-hidden', 'true')
  })

  it('updates the described selection count after selecting an item', async () => {
    const data = [
      { value: 'option1', title: 'Option 1' },
      { value: 'option2', title: 'Option 2' },
    ]

    const { container } = render(
      <Provider locale="en-GB">
        <Field.MultiSelection label="Select items" data={data} />
      </Provider>
    )

    fireEvent.click(document.querySelector('button'))

    await waitFor(
      () => {
        expect(screen.getByText('Option 1')).toBeInTheDocument()
      },
      { timeout: 3000 }
    )

    const firstItem = document.querySelector(
      '.dnb-forms-field-multi-selection__item'
    ) as HTMLElement

    fireEvent.click(firstItem)

    await waitFor(
      () => {
        const selectionCount = container.querySelector(
          '.dnb-sr-only[id$="-selection-count"]'
        )

        expect(selectionCount).toHaveTextContent('1 of 2 selected')
        expect(
          document.querySelector('.dnb-dropdown__text__inner')
        ).toHaveTextContent('1 of 2 selected')
      },
      { timeout: 3000 }
    )
  })

  it('announces the checked count after a selection change', async () => {
    const data = [
      { value: 'option1', title: 'Option 1' },
      { value: 'option2', title: 'Option 2' },
    ]

    render(
      <Provider locale="en-GB">
        <Field.MultiSelection data={data} />
      </Provider>
    )

    fireEvent.click(document.querySelector('button'))

    await waitFor(
      () => {
        expect(screen.getByText('Option 1')).toBeInTheDocument()
      },
      { timeout: 3000 }
    )

    const firstItem = document.querySelector(
      '.dnb-forms-field-multi-selection__item'
    ) as HTMLElement

    fireEvent.click(firstItem)

    await waitFor(
      () => {
        expect(document.querySelector('.dnb-aria-live')).toHaveTextContent(
          '1 of 2 selected'
        )
      },
      { timeout: 3000 }
    )
  })

  it('opens popover and focuses first checkbox when pressing ArrowDown on the trigger', async () => {
    const data = [
      { value: 'option1', title: 'Option 1' },
      { value: 'option2', title: 'Option 2' },
    ]

    render(<Field.MultiSelection data={data} />)

    const triggerButton = document.querySelector('button')
    triggerButton.focus()

    fireEvent.keyDown(triggerButton, { key: 'ArrowDown' })

    await waitFor(
      () => {
        const firstCheckbox = document.querySelector(
          '.dnb-forms-field-multi-selection__items .dnb-checkbox__input'
        )

        expect(screen.getByText('Option 1')).toBeInTheDocument()
        expect(document.activeElement).toBe(firstCheckbox)
      },
      { timeout: 3000 }
    )
  })

  it('opens popover and focuses last checkbox when pressing ArrowUp on the trigger', async () => {
    const data = [
      { value: 'option1', title: 'Option 1' },
      { value: 'option2', title: 'Option 2' },
    ]

    render(<Field.MultiSelection data={data} />)

    const triggerButton = document.querySelector('button')
    triggerButton.focus()

    fireEvent.keyDown(triggerButton, { key: 'ArrowUp' })

    await waitFor(
      () => {
        const checkboxes = document.querySelectorAll(
          '.dnb-forms-field-multi-selection__items .dnb-checkbox__input'
        )

        expect(screen.getByText('Option 1')).toBeInTheDocument()
        expect(document.activeElement).toBe(checkboxes[1])
      },
      { timeout: 3000 }
    )
  })

  describe('width', () => {
    it('applies the requested field width', () => {
      const data = [{ value: 'option1', title: 'Option 1' }]

      const { container } = render(
        <Field.MultiSelection data={data} width="medium" />
      )

      expect(
        container.querySelector(
          '.dnb-forms-field-block__contents--width-medium'
        )
      ).toBeInTheDocument()
    })
  })

  it('toggles an item when its row is clicked', async () => {
    const data = [
      {
        value: 'option1',
        title: 'Option 1',
        text: 'Additional details',
      },
    ]

    render(
      <Provider locale="en-GB">
        <Field.MultiSelection data={data} />
      </Provider>
    )

    fireEvent.click(document.querySelector('button'))

    await waitFor(
      () => {
        expect(screen.getByText('Option 1')).toBeInTheDocument()
      },
      { timeout: 3000 }
    )

    const item = document.querySelector(
      '.dnb-forms-field-multi-selection__item'
    ) as HTMLElement

    fireEvent.click(item)

    await waitFor(
      () => {
        expect(
          document.querySelector('.dnb-dropdown__text__inner')
        ).toHaveTextContent('1 of 1 selected')
      },
      { timeout: 3000 }
    )
  })

  describe('showConfirmButton', () => {
    it('offers to skip more than 20 options and focuses the confirm button', async () => {
      const data = Array.from({ length: 21 }, (_, index) => ({
        value: 'option' + (index + 1),
        title: 'Option ' + (index + 1),
      }))

      render(
        <Provider locale="en-GB">
          <Field.MultiSelection data={data} showConfirmButton />
        </Provider>
      )

      fireEvent.click(document.querySelector('.dnb-dropdown__trigger'))

      const skipContent = await screen.findByText(
        'Skip options and go to actions'
      )
      fireEvent.keyUp(skipContent, { key: 'Tab' })
      fireEvent.click(
        await screen.findByRole('button', {
          name: 'Skip options and go to actions',
        })
      )

      await waitFor(() => {
        expect(document.activeElement?.textContent).toBe(
          'Confirm (0 selected)'
        )
      })
    })

    it('does not offer to skip 20 or fewer enabled options', async () => {
      const data = Array.from({ length: 21 }, (_, index) => ({
        value: 'option' + (index + 1),
        title: 'Option ' + (index + 1),
        disabled: index === 0,
      }))

      render(
        <Provider locale="en-GB">
          <Field.MultiSelection data={data} showConfirmButton />
        </Provider>
      )

      fireEvent.click(document.querySelector('.dnb-dropdown__trigger'))

      await screen.findByText('Confirm (0 selected)')
      expect(
        screen.queryByText('Skip options and go to actions')
      ).toBeNull()
    })

    it('shows confirm and cancel buttons in popover when showSearchField is true', async () => {
      const data = [{ value: 'option1', title: 'Option 1' }]

      render(
        <Provider locale="en-GB">
          <Field.MultiSelection
            data={data}
            showSearchField
            showConfirmButton
          />
        </Provider>
      )

      const triggerButton = document.querySelector('button')
      fireEvent.click(triggerButton)

      await waitFor(
        () => {
          expect(
            screen.getByText('Confirm (0 selected)')
          ).toBeInTheDocument()
          expect(screen.getByText('Cancel')).toBeInTheDocument()
        },
        { timeout: 3000 }
      )
    })

    it('does not render Hr separators between popover sections', async () => {
      const data = [{ value: 'option1', title: 'Option 1' }]

      render(
        <Field.MultiSelection
          data={data}
          showSearchField
          showSelectedTags
          showConfirmButton
        />
      )

      fireEvent.click(document.querySelector('button'))

      await waitFor(
        () => {
          expect(
            document.querySelector(
              '.dnb-forms-field-multi-selection__popover-content'
            )
          ).toBeInTheDocument()
        },
        { timeout: 3000 }
      )

      expect(document.querySelectorAll('.dnb-hr')).toHaveLength(0)
    })

    it('places Cancel before Confirm, in visual and tab order', async () => {
      render(
        <Provider locale="en-GB">
          <Field.MultiSelection
            data={[{ value: 'a', title: 'A' }]}
            showConfirmButton
          />
        </Provider>
      )

      fireEvent.click(document.querySelector('button'))

      await waitFor(() =>
        expect(
          document.querySelector(
            '.dnb-forms-field-multi-selection__actions'
          )
        ).toBeInTheDocument()
      )

      const buttons = Array.from(
        document.querySelectorAll(
          '.dnb-forms-field-multi-selection__actions button'
        )
      )
      expect(buttons.map((button) => button.textContent)).toEqual([
        'Cancel',
        'Confirm (0 selected)',
      ])
    })

    it('ignores the shortcut and variant of Provider Search settings', async () => {
      render(
        <Provider Search={{ shortcut: true, variant: 'hero' }}>
          <Field.MultiSelection
            data={[{ value: 'a', title: 'A' }]}
            showSearchField
          />
        </Provider>
      )

      fireEvent.click(document.querySelector('button'))

      await waitFor(() =>
        expect(
          document.querySelector(
            '.dnb-forms-field-multi-selection__search'
          )
        ).toBeInTheDocument()
      )

      const search = document.querySelector(
        '.dnb-forms-field-multi-selection__search'
      )
      expect(search).toHaveClass('dnb-search--default')
      expect(search).not.toHaveClass('dnb-search--hero')
      expect(search).not.toHaveClass('dnb-search--shortcut')
      expect(search.querySelector('.dnb-search__shortcut')).toBeNull()
      expect(
        search.querySelector('input').hasAttribute('aria-keyshortcuts')
      ).toBe(false)
    })

    it('does not update trigger count until confirm button is clicked', async () => {
      const data = [
        { value: 'option1', title: 'Option 1' },
        { value: 'option2', title: 'Option 2' },
      ]

      render(
        <Provider locale="en-GB">
          <Field.MultiSelection data={data} showConfirmButton />
        </Provider>
      )

      const triggerButton = document.querySelector('button')

      // Initially 0 selected
      await waitFor(
        () => {
          expect(
            document.querySelector('.dnb-dropdown__text__inner')
          ).toHaveTextContent('0 of 2 selected')
        },
        { timeout: 3000 }
      )

      // Open popover and select an item
      fireEvent.click(triggerButton)

      await waitFor(
        () => {
          expect(screen.getByText('Option 1')).toBeInTheDocument()
        },
        { timeout: 3000 }
      )

      const option1Checkbox = document.querySelector(
        '.dnb-forms-field-multi-selection__item .dnb-checkbox__input'
      ) as HTMLInputElement
      fireEvent.click(option1Checkbox)

      // Trigger count should still be 0 (not 1) because showConfirmButton is enabled
      expect(
        document.querySelector('.dnb-dropdown__text__inner')
      ).toHaveTextContent('0 of 2 selected')

      // Click confirm to apply the change
      const confirmButton = screen.getByText(/Confirm/)
      fireEvent.click(confirmButton)

      // Now trigger count should be 1
      await waitFor(
        () => {
          expect(
            document.querySelector('.dnb-dropdown__text__inner')
          ).toHaveTextContent('1 of 2 selected')
        },
        { timeout: 3000 }
      )
    })
  })

  describe('showSelectAll', () => {
    it('shows Select all checkbox in popover', async () => {
      const data = [
        { value: 'option1', title: 'Option 1' },
        { value: 'option2', title: 'Option 2' },
      ]

      render(
        <Provider locale="en-GB">
          <Field.MultiSelection data={data} showSelectAll />
        </Provider>
      )

      const triggerButton = document.querySelector('button')
      fireEvent.click(triggerButton)

      await waitFor(
        () => {
          expect(screen.getByText('Select all')).toBeInTheDocument()
        },
        { timeout: 3000 }
      )
    })

    it('includes the Select all checkbox in ArrowDown and ArrowUp navigation', async () => {
      const data = [
        { value: 'option1', title: 'Option 1' },
        { value: 'option2', title: 'Option 2' },
      ]

      render(
        <Provider locale="en-GB">
          <Field.MultiSelection data={data} showSelectAll />
        </Provider>
      )

      fireEvent.click(document.querySelector('button'))

      await waitFor(
        () => {
          expect(screen.getByText('Select all')).toBeInTheDocument()
        },
        { timeout: 3000 }
      )

      const checkboxes = document.querySelectorAll(
        '.dnb-forms-field-multi-selection__items .dnb-checkbox__input'
      )

      const selectAllCheckbox = checkboxes[0] as HTMLElement
      const firstItemCheckbox = checkboxes[1] as HTMLElement

      selectAllCheckbox.focus()
      fireEvent.keyDown(selectAllCheckbox, { key: 'ArrowDown' })
      expect(document.activeElement).toBe(firstItemCheckbox)

      fireEvent.keyDown(firstItemCheckbox, { key: 'ArrowUp' })
      expect(document.activeElement).toBe(selectAllCheckbox)
    })

    it('selects all items when clicking Select all checkbox', async () => {
      const data = [
        { value: 'option1', title: 'Option 1' },
        { value: 'option2', title: 'Option 2' },
      ]

      render(
        <Provider locale="en-GB">
          <Field.MultiSelection data={data} showSelectAll />
        </Provider>
      )

      fireEvent.click(document.querySelector('button'))

      await waitFor(
        () => {
          expect(screen.getByText('Select all')).toBeInTheDocument()
        },
        { timeout: 3000 }
      )

      const selectAllCheckbox = document.querySelector(
        '.dnb-forms-field-multi-selection__item--select-all .dnb-checkbox__input'
      ) as HTMLInputElement

      fireEvent.click(selectAllCheckbox)

      await waitFor(
        () => {
          const allCheckboxes =
            document.querySelectorAll<HTMLInputElement>(
              '.dnb-forms-field-multi-selection__items .dnb-checkbox__input'
            )
          allCheckboxes.forEach((checkbox) => {
            expect(checkbox.checked).toBe(true)
          })
        },
        { timeout: 3000 }
      )
    })

    it('excludes disabled items from Select all', async () => {
      const data = [
        { value: 'option1', title: 'Option 1' },
        { value: 'option2', title: 'Option 2', disabled: true },
      ]

      render(
        <Provider locale="en-GB">
          <Field.MultiSelection data={data} showSelectAll />
        </Provider>
      )

      fireEvent.click(document.querySelector('button'))

      await waitFor(
        () => {
          expect(screen.getByText('Select all')).toBeInTheDocument()
        },
        { timeout: 3000 }
      )

      const selectAllCheckbox = document.querySelector(
        '.dnb-forms-field-multi-selection__item--select-all .dnb-checkbox__input'
      ) as HTMLInputElement

      fireEvent.click(selectAllCheckbox)

      await waitFor(
        () => {
          const enabledCheckbox = document.querySelector<HTMLInputElement>(
            '.dnb-forms-field-multi-selection__item:not(.--disabled):not(.--select-all) .dnb-checkbox__input'
          )
          const disabledCheckbox =
            document.querySelector<HTMLInputElement>(
              '.dnb-forms-field-multi-selection__item--disabled .dnb-checkbox__input'
            )
          expect(enabledCheckbox?.checked).toBe(true)
          expect(disabledCheckbox?.checked).toBe(false)
          expect(disabledCheckbox?.disabled).toBe(true)
        },
        { timeout: 3000 }
      )
    })
  })

  describe('disabled', () => {
    it('disables component when disabled prop is true', () => {
      const data = [{ value: 'option1', title: 'Option 1' }]

      render(<Field.MultiSelection data={data} disabled />)

      const triggerButton = document.querySelector('button')
      expect(triggerButton).toBeDisabled()
    })
  })

  it('focuses first and last checkbox when pressing ArrowDown and ArrowUp after mouse-open', async () => {
    const data = [
      { value: 'option1', title: 'Option 1' },
      { value: 'option2', title: 'Option 2' },
    ]

    render(<Field.MultiSelection data={data} />)

    const triggerButton = document.querySelector('button')
    fireEvent.click(triggerButton)

    await waitFor(
      () => {
        expect(screen.getByText('Option 1')).toBeInTheDocument()
      },
      { timeout: 3000 }
    )

    const checkboxes = document.querySelectorAll(
      '.dnb-forms-field-multi-selection__items .dnb-checkbox__input'
    )
    const firstCheckbox = checkboxes[0] as HTMLElement
    const lastCheckbox = checkboxes[1] as HTMLElement

    triggerButton.focus()
    fireEvent.keyDown(triggerButton, { key: 'ArrowDown' })
    expect(document.activeElement).toBe(firstCheckbox)

    triggerButton.focus()
    fireEvent.keyDown(triggerButton, { key: 'ArrowUp' })
    expect(document.activeElement).toBe(lastCheckbox)
  })

  it('focuses checkbox when pressing ArrowDown on an item', async () => {
    const data = [
      { value: 'option1', title: 'Option 1' },
      { value: 'option2', title: 'Option 2' },
    ]

    render(<Field.MultiSelection data={data} />)

    fireEvent.click(document.querySelector('button'))

    await waitFor(
      () => {
        expect(screen.getByText('Option 1')).toBeInTheDocument()
      },
      { timeout: 3000 }
    )

    const itemDivs = document.querySelectorAll(
      '.dnb-forms-field-multi-selection__item:not(.--select-all)'
    )
    const firstItem = itemDivs[0] as HTMLElement

    fireEvent.keyDown(firstItem, { key: 'ArrowDown' })

    const checkbox = firstItem.querySelector('input[type="checkbox"]')
    expect(document.activeElement).toBe(checkbox)
  })

  it('navigates between checkbox items with ArrowDown and ArrowUp', async () => {
    const data = [
      { value: 'option1', title: 'Option 1' },
      { value: 'option2', title: 'Option 2' },
      { value: 'option3', title: 'Option 3' },
    ]

    render(<Field.MultiSelection data={data} />)

    fireEvent.click(document.querySelector('button'))

    await waitFor(
      () => {
        expect(screen.getByText('Option 1')).toBeInTheDocument()
      },
      { timeout: 3000 }
    )

    const checkboxes = document.querySelectorAll(
      '.dnb-forms-field-multi-selection__items .dnb-checkbox__input'
    )

    const firstCheckbox = checkboxes[0] as HTMLElement
    const secondCheckbox = checkboxes[1] as HTMLElement
    const thirdCheckbox = checkboxes[2] as HTMLElement

    firstCheckbox.focus()
    fireEvent.keyDown(firstCheckbox, { key: 'ArrowDown' })
    expect(document.activeElement).toBe(secondCheckbox)

    fireEvent.keyDown(secondCheckbox, { key: 'ArrowDown' })
    expect(document.activeElement).toBe(thirdCheckbox)

    fireEvent.keyDown(thirdCheckbox, { key: 'ArrowUp' })
    expect(document.activeElement).toBe(secondCheckbox)
  })

  it('wraps keyboard navigation from last item to first and back', async () => {
    const data = [
      { value: 'option1', title: 'Option 1' },
      { value: 'option2', title: 'Option 2' },
      { value: 'option3', title: 'Option 3' },
    ]

    render(<Field.MultiSelection data={data} />)

    fireEvent.click(document.querySelector('button'))

    await waitFor(
      () => {
        expect(screen.getByText('Option 1')).toBeInTheDocument()
      },
      { timeout: 3000 }
    )

    const checkboxes = document.querySelectorAll(
      '.dnb-forms-field-multi-selection__items .dnb-checkbox__input'
    )

    const firstCheckbox = checkboxes[0] as HTMLElement
    const lastCheckbox = checkboxes[checkboxes.length - 1] as HTMLElement

    lastCheckbox.focus()
    fireEvent.keyDown(lastCheckbox, { key: 'ArrowDown' })
    expect(document.activeElement).toBe(firstCheckbox)

    firstCheckbox.focus()
    fireEvent.keyDown(firstCheckbox, { key: 'ArrowUp' })
    expect(document.activeElement).toBe(lastCheckbox)
  })

  it('scrolls the focused item into view during keyboard navigation', async () => {
    const data = [
      { value: 'option1', title: 'Option 1' },
      { value: 'option2', title: 'Option 2' },
      { value: 'option3', title: 'Option 3' },
    ]

    render(<Field.MultiSelection data={data} />)

    fireEvent.click(document.querySelector('button'))

    await waitFor(
      () => {
        expect(screen.getByText('Option 1')).toBeInTheDocument()
      },
      { timeout: 3000 }
    )

    const checkboxes = document.querySelectorAll(
      '.dnb-forms-field-multi-selection__items .dnb-checkbox__input'
    )

    const firstCheckbox = checkboxes[0] as HTMLElement
    const secondCheckbox = checkboxes[1] as HTMLElement
    const secondItem = secondCheckbox.closest(
      '.dnb-forms-field-multi-selection__item'
    ) as HTMLElement

    firstCheckbox.focus()
    fireEvent.keyDown(firstCheckbox, { key: 'ArrowDown' })

    expect(document.activeElement).toBe(secondCheckbox)
    expect(scrollIntoViewMock).toHaveBeenCalledTimes(1)
    expect(scrollIntoViewMock.mock.instances[0]).toBe(secondItem)
    expect(scrollIntoViewMock).toHaveBeenCalledWith({
      behavior: 'smooth',
      block: 'nearest',
    })
  })

  it('navigates nested checkbox items in rendered order with ArrowDown and ArrowUp', async () => {
    const data = [
      {
        value: 'group1',
        title: 'Group 1',
        children: [
          { value: 'child1', title: 'Child 1' },
          { value: 'child2', title: 'Child 2' },
        ],
      },
      { value: 'option2', title: 'Option 2' },
    ]

    render(<Field.MultiSelection data={data} />)

    fireEvent.click(document.querySelector('button'))

    await waitFor(
      () => {
        expect(screen.getByText('Group 1')).toBeInTheDocument()
      },
      { timeout: 3000 }
    )

    const checkboxes = document.querySelectorAll(
      '.dnb-forms-field-multi-selection__items .dnb-checkbox__input'
    )

    const parentCheckbox = checkboxes[0] as HTMLElement
    const firstChildCheckbox = checkboxes[1] as HTMLElement
    const secondChildCheckbox = checkboxes[2] as HTMLElement
    const lastCheckbox = checkboxes[3] as HTMLElement

    parentCheckbox.focus()
    fireEvent.keyDown(parentCheckbox, { key: 'ArrowDown' })
    expect(document.activeElement).toBe(firstChildCheckbox)

    fireEvent.keyDown(firstChildCheckbox, { key: 'ArrowDown' })
    expect(document.activeElement).toBe(secondChildCheckbox)

    fireEvent.keyDown(secondChildCheckbox, { key: 'ArrowDown' })
    expect(document.activeElement).toBe(lastCheckbox)

    fireEvent.keyDown(lastCheckbox, { key: 'ArrowUp' })
    expect(document.activeElement).toBe(secondChildCheckbox)
  })

  describe('showSearchField', () => {
    it('renders selected items before search without separators', async () => {
      const data = Array.from({ length: 11 }, (_, index) => ({
        value: `option${index + 1}`,
        title: `Option ${index + 1}`,
      }))

      render(
        <Field.MultiSelection
          data={data}
          value={['option1']}
          showSearchField
          showSelectedTags
        />
      )

      fireEvent.click(document.querySelector('button'))

      await waitFor(
        () => {
          expect(
            document.querySelector(
              '.dnb-forms-field-multi-selection__selected-items-header'
            )
          ).toBeInTheDocument()
        },
        { timeout: 3000 }
      )

      const popoverContent = document.querySelector(
        '.dnb-forms-field-multi-selection__popover-content'
      ) as HTMLElement
      const sections = Array.from(popoverContent.children)

      expect(sections[0]).toHaveClass(
        'dnb-forms-field-multi-selection__selected-items-header'
      )
      expect(sections[1]).toHaveClass(
        'dnb-forms-field-multi-selection__selected-items'
      )
      expect(sections[2]).toHaveClass(
        'dnb-forms-field-multi-selection__search'
      )
      expect(sections[3]).toHaveClass(
        'dnb-forms-field-multi-selection__items'
      )
    })

    it('renders the search input as type="search"', async () => {
      const data = [
        { value: 'option1', title: 'Option 1' },
        { value: 'option2', title: 'Option 2' },
      ]

      render(<Field.MultiSelection data={data} showSearchField />)

      fireEvent.click(document.querySelector('button'))

      await waitFor(
        () => {
          const searchInput = document.querySelector(
            '.dnb-forms-field-multi-selection__search input'
          )

          expect(searchInput).toHaveAttribute('type', 'search')
          expect(searchInput).toHaveAttribute('autocapitalize', 'none')
          expect(searchInput).toHaveAttribute('autocorrect', 'off')
          expect(searchInput).toHaveAttribute('spellcheck', 'false')
        },
        { timeout: 3000 }
      )
    })

    it('gives the search input an accessible name', async () => {
      const data = [
        { value: 'option1', title: 'Option 1' },
        { value: 'option2', title: 'Option 2' },
      ]

      render(<Field.MultiSelection data={data} showSearchField />)

      fireEvent.click(document.querySelector('button'))

      await waitFor(() => {
        const searchInput = document.querySelector(
          '.dnb-forms-field-multi-selection__search input'
        )

        expect(searchInput).toHaveAccessibleName('Søk')
      })
    })

    it('filters on description text', async () => {
      const data = [
        {
          value: 'option1',
          title: 'Option 1',
          description: 'Matches search',
        },
        {
          value: 'option2',
          title: 'Option 2',
        },
      ]

      render(<Field.MultiSelection data={data} showSearchField />)

      fireEvent.click(document.querySelector('button'))

      const input = document.querySelector('input') as HTMLInputElement
      fireEvent.change(input, { target: { value: 'matches' } })

      await waitFor(
        () => {
          expect(screen.getByText('Option 1')).toBeInTheDocument()
        },
        { timeout: 3000 }
      )

      expect(screen.queryByText('Option 2')).not.toBeInTheDocument()
    })

    it('highlights search matches in item titles', async () => {
      const data = [
        { value: 'option1', title: 'Savings account' },
        { value: 'option2', title: 'Daily card' },
      ]

      render(<Field.MultiSelection data={data} showSearchField />)

      fireEvent.click(document.querySelector('button'))

      const input = document.querySelector(
        '.dnb-forms-field-multi-selection__search input'
      ) as HTMLInputElement
      fireEvent.change(input, { target: { value: 'account' } })

      await waitFor(
        () => {
          const highlight = document.querySelector(
            '.dnb-forms-field-multi-selection__highlighting'
          )

          expect(highlight).toBeInTheDocument()
          expect(highlight?.tagName).toBe('MARK')
          expect(highlight).toHaveTextContent('account')
        },
        { timeout: 3000 }
      )

      expect(screen.queryByText('Daily card')).not.toBeInTheDocument()
    })

    it('highlights search matches in item text and description', async () => {
      const data = [
        {
          value: 'option1',
          title: 'Account',
          text: 'Daily banking',
          description: 'Norwegian customer',
        },
        { value: 'option2', title: 'Card' },
      ]

      render(<Field.MultiSelection data={data} showSearchField />)

      fireEvent.click(document.querySelector('button'))

      const input = document.querySelector(
        '.dnb-forms-field-multi-selection__search input'
      ) as HTMLInputElement

      fireEvent.change(input, { target: { value: 'bank' } })

      await waitFor(
        () => {
          const textHighlight = document.querySelector(
            '.dnb-forms-field-multi-selection__item-text .dnb-forms-field-multi-selection__highlighting'
          )

          expect(textHighlight).toBeInTheDocument()
          expect(textHighlight).toHaveTextContent('bank')
        },
        { timeout: 3000 }
      )

      fireEvent.change(input, { target: { value: 'customer' } })

      await waitFor(
        () => {
          const descriptionHighlight = document.querySelector(
            '.dnb-forms-field-multi-selection__item-description .dnb-forms-field-multi-selection__highlighting'
          )

          expect(descriptionHighlight).toBeInTheDocument()
          expect(descriptionHighlight).toHaveTextContent('customer')
        },
        { timeout: 3000 }
      )
    })

    it('highlights multiple search words in item titles', async () => {
      const data = [
        { value: 'option1', title: 'Daily card account' },
        { value: 'option2', title: 'Savings' },
      ]

      render(<Field.MultiSelection data={data} showSearchField />)

      fireEvent.click(document.querySelector('button'))

      const input = document.querySelector(
        '.dnb-forms-field-multi-selection__search input'
      ) as HTMLInputElement
      fireEvent.change(input, { target: { value: 'daily card' } })

      await waitFor(
        () => {
          const highlights = document.querySelectorAll(
            '.dnb-forms-field-multi-selection__highlighting'
          )

          expect(highlights).toHaveLength(2)
          expect(highlights[0]).toHaveTextContent('Daily')
          expect(highlights[0].tagName).toBe('MARK')
          expect(highlights[1]).toHaveTextContent('card')
        },
        { timeout: 3000 }
      )
    })

    it('focuses the search input when pressing ArrowDown on the trigger with showSearchField', async () => {
      const data = [
        { value: 'option1', title: 'Option 1' },
        { value: 'option2', title: 'Option 2' },
      ]

      render(<Field.MultiSelection data={data} showSearchField />)

      const triggerButton = document.querySelector('button')
      triggerButton.focus()

      fireEvent.keyDown(triggerButton, { key: 'ArrowDown' })

      await waitFor(
        () => {
          const searchInput = document.querySelector(
            '.dnb-forms-field-multi-selection__search input'
          ) as HTMLInputElement

          expect(screen.getByText('Option 1')).toBeInTheDocument()
          expect(document.activeElement).toBe(searchInput)
        },
        { timeout: 3000 }
      )
    })

    it('moves focus from the search input to the first checkbox on ArrowDown', async () => {
      const data = [
        { value: 'option1', title: 'Option 1' },
        { value: 'option2', title: 'Option 2' },
      ]

      render(<Field.MultiSelection data={data} showSearchField />)

      fireEvent.click(document.querySelector('button'))

      await waitFor(
        () => {
          expect(screen.getByText('Option 1')).toBeInTheDocument()
        },
        { timeout: 3000 }
      )

      const searchInput = document.querySelector(
        '.dnb-forms-field-multi-selection__search input'
      ) as HTMLInputElement
      const firstCheckbox = document.querySelector(
        '.dnb-forms-field-multi-selection__items .dnb-checkbox__input'
      ) as HTMLInputElement

      act(() => {
        searchInput.focus()
      })
      fireEvent.keyDown(searchInput, { key: 'ArrowDown' })

      expect(document.activeElement).toBe(firstCheckbox)
    })

    it('moves focus from the first checkbox back to the search input on ArrowUp', async () => {
      const data = [
        { value: 'option1', title: 'Option 1' },
        { value: 'option2', title: 'Option 2' },
      ]

      render(<Field.MultiSelection data={data} showSearchField />)

      fireEvent.click(document.querySelector('button'))

      await waitFor(
        () => {
          expect(screen.getByText('Option 1')).toBeInTheDocument()
        },
        { timeout: 3000 }
      )

      const searchInput = document.querySelector(
        '.dnb-forms-field-multi-selection__search input'
      ) as HTMLInputElement
      const firstCheckbox = document.querySelector(
        '.dnb-forms-field-multi-selection__items .dnb-checkbox__input'
      ) as HTMLInputElement

      firstCheckbox.focus()
      fireEvent.keyDown(firstCheckbox, { key: 'ArrowUp' })

      expect(document.activeElement).toBe(searchInput)
    })

    it('does not call scrollIntoView when navigating to the search input', async () => {
      const data = [
        { value: 'option1', title: 'Option 1' },
        { value: 'option2', title: 'Option 2' },
      ]

      render(<Field.MultiSelection data={data} showSearchField />)

      fireEvent.click(document.querySelector('button'))

      await waitFor(
        () => {
          expect(screen.getByText('Option 1')).toBeInTheDocument()
        },
        { timeout: 3000 }
      )

      const firstCheckbox = document.querySelector(
        '.dnb-forms-field-multi-selection__items .dnb-checkbox__input'
      ) as HTMLInputElement

      firstCheckbox.focus()
      scrollIntoViewMock.mockClear()
      fireEvent.keyDown(firstCheckbox, { key: 'ArrowUp' })

      expect(scrollIntoViewMock).not.toHaveBeenCalled()
    })

    it('registers ArrowDown navigation as keyboard input after mouse-open', async () => {
      const data = [
        { value: 'option1', title: 'Option 1' },
        { value: 'option2', title: 'Option 2' },
      ]

      render(<Field.MultiSelection data={data} showSearchField />)

      fireEvent.click(document.querySelector('button'))

      await waitFor(
        () => {
          expect(screen.getByText('Option 1')).toBeInTheDocument()
        },
        { timeout: 3000 }
      )

      const searchInput = document.querySelector(
        '.dnb-forms-field-multi-selection__search input'
      ) as HTMLInputElement

      window.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }))
      expect(document.documentElement.getAttribute('data-whatinput')).toBe(
        'mouse'
      )

      act(() => {
        searchInput.focus()
      })
      window.dispatchEvent(
        new KeyboardEvent('keydown', {
          key: 'ArrowDown',
          bubbles: true,
        })
      )

      expect(document.documentElement.getAttribute('data-whatinput')).toBe(
        'keyboard'
      )
    })

    it('switches back to mouse input after mouse interaction', async () => {
      const data = [
        { value: 'option1', title: 'Option 1' },
        { value: 'option2', title: 'Option 2' },
      ]

      render(<Field.MultiSelection data={data} showSearchField />)

      fireEvent.click(document.querySelector('button'))

      await waitFor(
        () => {
          expect(screen.getByText('Option 1')).toBeInTheDocument()
        },
        { timeout: 3000 }
      )

      const searchInput = document.querySelector(
        '.dnb-forms-field-multi-selection__search input'
      ) as HTMLInputElement
      const popoverContent = document.querySelector(
        '.dnb-forms-field-multi-selection__popover-content'
      ) as HTMLElement

      act(() => {
        searchInput.focus()
      })
      window.dispatchEvent(
        new KeyboardEvent('keydown', {
          key: 'ArrowDown',
          bubbles: true,
        })
      )
      expect(document.documentElement.getAttribute('data-whatinput')).toBe(
        'keyboard'
      )

      popoverContent.dispatchEvent(
        new MouseEvent('mousedown', {
          bubbles: true,
        })
      )

      expect(document.documentElement.getAttribute('data-whatinput')).toBe(
        'mouse'
      )
    })

    it('filters on JSX elements in title, text, and description', async () => {
      const data = [
        {
          value: 'option1',
          title: <strong>Bold Title</strong>,
          text: <em>Italic text</em>,
          description: <span>Span description</span>,
        },
        {
          value: 'option2',
          title: 'Option 2',
        },
      ]

      render(<Field.MultiSelection data={data} showSearchField />)

      fireEvent.click(document.querySelector('button'))

      await waitFor(
        () => {
          expect(
            document.querySelector('.dnb-form-label strong')
          ).toHaveTextContent('Bold Title')
        },
        { timeout: 3000 }
      )

      const input = document.querySelector(
        '.dnb-forms-field-multi-selection__search input'
      ) as HTMLInputElement

      // Search for text within JSX title
      fireEvent.change(input, { target: { value: 'bold' } })

      await waitFor(
        () => {
          const title = document.querySelector('.dnb-form-label strong')

          expect(title).toHaveTextContent('Bold Title')
          expect(
            title?.querySelector(
              '.dnb-forms-field-multi-selection__highlighting'
            )
          ).toHaveTextContent('Bold')
        },
        { timeout: 3000 }
      )

      expect(screen.queryByText('Option 2')).not.toBeInTheDocument()

      // Search for text in description
      fireEvent.change(input, { target: { value: 'span' } })

      await waitFor(
        () => {
          const description = document.querySelector(
            '.dnb-forms-field-multi-selection__item-description'
          )

          expect(description).toHaveTextContent('Span description')
          expect(
            description?.querySelector(
              '.dnb-forms-field-multi-selection__highlighting'
            )
          ).toHaveTextContent('Span')
        },
        { timeout: 3000 }
      )

      expect(screen.queryByText('Option 2')).not.toBeInTheDocument()
    })

    describe('search config', () => {
      it('supports numbers to match numeric content', async () => {
        const data = [
          { value: 'a', title: 'Account 123-456' },
          { value: 'b', title: 'Account 789-012' },
          { value: 'c', title: 'Savings' },
        ]

        render(
          <Field.MultiSelection
            data={data}
            showSearchField
            search={{ numbers: true }}
          />
        )

        fireEvent.click(screen.getByRole('button'))

        const input = document.querySelector('input') as HTMLInputElement
        fireEvent.change(input, { target: { value: '123456' } })

        await waitFor(
          () => {
            expect(screen.getByText('Account 123-456')).toBeInTheDocument()
          },
          { timeout: 3000 }
        )

        expect(
          screen.queryByText('Account 789-012')
        ).not.toBeInTheDocument()
        expect(screen.queryByText('Savings')).not.toBeInTheDocument()
      })

      it('supports search={{ filter: false }} to disable filtering', async () => {
        const data = [
          { value: 'a', title: 'Apple' },
          { value: 'b', title: 'Banana' },
          { value: 'c', title: 'Cherry' },
        ]

        render(
          <Field.MultiSelection
            data={data}
            showSearchField
            search={{ filter: false }}
          />
        )

        fireEvent.click(screen.getByRole('button'))

        const input = document.querySelector('input') as HTMLInputElement
        fireEvent.change(input, { target: { value: 'apple' } })

        await waitFor(
          () => {
            expect(screen.getByText('Apple')).toBeInTheDocument()
          },
          { timeout: 3000 }
        )

        expect(screen.getByText('Banana')).toBeInTheDocument()
        expect(screen.getByText('Cherry')).toBeInTheDocument()
      })

      it('still reorders by relevance when filter is false', async () => {
        const data = [
          { value: 'a', title: 'Something banana' },
          { value: 'b', title: 'Banana cake' },
          { value: 'c', title: 'Cherry' },
        ]

        render(
          <Field.MultiSelection
            data={data}
            showSearchField
            search={{ filter: false }}
          />
        )

        fireEvent.click(screen.getByRole('button'))

        const input = document.querySelector('input') as HTMLInputElement
        fireEvent.change(input, { target: { value: 'banana' } })

        await waitFor(
          () => {
            const items = document.querySelectorAll(
              '.dnb-forms-field-multi-selection__item'
            )
            // All items shown (no filtering)
            expect(items).toHaveLength(3)
            // Reordered: 'Banana cake' first (higher relevance)
            expect(items[0]).toHaveTextContent('Banana cake')
            expect(items[1]).toHaveTextContent('Something banana')
            expect(items[2]).toHaveTextContent('Cherry')
          },
          { timeout: 3000 }
        )
      })

      it('supports search={{ reorder: false }} to keep original order', async () => {
        const data = [
          { value: 'a', title: 'Banana split' },
          { value: 'b', title: 'Apple banana' },
          { value: 'c', title: 'Cherry' },
        ]

        render(
          <Field.MultiSelection
            data={data}
            showSearchField
            search={{ reorder: false }}
          />
        )

        fireEvent.click(screen.getByRole('button'))

        const input = document.querySelector('input') as HTMLInputElement
        fireEvent.change(input, { target: { value: 'banana' } })

        await waitFor(
          () => {
            const items = document.querySelectorAll(
              '.dnb-forms-field-multi-selection__item'
            )
            expect(items).toHaveLength(2)
            expect(items[0]).toHaveTextContent('Banana split')
            expect(items[1]).toHaveTextContent('Apple banana')
          },
          { timeout: 3000 }
        )
      })

      it('supports search={{ match: "starts-with" }}', async () => {
        const data = [
          { value: 'a', title: 'Apple' },
          { value: 'b', title: 'Pineapple' },
        ]

        render(
          <Field.MultiSelection
            data={data}
            showSearchField
            search={{ match: 'starts-with' }}
          />
        )

        fireEvent.click(screen.getByRole('button'))

        const input = document.querySelector('input') as HTMLInputElement
        fireEvent.change(input, { target: { value: 'apple' } })

        await waitFor(
          () => {
            expect(screen.getByText('Apple')).toBeInTheDocument()
          },
          { timeout: 3000 }
        )

        expect(screen.queryByText('Pineapple')).not.toBeInTheDocument()
      })

      it('reorders results by relevance by default', async () => {
        const data = [
          { value: 'a', title: 'Something banana' },
          { value: 'b', title: 'Banana cake' },
        ]

        render(<Field.MultiSelection data={data} showSearchField />)

        fireEvent.click(screen.getByRole('button'))

        const input = document.querySelector('input') as HTMLInputElement
        fireEvent.change(input, { target: { value: 'banana' } })

        await waitFor(
          () => {
            const items = document.querySelectorAll(
              '.dnb-forms-field-multi-selection__item'
            )
            expect(items).toHaveLength(2)
            // "Banana cake" starts with the search term so it should score higher
            expect(items[0]).toHaveTextContent('Banana cake')
            expect(items[1]).toHaveTextContent('Something banana')
          },
          { timeout: 3000 }
        )
      })

      it('keeps items matching any search word (OR), like Autocomplete', async () => {
        const data = [
          { value: 'a', title: 'alpha delta' }, // matches only "alpha"
          { value: 'b', title: 'beta gamma' }, // matches only "beta"
          { value: 'c', title: 'alpha beta' }, // matches both
        ]

        render(<Field.MultiSelection data={data} showSearchField />)

        fireEvent.click(screen.getByRole('button'))

        const input = document.querySelector('input') as HTMLInputElement
        fireEvent.change(input, { target: { value: 'alpha beta' } })

        await waitFor(
          () => {
            const items = document.querySelectorAll(
              '.dnb-forms-field-multi-selection__item'
            )
            // All three are kept because each matches at least one word.
            expect(items).toHaveLength(3)
            // The item matching both words scores highest and is reordered first.
            expect(items[0]).toHaveTextContent('alpha beta')
          },
          { timeout: 3000 }
        )
      })
    })
  })

  describe('placeholder', () => {
    const data = [
      { value: 'option1', title: 'Option 1' },
      { value: 'option2', title: 'Option 2' },
    ]

    it('shows the placeholder instead of the selection count until an item is selected', async () => {
      render(
        <Provider locale="en-GB">
          <Field.MultiSelection
            label="Accounts"
            placeholder="All accounts"
            data={data}
          />
        </Provider>
      )

      const trigger = document.querySelector('.dnb-dropdown__trigger')
      const visibleText = () =>
        document.querySelector('.dnb-dropdown__text__inner')

      expect(visibleText()).toHaveTextContent('All accounts')
      expect(trigger).toHaveAccessibleDescription(
        expect.stringContaining('All accounts')
      )
      expect(trigger).not.toHaveAccessibleDescription(
        expect.stringContaining('0 of 2 selected')
      )

      fireEvent.click(trigger)
      fireEvent.click(
        await screen.findByRole('checkbox', { name: 'Option 1' })
      )

      await waitFor(() => {
        expect(visibleText()).toHaveTextContent('1 of 2 selected')
      })
      expect(trigger).toHaveAccessibleDescription(
        expect.stringContaining('1 of 2 selected')
      )

      fireEvent.click(screen.getByRole('checkbox', { name: 'Option 1' }))

      await waitFor(() => {
        expect(visibleText()).toHaveTextContent('All accounts')
      })
    })

    it('shows the placeholder when the list is empty', () => {
      render(
        <Provider locale="nb-NO">
          <Field.MultiSelection
            label="Kontoer"
            placeholder="Alle kontoer"
            data={[]}
          />
        </Provider>
      )

      expect(
        document.querySelector('.dnb-dropdown__text__inner')
      ).toHaveTextContent('Alle kontoer')
    })

    it('keeps the placeholder until the selection is confirmed', async () => {
      render(
        <Provider locale="en-GB">
          <Field.MultiSelection
            label="Accounts"
            placeholder="All accounts"
            data={data}
            showConfirmButton
          />
        </Provider>
      )

      const visibleText = () =>
        document.querySelector('.dnb-dropdown__text__inner')

      fireEvent.click(document.querySelector('.dnb-dropdown__trigger'))
      fireEvent.click(
        await screen.findByRole('checkbox', { name: 'Option 1' })
      )
      expect(visibleText()).toHaveTextContent('All accounts')

      fireEvent.click(
        screen.getByRole('button', { name: 'Confirm (1 selected)' })
      )

      await waitFor(() => {
        expect(visibleText()).toHaveTextContent('1 of 2 selected')
      })
    })

    it('shows the selection count when a selected value is missing from the list', () => {
      render(
        <Provider locale="nb-NO">
          <Form.Handler defaultData={{ accounts: ['missing'] }}>
            <Field.MultiSelection
              path="/accounts"
              label="Kontoer"
              placeholder="Alle kontoer"
              data={data}
            />
          </Form.Handler>
        </Provider>
      )

      expect(
        document.querySelector('.dnb-dropdown__text__inner')
      ).toHaveTextContent('0 av 2 valgt')
    })

    it('shows the selection count when a confirmed value is missing from the list', () => {
      render(
        <Provider locale="nb-NO">
          <Form.Handler defaultData={{ accounts: ['missing'] }}>
            <Field.MultiSelection
              path="/accounts"
              label="Kontoer"
              placeholder="Alle kontoer"
              data={data}
              showConfirmButton
            />
          </Form.Handler>
        </Provider>
      )

      expect(
        document.querySelector('.dnb-dropdown__text__inner')
      ).toHaveTextContent('0 av 2 valgt')
    })

    it('uses the default text in place of the selected tags when a selected value is missing from the list', async () => {
      render(
        <Provider locale="en-GB">
          <Form.Handler defaultData={{ accounts: ['missing'] }}>
            <Field.MultiSelection
              path="/accounts"
              label="Accounts"
              placeholder="All accounts"
              data={data}
              showSelectedTags
            />
          </Form.Handler>
        </Provider>
      )

      fireEvent.click(document.querySelector('.dnb-dropdown__trigger'))

      await waitFor(() => {
        expect(
          document.querySelector(
            '.dnb-forms-field-multi-selection__placeholder'
          )
        ).toHaveTextContent('Select one or more')
      })
    })

    it('uses the default text in place of the selected tags when the placeholder is empty', async () => {
      render(
        <Provider locale="en-GB">
          <Field.MultiSelection
            label="Accounts"
            placeholder=""
            data={data}
            showSelectedTags
          />
        </Provider>
      )

      expect(
        document.querySelector('.dnb-dropdown__text__inner')
      ).toHaveTextContent('0 of 2 selected')

      fireEvent.click(document.querySelector('.dnb-dropdown__trigger'))

      await waitFor(() => {
        expect(
          document.querySelector(
            '.dnb-forms-field-multi-selection__placeholder'
          )
        ).toHaveTextContent('Select one or more')
      })
    })

    it('shows the placeholder in place of the selected tags', async () => {
      render(
        <Provider locale="en-GB">
          <Field.MultiSelection
            label="Accounts"
            placeholder="All accounts"
            data={data}
            showSelectedTags
          />
        </Provider>
      )

      fireEvent.click(document.querySelector('.dnb-dropdown__trigger'))

      await waitFor(() => {
        expect(
          document.querySelector(
            '.dnb-forms-field-multi-selection__placeholder'
          )
        ).toHaveTextContent('All accounts')
      })
    })
  })

  describe('minItems', () => {
    it('shows error when minItems is not met', async () => {
      const data = [
        { value: 'option1', title: 'Option 1' },
        { value: 'option2', title: 'Option 2' },
      ]

      render(
        <Provider locale="en-GB">
          <Field.MultiSelection
            data={data}
            minItems={2}
            validateInitially
            value={['option1']}
          />
        </Provider>
      )

      await waitFor(() => {
        expect(
          document.querySelector('.dnb-form-status')
        ).toBeInTheDocument()
        expect(
          document.querySelector('.dnb-form-status')
        ).toHaveTextContent('You must select at least 2 items.')
      })
    })

    it('shows custom error message for minItems', async () => {
      const data = [{ value: 'option1', title: 'Option 1' }]
      const customError = 'Please select at least two items'

      render(
        <Field.MultiSelection
          data={data}
          minItems={2}
          validateInitially
          value={['option1']}
          errorMessages={{ minItems: customError }}
        />
      )

      await waitFor(() => {
        expect(
          document.querySelector('.dnb-form-status')
        ).toBeInTheDocument()
        expect(
          document.querySelector('.dnb-form-status')
        ).toHaveTextContent(customError)
      })
    })
  })

  describe('maxItems', () => {
    it('shows error when maxItems is exceeded', async () => {
      const data = [
        { value: 'option1', title: 'Option 1' },
        { value: 'option2', title: 'Option 2' },
        { value: 'option3', title: 'Option 3' },
      ]

      render(
        <Provider locale="en-GB">
          <Form.Handler>
            <Field.MultiSelection
              data={data}
              maxItems={1}
              value={['option1', 'option2']}
              path="/items"
            />
          </Form.Handler>
        </Provider>
      )

      fireEvent.submit(document.querySelector('form'))

      await waitFor(() => {
        expect(
          document.querySelector('.dnb-form-status')
        ).toBeInTheDocument()
        expect(
          document.querySelector('.dnb-form-status')
        ).toHaveTextContent('You cannot select more than 1 items.')
      })
    })
  })

  describe('schema', () => {
    const itemSchema = (choices: string[]) => ({
      type: 'object',
      properties: {
        items: { type: 'array', items: { type: 'string', enum: choices } },
      },
    })

    it('shows and enforces schema errors for selected items', async () => {
      const onSubmit = vi.fn()

      render(
        <Form.Handler
          schema={itemSchema(['option1'])}
          ajvInstance={makeAjvInstance()}
          defaultData={{ items: ['option2'] }}
          onSubmit={onSubmit}
        >
          <Field.MultiSelection
            path="/items"
            minItems={1}
            data={[
              { value: 'option1', title: 'Option 1' },
              { value: 'option2', title: 'Option 2' },
            ]}
          />
        </Form.Handler>
      )

      fireEvent.submit(document.querySelector('form'))

      await waitFor(() => {
        expect(
          document.querySelector('.dnb-form-status')
        ).toHaveTextContent('must be equal to one of the allowed values')
      })
      expect(onSubmit).not.toHaveBeenCalled()
    })

    it('only removes unavailable choices on confirmation, even when search hides available choices', async () => {
      const onChange = vi.fn()
      const onSubmit = vi.fn()
      const recoveryHint =
        'Open this field and choose “Remove unavailable choices”.'
      const removeButton = () =>
        screen.getByRole('button', { name: 'Remove unavailable choices' })

      render(
        <Form.Handler
          locale="en-GB"
          schema={itemSchema(['keep', 'optional'])}
          ajvInstance={makeAjvInstance()}
          defaultData={{ items: ['optional', 'keep', 'wrong', 'removed'] }}
          onSubmit={onSubmit}
        >
          <Field.MultiSelection
            path="/items"
            onChange={onChange}
            showSearchField
            showConfirmButton
            data={[
              { value: 'keep', title: 'Keep' },
              { value: 'optional', title: 'Optional' },
              { value: 'wrong', title: 'Wrong' },
            ]}
          />
        </Form.Handler>
      )

      const form = document.querySelector('form')
      const trigger = form.querySelector('button')
      expect(screen.queryByText(recoveryHint)).not.toBeInTheDocument()
      fireEvent.submit(form)
      await waitFor(() => {
        expect(
          document.querySelector('.dnb-form-status')
        ).toHaveTextContent('must be equal to one of the allowed values')
      })
      expect(onSubmit).not.toHaveBeenCalled()
      expect(screen.getByText(recoveryHint)).toBeVisible()
      expect(trigger).toHaveAccessibleDescription(
        expect.stringContaining(recoveryHint)
      )

      fireEvent.click(trigger)
      fireEvent.click(await screen.findByText('Optional'))
      expect(screen.queryByText(recoveryHint)).not.toBeInTheDocument()
      fireEvent.change(
        document.querySelector(
          '.dnb-forms-field-multi-selection__search input'
        ),
        {
          target: { value: 'nothing' },
        }
      )
      fireEvent.click(removeButton())
      expect(
        document.querySelector(
          '.dnb-forms-field-multi-selection__confirm-button'
        )
      ).toHaveFocus()
      expect(document.activeElement).toHaveTextContent(
        'Confirm (2 selected)'
      )
      expect(onChange).not.toHaveBeenCalled()
      fireEvent.click(screen.getByText('Cancel'))
      expect(screen.getByText(recoveryHint)).toBeVisible()

      fireEvent.click(trigger)
      await screen.findByText('Confirm (4 selected)')
      fireEvent.click(removeButton())
      fireEvent.click(screen.getByText('Wrong'))
      fireEvent.click(screen.getByText('Confirm (2 selected)'))
      expect(onChange).toHaveBeenCalledWith(
        ['optional', 'keep'],
        expect.anything()
      )

      fireEvent.submit(form)
      await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1))
      expect(screen.queryByText(recoveryHint)).not.toBeInTheDocument()
    })

    it.each([false, true])(
      'respects read-only state (%s) for removal from a loaded empty inline list',
      async (readOnly) => {
        const onChange = vi.fn()

        render(
          <Form.Handler
            locale="en-GB"
            schema={itemSchema(['valid'])}
            ajvInstance={makeAjvInstance()}
            defaultData={{ items: ['removed'] }}
          >
            <Field.MultiSelection
              path="/items"
              variant="inline"
              readOnly={readOnly}
              showConfirmButton
              data={[]}
              emptyValue={[]}
              onChange={onChange}
            />
          </Form.Handler>
        )

        expect(
          screen.queryByRole('button', {
            name: 'Remove unavailable choices',
          })
        ).toBeNull()

        await act(async () => {
          fireEvent.submit(document.querySelector('form'))
        })
        if (readOnly) {
          expect(
            screen.queryByRole('button', {
              name: 'Remove unavailable choices',
            })
          ).toBeNull()
          return
        }

        const removeButton = await screen.findByRole('button', {
          name: 'Remove unavailable choices',
        })
        fireEvent.click(removeButton)
        expect(onChange).toHaveBeenLastCalledWith([], expect.anything())
        expect(removeButton).not.toBeInTheDocument()
        expect(
          document.querySelector('.dnb-forms-field-multi-selection')
        ).toHaveFocus()
      }
    )
  })

  it('renders items using semantic ul and li elements', async () => {
    const data = [
      { value: 'option1', title: 'Option 1' },
      { value: 'option2', title: 'Option 2' },
    ]

    render(<Field.MultiSelection label="Select items" data={data} />)

    fireEvent.click(document.querySelector('button'))

    await waitFor(
      () => {
        const list = document.querySelector(
          '.dnb-forms-field-multi-selection__list'
        )
        expect(list).toBeInTheDocument()
        expect(list?.tagName).toBe('UL')
      },
      { timeout: 3000 }
    )

    const items = document.querySelectorAll(
      '.dnb-forms-field-multi-selection__list > li'
    )
    expect(items.length).toBeGreaterThan(0)
    items.forEach((item) => {
      expect(item.tagName).toBe('LI')
    })
  })

  it('passes axe validation', async () => {
    const data = [{ value: 'option1', title: 'Option 1' }]

    const { container } = render(
      <Field.MultiSelection label="Select items" data={data} />
    )

    expect(await axeComponent(container)).toHaveNoViolations()
  })

  it('passes axe validation with nested items', async () => {
    const data = [
      {
        value: 'group1',
        title: 'Group 1',
        children: [
          { value: 'child1', title: 'Child 1' },
          { value: 'child2', title: 'Child 2' },
        ],
      },
      { value: 'option2', title: 'Option 2' },
    ]

    const { container } = render(
      <Field.MultiSelection label="Select items" data={data} />
    )

    expect(await axeComponent(container)).toHaveNoViolations()
  })

  it('shows "no options" message when search has no results', async () => {
    const data = [
      { value: 'option1', title: 'Option 1' },
      { value: 'option2', title: 'Option 2' },
    ]

    render(
      <Field.MultiSelection
        label="Select items"
        data={data}
        showSearchField
      />
    )

    fireEvent.click(document.querySelector('button'))

    await waitFor(
      () => {
        expect(screen.getByText('Option 1')).toBeInTheDocument()
      },
      { timeout: 3000 }
    )

    const input = document.querySelector('input') as HTMLInputElement
    fireEvent.change(input, { target: { value: 'nonexistent' } })

    await waitFor(
      () => {
        expect(screen.getByText('Ingen alternativer')).toBeInTheDocument()
      },
      { timeout: 3000 }
    )

    expect(screen.queryByText('Option 1')).not.toBeInTheDocument()
  })

  describe('resolveCustomItem', () => {
    it('only offers valid, unique values when no options match', async () => {
      const resolveCustomItem = vi.fn((query: string) => {
        return /^\d{3}$/.test(query)
          ? { value: query, title: query, description: 'Custom option' }
          : undefined
      })
      render(
        <Field.MultiSelection
          variant="inline"
          showSearchField
          showSelectAll
          resolveCustomItem={resolveCustomItem}
          data={[
            {
              value: 'parent',
              title: 'Group',
              children: [
                { value: '123', title: 'Existing', disabled: true },
              ],
            },
            { value: '456', title: '456' },
          ]}
        />
      )

      const input = document.querySelector('input[type="search"]')
      expect(resolveCustomItem).not.toHaveBeenCalled()
      fireEvent.change(input, { target: { value: '456' } })
      expect(resolveCustomItem).not.toHaveBeenCalled()
      expect(
        document.querySelector('input[type="checkbox"]')
      ).toBeInTheDocument()

      fireEvent.change(input, { target: { value: '78' } })
      const list = document.querySelector(
        '.dnb-forms-field-multi-selection__list'
      )
      expect(list).toHaveTextContent('Fortsett å skrive')
      expect(
        list.querySelector('input[type="checkbox"]')
      ).not.toBeInTheDocument()
      await waitFor(() => {
        expect(
          document.querySelector('[aria-live="polite"]')
        ).toHaveTextContent('Fortsett å skrive')
      })

      fireEvent.change(input, { target: { value: '123' } })
      expect(list).toHaveTextContent('Ingen alternativer')

      fireEvent.change(input, { target: { value: ' 789 ' } })
      expect(resolveCustomItem).toHaveBeenLastCalledWith('789')
      expect(list.children).toHaveLength(1)
      const addItem = within(list as HTMLElement).getByRole('checkbox', {
        name: '789',
      })
      expect(addItem).not.toBeChecked()
      expect(addItem).toHaveAccessibleDescription('Custom option')
      await waitFor(() => {
        expect(
          document.querySelector('[aria-live="polite"]')
        ).toHaveTextContent('789. Custom option')
      })
      fireEvent.click(addItem)
      await waitFor(() => expect(input).toHaveFocus())
      await waitFor(() => {
        expect(
          document.querySelector('[aria-live="assertive"]')
        ).toHaveTextContent('1 av 4 valgt')
      })

      fireEvent.change(input, { target: { value: '789' } })
      expect(list.querySelector('button')).not.toBeInTheDocument()
      expect(list.querySelector('input[type="checkbox"]')).toBeChecked()
    })

    it('shows saved custom items and preserves their stored values when submitted', async () => {
      const onSubmit = vi.fn()
      const resolveCustomItem = vi.fn((query: string) => {
        if (query === '123') {
          return { value: query, title: 'Custom account' }
        }
        return undefined
      })

      render(
        <Form.Handler
          locale="en-GB"
          defaultData={{ accounts: [123, 'current', 'unavailable'] }}
          onSubmit={onSubmit}
        >
          <Field.MultiSelection
            path="/accounts"
            data={[{ value: 'current', title: 'Current account' }]}
            resolveCustomItem={resolveCustomItem}
            showSearchField
            showSelectedTags
          />
          <Value.MultiSelection path="/accounts" />
        </Form.Handler>
      )

      const trigger = document.querySelector('.dnb-dropdown__trigger')
      const output = document.querySelector(
        '.dnb-forms-value-multi-selection'
      )
      expect(trigger).toHaveAccessibleDescription(
        expect.stringContaining('2 of 2 selected')
      )
      expect(output).toHaveTextContent('Custom account')
      expect(resolveCustomItem).not.toHaveBeenCalledWith('current')

      const form = document.querySelector('form')
      fireEvent.submit(form)
      await waitFor(() => {
        expect(onSubmit).toHaveBeenLastCalledWith(
          { accounts: [123, 'current', 'unavailable'] },
          expect.anything()
        )
      })

      fireEvent.click(trigger)
      const tags = await waitFor(() => {
        const element = document.querySelector(
          '.dnb-forms-field-multi-selection__selected-items'
        )
        expect(element).toHaveTextContent('Custom account')
        return element
      })
      const checkbox = within(
        document.querySelector('.dnb-forms-field-multi-selection__list')
      ).getByRole('checkbox', { name: 'Custom account' })
      expect(checkbox).toBeChecked()
      fireEvent.click(checkbox)
      expect(checkbox).not.toBeInTheDocument()
      expect(tags).not.toHaveTextContent('Custom account')

      fireEvent.submit(form)
      await waitFor(() => {
        expect(onSubmit).toHaveBeenLastCalledWith(
          { accounts: ['current', 'unavailable'] },
          expect.anything()
        )
      })
    })

    it.each([
      {
        variant: 'popover',
        hasOtherOption: true,
        showConfirmButton: false,
      },
      {
        variant: 'popover',
        hasOtherOption: false,
        showConfirmButton: true,
      },
      {
        variant: 'inline',
        hasOtherOption: false,
        showConfirmButton: false,
      },
    ] as const)(
      'moves focus after removing a saved custom item without search ($variant, other option: $hasOtherOption, confirm: $showConfirmButton)',
      async ({ variant, hasOtherOption, showConfirmButton }) => {
        render(
          <Form.Handler locale="en-GB" defaultData={{ accounts: ['123'] }}>
            <Field.MultiSelection
              label="Accounts"
              path="/accounts"
              variant={variant}
              showConfirmButton={showConfirmButton}
              data={
                hasOtherOption
                  ? [{ value: 'current', title: 'Current account' }]
                  : []
              }
              resolveCustomItem={(value) => ({
                value,
                title: 'Custom account',
              })}
            />
          </Form.Handler>
        )

        if (variant === 'popover') {
          fireEvent.click(document.querySelector('.dnb-dropdown__trigger'))
        }

        const content = document.querySelector<HTMLElement>(
          `.dnb-forms-field-multi-selection__${variant}-content`
        )
        if (variant === 'popover') {
          await waitFor(() => expect(content).toHaveFocus())
        }

        const field = within(content)
        const checkbox = field.getByRole('checkbox', {
          name: 'Custom account',
        })
        expect(checkbox).toBeChecked()
        await act(() => checkbox.focus())
        fireEvent.click(checkbox)
        expect(checkbox).not.toBeInTheDocument()

        const focusTarget = hasOtherOption
          ? field.getByRole('checkbox', { name: 'Current account' })
          : showConfirmButton
            ? field.getByRole('button', { name: 'Confirm (0 selected)' })
            : content
        await waitFor(() => expect(focusTarget).toHaveFocus())
      }
    )

    it('commits custom titles on confirmation and restores removed items on cancel', async () => {
      const onChange = vi.fn()
      render(
        <Form.Handler locale="en-GB">
          <Field.MultiSelection
            label="Accounts"
            path="/accounts"
            showSearchField
            showConfirmButton
            showSelectedTags
            resolveCustomItem={(query) => ({
              value: query,
              title: 'Custom account',
            })}
            onChange={onChange}
          />
          <Value.MultiSelection path="/accounts" />
        </Form.Handler>
      )

      const trigger = document.querySelector('.dnb-dropdown__trigger')
      const search = () => document.querySelector('input[type="search"]')
      const output = () =>
        document.querySelector('.dnb-forms-value-multi-selection')

      fireEvent.click(trigger)
      await waitFor(() => expect(search()).toBeInTheDocument())
      fireEvent.change(search(), { target: { value: '123' } })
      expect(fireEvent.keyDown(search(), { key: 'Enter' })).toBe(false)
      expect(search()).toHaveValue('')
      expect(trigger).toHaveAccessibleDescription(
        expect.stringContaining('0 of 0 selected')
      )
      expect(document.querySelector('.dnb-chip')).toHaveTextContent(
        'Custom account'
      )
      expect(onChange).not.toHaveBeenCalled()

      fireEvent.click(
        await screen.findByRole('button', { name: 'Cancel' })
      )
      fireEvent.click(trigger)
      await waitFor(() => expect(search()).toBeInTheDocument())
      expect(
        document.querySelector('input[type="checkbox"]')
      ).not.toBeInTheDocument()
      expect(onChange).not.toHaveBeenCalled()

      fireEvent.change(search(), { target: { value: '123' } })
      fireEvent.keyDown(search(), { key: 'Enter' })
      fireEvent.click(
        await screen.findByRole('button', { name: 'Confirm (1 selected)' })
      )
      expect(onChange).toHaveBeenCalledWith(['123'], expect.any(Object))
      expect(output()).toHaveTextContent('Custom account')
      expect(trigger).toHaveAccessibleDescription(
        expect.stringContaining('1 of 1 selected')
      )

      fireEvent.click(trigger)
      const checkbox = await screen.findByRole('checkbox', {
        name: 'Custom account',
      })
      fireEvent.click(checkbox)
      expect(
        document.querySelector('input[type="checkbox"]')
      ).not.toBeInTheDocument()
      fireEvent.click(
        await screen.findByRole('button', { name: 'Cancel' })
      )
      expect(onChange).toHaveBeenCalledTimes(1)
      expect(output()).toHaveTextContent('Custom account')

      fireEvent.click(trigger)
      expect(
        await screen.findByRole('checkbox', { name: 'Custom account' })
      ).toBeChecked()
    })
  })

  describe('validateCustomItem', () => {
    it('only offers the current suggestion after its check succeeds', async () => {
      let finishFirst: (valid: boolean) => void
      let finishSecond: (valid: boolean) => void
      const validateCustomItem = vi
        .fn<
          (
            item: MultiSelectionCustomItem,
            signal: AbortSignal
          ) => Promise<boolean>
        >()
        .mockImplementationOnce(
          () =>
            new Promise((resolve) => {
              finishFirst = resolve
            })
        )
        .mockImplementationOnce(
          () =>
            new Promise((resolve) => {
              finishSecond = resolve
            })
        )

      const renderField = () => (
        <Field.MultiSelection
          variant="inline"
          showSearchField
          resolveCustomItem={(query) => ({ value: query, title: query })}
          validateCustomItem={(item, signal) =>
            validateCustomItem(item, signal)
          }
        />
      )
      const { rerender } = render(renderField())

      const input = document.querySelector('input[type="search"]')
      const list = document.querySelector(
        '.dnb-forms-field-multi-selection__list'
      )
      fireEvent.change(input, { target: { value: '123' } })
      const [first, signal] = validateCustomItem.mock.calls[0]
      expect(first).toEqual({ value: '123', title: '123' })

      rerender(renderField())
      expect(validateCustomItem).toHaveBeenCalledTimes(1)
      expect(signal.aborted).toBe(false)
      expect(list).toHaveTextContent(/^Sjekker$/)
      await waitFor(() => {
        expect(
          document.querySelector('[aria-live="polite"]')
        ).toHaveTextContent('Sjekker')
      })
      expect(fireEvent.keyDown(input, { key: 'Enter' })).toBe(false)
      expect(input).toHaveValue('123')

      fireEvent.change(input, { target: { value: '456' } })
      expect(signal.aborted).toBe(true)
      await act(async () => {
        finishFirst(true)
      })
      expect(
        list.querySelector('input[type="checkbox"]')
      ).not.toBeInTheDocument()

      await act(async () => {
        finishSecond(true)
      })
      rerender(renderField())
      expect(validateCustomItem).toHaveBeenCalledTimes(2)
      expect(
        within(list as HTMLElement).getByRole('checkbox', { name: '456' })
      ).not.toBeChecked()
      await act(async () => {
        fireEvent.keyDown(input, { key: 'Enter' })
      })
      expect(input).toHaveValue('')
      expect(
        within(list as HTMLElement).getByRole('checkbox', { name: '456' })
      ).toBeChecked()
    })

    it('clears failed checks and aborts pending checks on close', async () => {
      const validateCustomItem = vi
        .fn<
          (
            item: MultiSelectionCustomItem,
            signal: AbortSignal
          ) => Promise<boolean>
        >()
        .mockResolvedValueOnce(false)
        .mockRejectedValueOnce(new Error('Lookup unavailable'))
        .mockImplementationOnce(() => new Promise(() => {}))

      render(
        <Field.MultiSelection
          showSearchField
          resolveCustomItem={(query) => ({ value: query, title: query })}
          validateCustomItem={validateCustomItem}
        />
      )

      fireEvent.click(document.querySelector('.dnb-dropdown__trigger'))
      const input = await waitFor(() => {
        const element = document.querySelector('input[type="search"]')
        expect(element).toBeInTheDocument()
        return element
      })
      const list = document.querySelector(
        '.dnb-forms-field-multi-selection__list'
      )

      for (const value of ['123', '456']) {
        fireEvent.change(input, { target: { value } })
        await waitFor(() =>
          expect(list).toHaveTextContent('Ingen alternativer')
        )
      }

      fireEvent.change(input, { target: { value: '789' } })
      const [, signal] = validateCustomItem.mock.calls[2]
      expect(signal.aborted).toBe(false)
      fireEvent.keyDown(input, { key: 'Escape' })
      await waitFor(() => expect(signal.aborted).toBe(true))
    })
  })

  it('displays accessible no options message with proper structure', async () => {
    const data = [
      { value: 'option1', title: 'Option 1' },
      { value: 'option2', title: 'Option 2' },
    ]

    render(
      <Field.MultiSelection
        label="Select items"
        data={data}
        showSearchField
      />
    )

    fireEvent.click(document.querySelector('button'))

    await waitFor(
      () => {
        expect(screen.getByText('Option 1')).toBeInTheDocument()
      },
      { timeout: 3000 }
    )

    const input = document.querySelector('input') as HTMLInputElement
    fireEvent.change(input, { target: { value: 'xyz' } })

    await waitFor(
      () => {
        const noOptionsItem = document.querySelector(
          '.dnb-forms-field-multi-selection__no-options'
        )
        expect(noOptionsItem).toBeInTheDocument()
        expect(noOptionsItem?.tagName).toBe('LI')

        const noOptionsText = noOptionsItem?.querySelector(
          '.dnb-forms-field-multi-selection__no-options-text'
        )
        expect(noOptionsText).toBeInTheDocument()
        expect(noOptionsText?.tagName).toBe('P')
        expect(noOptionsText).toHaveTextContent('Ingen alternativer')
      },
      { timeout: 3000 }
    )
  })

  describe('nested items with parent behavior', () => {
    it('does not include parent value when only some children are selected (indeterminate)', async () => {
      const handleChange = vi.fn()
      const data = [
        {
          value: 'scandinavia',
          title: 'Scandinavia',
          children: [
            { value: 'oslo', title: 'Oslo' },
            { value: 'stockholm', title: 'Stockholm' },
          ],
        },
      ]

      render(
        <Provider locale="en-GB">
          <Field.MultiSelection data={data} onChange={handleChange} />
        </Provider>
      )

      fireEvent.click(document.querySelector('button'))

      await waitFor(
        () => {
          expect(screen.getByText('Scandinavia')).toBeInTheDocument()
        },
        { timeout: 3000 }
      )

      // Get child items (level 1) and find Oslo
      const childItems = document.querySelectorAll(
        '.dnb-forms-field-multi-selection__item--level-1'
      ) as NodeListOf<HTMLElement>

      const osloItem = Array.from(childItems).find((item) =>
        item.textContent?.includes('Oslo')
      )

      if (osloItem) {
        fireEvent.click(osloItem)
      }

      await waitFor(
        () => {
          const calls = handleChange.mock.calls
          expect(calls.length).toBeGreaterThan(0)
          const firstCall = calls[0]
          expect(firstCall[0]).toEqual(['oslo'])
        },
        { timeout: 3000 }
      )

      // Parent should NOT be included, only the child
      expect(handleChange).not.toHaveBeenCalledWith([
        'scandinavia',
        'oslo',
      ])
    })

    it('includes parent value when all children are selected by clicking parent', async () => {
      const handleChange = vi.fn()
      const data = [
        {
          value: 'scandinavia',
          title: 'Scandinavia',
          children: [
            { value: 'oslo', title: 'Oslo' },
            { value: 'stockholm', title: 'Stockholm' },
          ],
        },
      ]

      render(
        <Provider locale="en-GB">
          <Field.MultiSelection data={data} onChange={handleChange} />
        </Provider>
      )

      fireEvent.click(document.querySelector('button'))

      await waitFor(
        () => {
          expect(screen.getByText('Scandinavia')).toBeInTheDocument()
        },
        { timeout: 3000 }
      )

      // Get parent items (no level class) and find Scandinavia
      const allItems = document.querySelectorAll(
        '.dnb-forms-field-multi-selection__item'
      ) as NodeListOf<HTMLElement>

      const parentItem = Array.from(allItems).find((item) => {
        // Parent items don't have level classes
        const hasLevel =
          item.classList.contains(
            'dnb-forms-field-multi-selection__item--level-1'
          ) ||
          item.classList.contains(
            'dnb-forms-field-multi-selection__item--level-2'
          )
        return !hasLevel && item.textContent?.includes('Scandinavia')
      })

      if (parentItem) {
        fireEvent.click(parentItem)
      }

      await waitFor(
        () => {
          // Verify handleChange was called with all three values
          const calls = handleChange.mock.calls
          expect(calls.length).toBeGreaterThan(0)
          const lastCall = calls[calls.length - 1]
          const callValue = lastCall[0]

          expect(callValue).toContain('scandinavia')
          expect(callValue).toContain('oslo')
          expect(callValue).toContain('stockholm')
        },
        { timeout: 3000 }
      )
    })

    it('sets the selected class on a parent item while the list is open', async () => {
      const data = [
        {
          value: 'scandinavia',
          title: 'Scandinavia',
          children: [
            { value: 'oslo', title: 'Oslo' },
            { value: 'stockholm', title: 'Stockholm' },
          ],
        },
      ]

      render(<Field.MultiSelection data={data} />)

      fireEvent.click(document.querySelector('button'))

      const getParentItem = () =>
        document.querySelector(
          '.dnb-forms-field-multi-selection__item--parent'
        )

      await waitFor(() => {
        expect(getParentItem()).toBeInTheDocument()
      })
      expect(getParentItem()).not.toHaveClass(
        'dnb-forms-field-multi-selection__item--selected'
      )

      fireEvent.click(getParentItem())

      expect(getParentItem()).toHaveClass(
        'dnb-forms-field-multi-selection__item--selected'
      )
    })

    it('removes the selected class from a parent item when a child is unchecked', async () => {
      const data = [
        {
          value: 'scandinavia',
          title: 'Scandinavia',
          children: [
            { value: 'oslo', title: 'Oslo' },
            { value: 'stockholm', title: 'Stockholm' },
          ],
        },
      ]

      render(
        <Field.MultiSelection
          data={data}
          value={['scandinavia', 'oslo', 'stockholm']}
        />
      )

      fireEvent.click(document.querySelector('button'))

      const getParentItem = () =>
        document.querySelector(
          '.dnb-forms-field-multi-selection__item--parent'
        )

      await waitFor(() => {
        expect(getParentItem()).toBeInTheDocument()
      })
      expect(getParentItem()).toHaveClass(
        'dnb-forms-field-multi-selection__item--selected'
      )

      fireEvent.click(
        document.querySelector(
          '.dnb-forms-field-multi-selection__item--level-1'
        )
      )

      expect(getParentItem()).not.toHaveClass(
        'dnb-forms-field-multi-selection__item--selected'
      )
    })
  })

  describe('selectedItemsCollapsibleThreshold', () => {
    it('shows toggle button and clear all when total items exceed threshold', async () => {
      const data = Array.from({ length: 25 }, (_, i) => ({
        value: `option${i + 1}`,
        title: `Option ${i + 1}`,
      }))

      render(
        <Provider locale="en-GB">
          <Field.MultiSelection
            data={data}
            showSelectedTags
            value={data.slice(0, 22).map((item) => item.value)}
          />
        </Provider>
      )

      fireEvent.click(document.querySelector('button'))

      await waitFor(
        () => {
          expect(
            document.querySelector(
              '.dnb-forms-field-multi-selection__selected-items-header'
            )
          ).toBeInTheDocument()
          expect(
            document.querySelector(
              '.dnb-forms-field-multi-selection__selected-items-header button:last-child'
            )
          ).toBeInTheDocument()
        },
        { timeout: 3000 }
      )
    })

    it('uses the CSS gap layout engine for the selected items header', async () => {
      const data = Array.from({ length: 25 }, (_, i) => ({
        value: `option${i + 1}`,
        title: `Option ${i + 1}`,
      }))

      render(
        <Provider locale="en-GB">
          <Field.MultiSelection
            data={data}
            showSelectedTags
            value={data.slice(0, 22).map((item) => item.value)}
          />
        </Provider>
      )

      fireEvent.click(document.querySelector('button'))

      await waitFor(() => {
        expect(
          document.querySelector(
            '.dnb-forms-field-multi-selection__selected-items-header'
          )
        ).toHaveClass('dnb-flex-container--css-gap')
      })
    })

    it('shows tags by default when total items exceed threshold', async () => {
      const data = Array.from({ length: 25 }, (_, i) => ({
        value: `option${i + 1}`,
        title: `Option ${i + 1}`,
      }))

      render(
        <Provider locale="en-GB">
          <Field.MultiSelection
            data={data}
            showSelectedTags
            value={data.slice(0, 22).map((item) => item.value)}
          />
        </Provider>
      )

      fireEvent.click(document.querySelector('button'))

      await waitFor(
        () => {
          expect(
            document.querySelector(
              '.dnb-forms-field-multi-selection__selected-items-header'
            )
          ).toBeInTheDocument()
        },
        { timeout: 3000 }
      )
    })

    it('hides tags when toggle button is clicked', async () => {
      const data = Array.from({ length: 25 }, (_, i) => ({
        value: `option${i + 1}`,
        title: `Option ${i + 1}`,
      }))

      render(
        <Provider locale="en-GB">
          <Field.MultiSelection
            data={data}
            showSelectedTags
            value={data.slice(0, 22).map((item) => item.value)}
          />
        </Provider>
      )

      fireEvent.click(document.querySelector('button'))

      await waitFor(
        () => {
          expect(
            document.querySelector(
              '.dnb-forms-field-multi-selection__selected-items-header'
            )
          ).toBeInTheDocument()
        },
        { timeout: 3000 }
      )

      const toggleButton = document.querySelector(
        '.dnb-forms-field-multi-selection__selected-items-header button:first-child'
      ) as HTMLElement

      // Initially collapsed
      expect(toggleButton).toHaveAttribute('aria-expanded', 'false')

      fireEvent.click(toggleButton)

      await waitFor(
        () => {
          expect(toggleButton).toHaveAttribute('aria-expanded', 'true')
        },
        { timeout: 3000 }
      )
    })

    it('opens collapsed selected tags when matching content is found', async () => {
      const data = Array.from({ length: 25 }, (_, i) => ({
        value: 'option' + (i + 1),
        title: 'Option ' + (i + 1),
      }))

      render(
        <Provider locale="en-GB">
          <Field.MultiSelection
            data={data}
            showSelectedTags
            openOnFind
            value={data.slice(0, 22).map((item) => item.value)}
          />
        </Provider>
      )

      fireEvent.click(document.querySelector('button'))

      await waitFor(() => {
        expect(
          document.querySelector(
            '.dnb-forms-field-multi-selection__selected-items-header'
          )
        ).toBeInTheDocument()
      })

      const toggleButton = document.querySelector(
        '.dnb-forms-field-multi-selection__selected-items-header button:first-child'
      )
      const animation = document.querySelector(
        '.dnb-forms-field-multi-selection__selected-items .dnb-height-animation'
      )

      expect(toggleButton).toHaveAttribute('aria-expanded', 'false')
      expect(animation).toHaveAttribute('hidden', 'until-found')

      act(() => {
        animation.dispatchEvent(new Event('beforematch'))
      })

      expect(toggleButton).toHaveAttribute('aria-expanded', 'true')
    })

    it('clears all selected tags when clear all is clicked', async () => {
      const data = Array.from({ length: 25 }, (_, i) => ({
        value: `option${i + 1}`,
        title: `Option ${i + 1}`,
      }))

      render(
        <Provider locale="en-GB">
          <Form.Handler>
            <Field.MultiSelection
              data={data}
              showSelectedTags
              path="/items"
              value={data.slice(0, 22).map((item) => item.value)}
            />
          </Form.Handler>
        </Provider>
      )

      fireEvent.click(document.querySelector('button'))

      await waitFor(
        () => {
          expect(
            document.querySelector(
              '.dnb-forms-field-multi-selection__selected-items-header'
            )
          ).toBeInTheDocument()
        },
        { timeout: 3000 }
      )

      const clearAllButton = document.querySelector(
        '.dnb-forms-field-multi-selection__selected-items-header > .dnb-button'
      ) as HTMLElement
      fireEvent.click(clearAllButton)

      await waitFor(
        () => {
          expect(
            document.querySelector('.dnb-dropdown__text__inner')
          ).toHaveTextContent('0 of 25 selected')
        },
        { timeout: 3000 }
      )
    })

    it('hides header when no items selected', async () => {
      const data = Array.from({ length: 25 }, (_, i) => ({
        value: `option${i + 1}`,
        title: `Option ${i + 1}`,
      }))

      render(
        <Provider locale="en-GB">
          <Field.MultiSelection
            data={data}
            showSelectedTags
            value={data.slice(0, 22).map((item) => item.value)}
          />
        </Provider>
      )

      fireEvent.click(document.querySelector('button'))

      await waitFor(
        () => {
          expect(
            document.querySelector(
              '.dnb-forms-field-multi-selection__selected-items-header'
            )
          ).toBeInTheDocument()
        },
        { timeout: 3000 }
      )

      const clearAllButton = document.querySelector(
        '.dnb-forms-field-multi-selection__selected-items-header > .dnb-button'
      ) as HTMLElement
      fireEvent.click(clearAllButton)

      await waitFor(
        () => {
          expect(clearAllButton).not.toBeInTheDocument()
        },
        { timeout: 3000 }
      )
    })

    it('respects custom threshold value', async () => {
      const data = Array.from({ length: 15 }, (_, i) => ({
        value: `option${i + 1}`,
        title: `Option ${i + 1}`,
      }))

      render(
        <Provider locale="en-GB">
          <Field.MultiSelection
            data={data}
            showSelectedTags
            selectedItemsCollapsibleThreshold={10}
            value={data.slice(0, 12).map((item) => item.value)}
          />
        </Provider>
      )

      fireEvent.click(document.querySelector('button'))

      await waitFor(
        () => {
          // Should show header because 15 total items > 10 threshold
          expect(
            document.querySelector(
              '.dnb-forms-field-multi-selection__selected-items-header'
            )
          ).toBeInTheDocument()
          expect(
            document.querySelector(
              '.dnb-forms-field-multi-selection__selected-items-header button:last-child'
            )
          ).toBeInTheDocument()
        },
        { timeout: 3000 }
      )
    })

    it('does not show toggle when total items do not exceed threshold', async () => {
      const data = Array.from({ length: 15 }, (_, i) => ({
        value: `option${i + 1}`,
        title: `Option ${i + 1}`,
      }))

      render(
        <Provider locale="en-GB">
          <Field.MultiSelection
            data={data}
            showSelectedTags
            selectedItemsCollapsibleThreshold={20}
            value={data.slice(0, 12).map((item) => item.value)}
          />
        </Provider>
      )

      fireEvent.click(document.querySelector('button'))

      await waitFor(
        () => {
          // Find any option to verify popover opened
          const anyOption = Array.from(
            document.querySelectorAll(
              '.dnb-forms-field-multi-selection__item'
            )
          )[0]
          expect(anyOption).toBeInTheDocument()
        },
        { timeout: 3000 }
      )

      // Should not have the header when total items are under threshold
      expect(
        document.querySelector(
          '.dnb-forms-field-multi-selection__selected-items-header'
        )
      ).not.toBeInTheDocument()
    })

    it('shows all tags when selected items do not exceed threshold', async () => {
      const data = Array.from({ length: 15 }, (_, i) => ({
        value: `option${i + 1}`,
        title: `Option ${i + 1}`,
      }))

      render(
        <Provider locale="en-GB">
          <Field.MultiSelection
            data={data}
            showSelectedTags
            selectedItemsCollapsibleThreshold={20}
            value={data.slice(0, 10).map((item) => item.value)}
          />
        </Provider>
      )

      fireEvent.click(document.querySelector('button'))

      await waitFor(
        () => {
          const tags = document.querySelectorAll(
            '.dnb-forms-field-multi-selection__selected-items .dnb-chip__button'
          )
          expect(tags.length).toBe(10)
        },
        { timeout: 3000 }
      )
    })

    it('toggle button has aria-expanded and aria-controls linked to selected items container', async () => {
      const data = Array.from({ length: 25 }, (_, i) => ({
        value: `option${i + 1}`,
        title: `Option ${i + 1}`,
      }))

      render(
        <Provider locale="en-GB">
          <Field.MultiSelection
            data={data}
            showSelectedTags
            value={data.slice(0, 22).map((item) => item.value)}
          />
        </Provider>
      )

      fireEvent.click(document.querySelector('button'))

      await waitFor(
        () => {
          expect(
            document.querySelector('.dnb-accordion__tertiary-button')
          ).toBeInTheDocument()
        },
        { timeout: 3000 }
      )

      const toggleButton = document.querySelector(
        '.dnb-accordion__tertiary-button'
      ) as HTMLElement

      // Collapsed by default
      expect(toggleButton).toHaveAttribute('aria-expanded', 'false')

      const controlledId = toggleButton.getAttribute('aria-controls')
      expect(controlledId).toBeTruthy()

      const controlledElement = document.querySelector(
        `[id="${controlledId}"]`
      )
      expect(controlledElement).toBeInTheDocument()
      expect(controlledElement).toHaveClass(
        'dnb-forms-field-multi-selection__selected-items'
      )

      // Expand
      fireEvent.click(toggleButton)
      expect(toggleButton).toHaveAttribute('aria-expanded', 'true')

      // Collapse
      fireEvent.click(toggleButton)
      expect(toggleButton).toHaveAttribute('aria-expanded', 'false')
    })

    it('moves focus to the search field when "Clear all" removes every chip', async () => {
      render(
        <Provider locale="en-GB">
          <Field.MultiSelection
            data={[
              { value: 'a', title: 'A' },
              { value: 'b', title: 'B' },
            ]}
            value={['a', 'b']}
            showSelectedTags
            showSearchField
            selectedItemsCollapsibleThreshold={0}
          />
        </Provider>
      )

      fireEvent.click(document.querySelector('button'))

      const clearAll = () =>
        document.querySelector<HTMLButtonElement>(
          '.dnb-forms-field-multi-selection__selected-items-header > .dnb-button'
        )

      await waitFor(() => expect(clearAll()).toBeInTheDocument())
      await waitFor(() =>
        expect(document.activeElement).toHaveClass(
          'dnb-forms-field-multi-selection__popover-content'
        )
      )

      clearAll().focus()
      fireEvent.click(clearAll())
      await waitFor(() => expect(clearAll()).not.toBeInTheDocument())
      expect(document.activeElement).toBe(
        document.querySelector(
          '.dnb-forms-field-multi-selection__search input'
        )
      )
    })
  })

  describe('variant="inline"', () => {
    it('applies maxHeight to the scrollable item list', () => {
      const data = [
        { value: 'option1', title: 'Option 1' },
        { value: 'option2', title: 'Option 2' },
      ]

      render(
        <Field.MultiSelection
          variant="inline"
          data={data}
          value={['option1']}
          maxHeight="28rem"
          showSearchField
          showSelectedTags
        />
      )

      const items = document.querySelector(
        '.dnb-forms-field-multi-selection__items'
      ) as HTMLElement

      expect(items.style.maxHeight).toBe('28rem')
      expect(items).toHaveClass('dnb-scroll-view')
      expect(
        items.querySelector(
          '.dnb-forms-field-multi-selection__selected-items'
        )
      ).not.toBeInTheDocument()
      expect(
        items.querySelector('.dnb-forms-field-multi-selection__search')
      ).not.toBeInTheDocument()
    })

    it('makes the constrained item list keyboard scrollable', () => {
      const scrollHeight = vi
        .spyOn(HTMLElement.prototype, 'scrollHeight', 'get')
        .mockReturnValue(200)
      const offsetHeight = vi
        .spyOn(HTMLElement.prototype, 'offsetHeight', 'get')
        .mockReturnValue(100)

      try {
        render(
          <Field.MultiSelection
            variant="inline"
            data={[
              { value: 'option1', title: 'Option 1' },
              { value: 'option2', title: 'Option 2' },
            ]}
            maxHeight="4rem"
          />
        )

        expect(
          document.querySelector('.dnb-forms-field-multi-selection__items')
        ).toHaveAttribute('tabindex', '0')
      } finally {
        scrollHeight.mockRestore()
        offsetHeight.mockRestore()
      }
    })

    it('wraps selected tags in HeightAnimation', () => {
      const data = [
        { value: 'option1', title: 'Option 1' },
        { value: 'option2', title: 'Option 2' },
      ]

      render(
        <Field.MultiSelection
          variant="inline"
          data={data}
          value={['option1']}
          showSelectedTags
        />
      )

      const selectedItems = document.querySelector(
        '.dnb-forms-field-multi-selection__selected-items'
      )

      expect(selectedItems).toHaveClass('dnb-height-animation')
    })

    it('interprets numeric maxHeight values as rem', () => {
      render(
        <Field.MultiSelection
          variant="inline"
          data={[{ value: 'option1', title: 'Option 1' }]}
          maxHeight={28}
        />
      )

      expect(
        document.querySelector<HTMLElement>(
          '.dnb-forms-field-multi-selection__items'
        ).style.maxHeight
      ).toBe('28rem')
    })

    it('does not apply maxHeight to the popover item list', async () => {
      const data = [
        { value: 'option1', title: 'Option 1' },
        { value: 'option2', title: 'Option 2' },
      ]

      render(<Field.MultiSelection data={data} maxHeight="28rem" />)

      fireEvent.click(document.querySelector('button'))

      await waitFor(
        () => {
          expect(
            document.querySelector(
              '.dnb-forms-field-multi-selection__items'
            )
          ).toBeInTheDocument()
        },
        { timeout: 3000 }
      )

      expect(
        document.querySelector<HTMLElement>(
          '.dnb-forms-field-multi-selection__items'
        ).style.maxHeight
      ).not.toBe('28rem')
    })

    it('passes axe validation with a scrollable item list', async () => {
      const data = [
        { value: 'option1', title: 'Option 1' },
        { value: 'option2', title: 'Option 2' },
      ]

      const { container } = render(
        <Field.MultiSelection
          variant="inline"
          label="Select items"
          data={data}
          maxHeight="4rem"
          showSelectedTags
        />
      )

      expect(await axeComponent(container)).toHaveNoViolations()
    })

    it('renders checkboxes inline without a popover trigger', () => {
      const data = [
        { value: 'option1', title: 'Option 1' },
        { value: 'option2', title: 'Option 2' },
      ]

      render(
        <Field.MultiSelection
          variant="inline"
          label="Select items"
          data={data}
        />
      )

      expect(document.querySelector('button')).not.toBeInTheDocument()

      expect(
        document.querySelector('.dnb-forms-field-multi-selection--inline')
      ).toBeInTheDocument()

      expect(
        document.querySelector(
          '.dnb-forms-field-multi-selection__inline-content'
        )
      ).toBeInTheDocument()

      const checkboxes = document.querySelectorAll('.dnb-checkbox')
      expect(checkboxes).toHaveLength(2)
    })

    it('renders as a fieldset for accessibility', () => {
      const data = [
        { value: 'option1', title: 'Option 1' },
        { value: 'option2', title: 'Option 2' },
      ]

      render(
        <Field.MultiSelection
          variant="inline"
          label="Select items"
          data={data}
        />
      )

      expect(document.querySelector('fieldset')).toBeInTheDocument()
    })

    it('toggles items directly without a popover', () => {
      const onChange = vi.fn()
      const data = [
        { value: 'option1', title: 'Option 1' },
        { value: 'option2', title: 'Option 2' },
      ]

      render(
        <Form.Handler onChange={onChange}>
          <Field.MultiSelection
            variant="inline"
            path="/items"
            data={data}
          />
        </Form.Handler>
      )

      const checkboxes = document.querySelectorAll('.dnb-checkbox__input')
      fireEvent.click(checkboxes[0])

      expect(onChange).toHaveBeenCalledWith(
        { items: ['option1'] },
        expect.anything()
      )
    })

    it('supports showSelectedTags', () => {
      const data = [
        { value: 'option1', title: 'Option 1' },
        { value: 'option2', title: 'Option 2' },
      ]

      render(
        <Field.MultiSelection
          variant="inline"
          data={data}
          value={['option1']}
          showSelectedTags
        />
      )

      expect(
        document.querySelector(
          '.dnb-forms-field-multi-selection__selected-items'
        )
      ).toBeInTheDocument()
    })

    it('supports showSelectAll', () => {
      const data = [
        { value: 'option1', title: 'Option 1' },
        { value: 'option2', title: 'Option 2' },
      ]

      render(
        <Provider locale="en-GB">
          <Field.MultiSelection
            variant="inline"
            data={data}
            showSelectAll
          />
        </Provider>
      )

      const selectAll = document.querySelector(
        '.dnb-forms-field-multi-selection__item--select-all'
      )
      expect(selectAll).toBeInTheDocument()
    })

    it('supports showSearchField', () => {
      const data = [
        { value: 'option1', title: 'Option 1' },
        { value: 'option2', title: 'Option 2' },
      ]

      render(
        <Field.MultiSelection
          variant="inline"
          data={data}
          showSearchField
        />
      )

      const searchInput = document.querySelector(
        '.dnb-forms-field-multi-selection__search input'
      )
      expect(searchInput).toBeInTheDocument()
    })

    it('filters items when searching', () => {
      const data = [
        { value: 'apple', title: 'Apple' },
        { value: 'banana', title: 'Banana' },
        { value: 'cherry', title: 'Cherry' },
      ]

      render(
        <Field.MultiSelection
          variant="inline"
          data={data}
          showSearchField
        />
      )

      const searchInput = document.querySelector(
        '.dnb-forms-field-multi-selection__search input'
      )

      fireEvent.change(searchInput, { target: { value: 'ban' } })

      const items = document.querySelectorAll(
        '.dnb-forms-field-multi-selection__item'
      )
      expect(items).toHaveLength(1)
      expect(document.querySelector('.dnb-form-label')).toHaveTextContent(
        'Banana'
      )
    })

    it('does not render a popover', () => {
      const data = [
        { value: 'option1', title: 'Option 1' },
        { value: 'option2', title: 'Option 2' },
      ]

      render(<Field.MultiSelection variant="inline" data={data} />)

      expect(
        document.querySelector('.dnb-popover')
      ).not.toBeInTheDocument()
    })

    it('works with Form.Handler', () => {
      const onChange = vi.fn()
      const data = [
        { value: 'option1', title: 'Option 1' },
        { value: 'option2', title: 'Option 2' },
      ]

      render(
        <Form.Handler onChange={onChange}>
          <Field.MultiSelection
            variant="inline"
            path="/selection"
            data={data}
          />
        </Form.Handler>
      )

      const checkboxes = document.querySelectorAll('.dnb-checkbox__input')
      fireEvent.click(checkboxes[1])

      expect(onChange).toHaveBeenCalledWith(
        { selection: ['option2'] },
        expect.anything()
      )
    })

    it('moves focus to the first checkbox when the last chip is removed in the inline variant without a search field', async () => {
      render(
        <Provider locale="en-GB">
          <Field.MultiSelection
            variant="inline"
            data={[
              { value: 'a', title: 'A' },
              { value: 'b', title: 'B' },
            ]}
            value={['b']}
            showSelectedTags
          />
        </Provider>
      )

      const chip = () =>
        document.querySelector<HTMLButtonElement>(
          '.dnb-forms-field-multi-selection__selected-items .dnb-chip__button'
        )

      await waitFor(() => expect(chip()).toBeInTheDocument())

      chip().focus()
      fireEvent.keyDown(chip(), { key: 'Delete' })
      await waitFor(() => expect(chip()).not.toBeInTheDocument())
      expect(document.activeElement).toBe(
        document.querySelector('.dnb-checkbox__input')
      )
    })
  })

  describe('disabled items', () => {
    it('preserves disabled items when "Clear all" is clicked', async () => {
      const onChange = vi.fn()
      const data = [
        { value: 'option1', title: 'Option 1' },
        { value: 'option2', title: 'Option 2', disabled: true },
        { value: 'option3', title: 'Option 3' },
      ]

      render(
        <Provider locale="en-GB">
          <Field.MultiSelection
            data={data}
            value={['option1', 'option2', 'option3']}
            onChange={onChange}
            showSelectedTags
            selectedItemsCollapsibleThreshold={0}
          />
        </Provider>
      )

      fireEvent.click(document.querySelector('button'))

      await waitFor(() => {
        expect(
          document.querySelector('.dnb-forms-field-multi-selection__items')
        ).toBeInTheDocument()
      })

      // Click "Clear all"
      fireEvent.click(screen.getByText('Clear all'))

      // Option 2 (disabled) should still be selected
      await waitFor(() => {
        const checkboxes = screen.getAllByRole('checkbox')
        expect(checkboxes[0]).not.toBeChecked() // Option 1
        expect(checkboxes[1]).toBeChecked() // Option 2 (disabled)
        expect(checkboxes[2]).not.toBeChecked() // Option 3
      })

      // Verify onChange was called with only the disabled item's value
      expect(onChange).toHaveBeenLastCalledWith(
        ['option2'],
        expect.anything()
      )
    })

    it('does not remove a disabled item via tag click', async () => {
      const data = [
        { value: 'option1', title: 'Option 1' },
        { value: 'option2', title: 'Option 2', disabled: true },
      ]

      render(
        <Provider locale="en-GB">
          <Field.MultiSelection
            data={data}
            value={['option1', 'option2']}
            showSelectedTags
          />
        </Provider>
      )

      fireEvent.click(document.querySelector('button'))

      await waitFor(() => {
        expect(
          document.querySelector('.dnb-forms-field-multi-selection__items')
        ).toBeInTheDocument()
      })

      // The disabled item's chip should not be removable
      const chips = document.querySelectorAll(
        '.dnb-forms-field-multi-selection__selected-items .dnb-chip__button'
      )
      expect(chips).toHaveLength(2)
      expect(chips[1]).toBeDisabled()
    })

    it('moves focus to the next chip, the previous chip, and then the search field when chips are removed', async () => {
      const data = [
        { value: 'a', title: 'A' },
        { value: 'b', title: 'B' },
        { value: 'c', title: 'C' },
      ]

      render(
        <Provider locale="en-GB">
          <Field.MultiSelection
            data={data}
            value={['a', 'b', 'c']}
            showSelectedTags
            showSearchField
          />
        </Provider>
      )

      fireEvent.click(document.querySelector('button'))

      const chip = (name: string) =>
        Array.from(
          document.querySelectorAll<HTMLButtonElement>(
            '.dnb-forms-field-multi-selection__selected-items .dnb-chip__button'
          )
        ).find((button) => button.textContent.endsWith(name))

      await waitFor(() => expect(chip('B')).toBeInTheDocument())

      // Let the popover finish moving focus into its content on open.
      await waitFor(() =>
        expect(document.activeElement).toHaveClass(
          'dnb-forms-field-multi-selection__popover-content'
        )
      )

      chip('B').focus()
      fireEvent.keyDown(chip('B'), { key: 'Delete' })
      await waitFor(() => expect(chip('B')).toBeUndefined())
      expect(document.activeElement).toBe(chip('C'))

      fireEvent.click(chip('C'))
      await waitFor(() => expect(chip('C')).toBeUndefined())
      expect(document.activeElement).toBe(chip('A'))

      fireEvent.click(chip('A'))
      await waitFor(() => expect(chip('A')).toBeUndefined())
      expect(document.activeElement).toBe(
        document.querySelector(
          '.dnb-forms-field-multi-selection__search input'
        )
      )
    })

    it('moves focus to the search field when the last chip is removed in the inline variant', async () => {
      render(
        <Provider locale="en-GB">
          <Field.MultiSelection
            variant="inline"
            data={[
              { value: 'a', title: 'A' },
              { value: 'b', title: 'B' },
            ]}
            value={['a']}
            showSelectedTags
            showSearchField
          />
        </Provider>
      )

      const chip = () =>
        document.querySelector<HTMLButtonElement>(
          '.dnb-forms-field-multi-selection__selected-items .dnb-chip__button'
        )

      await waitFor(() => expect(chip()).toBeInTheDocument())

      chip().focus()
      fireEvent.keyDown(chip(), { key: 'Delete' })
      await waitFor(() => expect(chip()).not.toBeInTheDocument())
      expect(document.activeElement).toBe(
        document.querySelector(
          '.dnb-forms-field-multi-selection__search input'
        )
      )
    })

    it('keeps focus in the popover when the last chip is removed without a search field', async () => {
      render(
        <Provider locale="en-GB">
          <Field.MultiSelection
            data={[
              { value: 'a', title: 'A' },
              { value: 'b', title: 'B' },
            ]}
            value={['a']}
            showSelectedTags
          />
        </Provider>
      )

      fireEvent.click(document.querySelector('button'))

      const chip = () =>
        document.querySelector<HTMLButtonElement>(
          '.dnb-forms-field-multi-selection__selected-items .dnb-chip__button'
        )

      await waitFor(() => expect(chip()).toBeInTheDocument())
      await waitFor(() =>
        expect(document.activeElement).toHaveClass(
          'dnb-forms-field-multi-selection__popover-content'
        )
      )

      chip().focus()
      fireEvent.keyDown(chip(), { key: 'Delete' })
      expect(chip()).not.toBeInTheDocument()
      expect(document.activeElement).toBe(
        document.querySelector(
          '.dnb-forms-field-multi-selection__popover-content'
        )
      )
    })

    it('keeps focus on "Clear all" when a disabled chip stays', async () => {
      render(
        <Provider locale="en-GB">
          <Field.MultiSelection
            data={[
              { value: 'a', title: 'A' },
              { value: 'b', title: 'B', disabled: true },
            ]}
            value={['a', 'b']}
            showSelectedTags
            showSearchField
            selectedItemsCollapsibleThreshold={0}
          />
        </Provider>
      )

      fireEvent.click(document.querySelector('button'))

      const clearAll = () =>
        document.querySelector<HTMLButtonElement>(
          '.dnb-forms-field-multi-selection__selected-items-header > .dnb-button'
        )

      await waitFor(() => expect(clearAll()).toBeInTheDocument())
      await waitFor(() =>
        expect(document.activeElement).toHaveClass(
          'dnb-forms-field-multi-selection__popover-content'
        )
      )

      const button = clearAll()
      button.focus()
      fireEvent.click(button)
      await waitFor(() =>
        expect(
          document.querySelectorAll(
            '.dnb-forms-field-multi-selection__selected-items .dnb-chip__button'
          )
        ).toHaveLength(1)
      )
      expect(clearAll()).toBe(button)
      expect(document.activeElement).toBe(button)
    })

    it('renders disabled items as disabled chips and enabled items as removable chips', async () => {
      const data = [
        { value: 'option1', title: 'Option 1' },
        { value: 'option2', title: 'Option 2', disabled: true },
        { value: 'option3', title: 'Option 3' },
      ]

      render(
        <Provider locale="en-GB">
          <Field.MultiSelection
            data={data}
            value={['option1', 'option2', 'option3']}
            showSelectedTags
          />
        </Provider>
      )

      fireEvent.click(document.querySelector('button'))

      await waitFor(() => {
        expect(
          document.querySelector('.dnb-forms-field-multi-selection__items')
        ).toBeInTheDocument()
      })

      const chips = document.querySelectorAll(
        '.dnb-forms-field-multi-selection__selected-items .dnb-chip__button'
      )
      expect(chips).toHaveLength(3)

      // Option 1 - enabled, should be removable
      expect(chips[0]).toBeEnabled()
      expect(chips[0]).toHaveAccessibleName('Remove Option 1')
      // Option 2 - disabled, should not be removable
      expect(chips[1]).toBeDisabled()
      // Option 3 - enabled, should be removable
      expect(chips[2]).toBeEnabled()
    })
  })

  describe('external value sync', () => {
    it('syncs tempValue when value changes externally while popover is closed', async () => {
      const data = [
        { value: 'option1', title: 'Option 1' },
        { value: 'option2', title: 'Option 2' },
      ]

      const { rerender } = render(
        <Provider locale="en-GB">
          <Field.MultiSelection data={data} value={['option1']} />
        </Provider>
      )

      await waitFor(() => {
        expect(
          document.querySelector('.dnb-dropdown__text__inner')
        ).toHaveTextContent('1 of 2 selected')
      })

      // Change value externally
      rerender(
        <Provider locale="en-GB">
          <Field.MultiSelection
            data={data}
            value={['option1', 'option2']}
          />
        </Provider>
      )

      await waitFor(() => {
        expect(
          document.querySelector('.dnb-dropdown__text__inner')
        ).toHaveTextContent('2 of 2 selected')
      })

      // Open popover and verify both checkboxes are checked
      fireEvent.click(document.querySelector('button'))

      await waitFor(() => {
        const checkboxes = screen.getAllByRole('checkbox')
        expect(checkboxes[0]).toBeChecked()
        expect(checkboxes[1]).toBeChecked()
      })
    })

    it('syncs tempValue when Form.Handler data changes externally', async () => {
      const data = [
        { value: 'option1', title: 'Option 1' },
        { value: 'option2', title: 'Option 2' },
      ]

      const { rerender } = render(
        <Provider locale="en-GB">
          <Form.Handler data={{ selection: ['option1'] }}>
            <Field.MultiSelection path="/selection" data={data} />
          </Form.Handler>
        </Provider>
      )

      await waitFor(() => {
        expect(
          document.querySelector('.dnb-dropdown__text__inner')
        ).toHaveTextContent('1 of 2 selected')
      })

      // Change form data externally (simulates form reset or external update)
      rerender(
        <Provider locale="en-GB">
          <Form.Handler data={{ selection: ['option1', 'option2'] }}>
            <Field.MultiSelection path="/selection" data={data} />
          </Form.Handler>
        </Provider>
      )

      await waitFor(() => {
        expect(
          document.querySelector('.dnb-dropdown__text__inner')
        ).toHaveTextContent('2 of 2 selected')
      })

      // Open popover and verify both checkboxes reflect the external change
      fireEvent.click(document.querySelector('button'))

      await waitFor(() => {
        const checkboxes = screen.getAllByRole('checkbox')
        expect(checkboxes[0]).toBeChecked()
        expect(checkboxes[1]).toBeChecked()
      })
    })

    it('syncs tempValue for inline variant when value changes externally', async () => {
      const data = [
        { value: 'option1', title: 'Option 1' },
        { value: 'option2', title: 'Option 2' },
      ]

      const { rerender } = render(
        <Provider locale="en-GB">
          <Field.MultiSelection
            variant="inline"
            data={data}
            value={['option1']}
          />
        </Provider>
      )

      await waitFor(() => {
        const checkboxes = screen.getAllByRole('checkbox')
        expect(checkboxes[0]).toBeChecked()
        expect(checkboxes[1]).not.toBeChecked()
      })

      // Change value externally
      rerender(
        <Provider locale="en-GB">
          <Field.MultiSelection
            variant="inline"
            data={data}
            value={['option1', 'option2']}
          />
        </Provider>
      )

      await waitFor(() => {
        const checkboxes = screen.getAllByRole('checkbox')
        expect(checkboxes[0]).toBeChecked()
        expect(checkboxes[1]).toBeChecked()
      })
    })

    it('does not overwrite in-progress selections when value changes while popover is open', async () => {
      const data = [
        { value: 'option1', title: 'Option 1' },
        { value: 'option2', title: 'Option 2' },
        { value: 'option3', title: 'Option 3' },
      ]

      const { rerender } = render(
        <Provider locale="en-GB">
          <Field.MultiSelection data={data} value={['option1']} />
        </Provider>
      )

      await waitFor(() => {
        expect(
          document.querySelector('.dnb-dropdown__text__inner')
        ).toHaveTextContent('1 of 3 selected')
      })

      // Open popover
      fireEvent.click(document.querySelector('button'))

      await waitFor(() => {
        const checkboxes = document.querySelectorAll(
          '.dnb-forms-field-multi-selection__items .dnb-checkbox__input'
        )
        expect(checkboxes).toHaveLength(3)
      })

      // User checks option2 (in-progress selection)
      const checkboxes = document.querySelectorAll(
        '.dnb-forms-field-multi-selection__items .dnb-checkbox__input'
      )
      fireEvent.click(checkboxes[1])

      // Verify the in-progress state: option1 and option2 checked
      expect(checkboxes[0]).toBeChecked()
      expect(checkboxes[1]).toBeChecked()
      expect(checkboxes[2]).not.toBeChecked()

      // Change value externally while popover is still open
      rerender(
        <Provider locale="en-GB">
          <Field.MultiSelection data={data} value={['option3']} />
        </Provider>
      )

      // The in-progress selections should be preserved (not overwritten)
      await waitFor(() => {
        const currentCheckboxes = document.querySelectorAll(
          '.dnb-forms-field-multi-selection__items .dnb-checkbox__input'
        )
        expect(currentCheckboxes[0]).toBeChecked()
        expect(currentCheckboxes[1]).toBeChecked()
        expect(currentCheckboxes[2]).not.toBeChecked()
      })
    })

    it('syncs tempValue when value is cleared externally', async () => {
      const data = [
        { value: 'option1', title: 'Option 1' },
        { value: 'option2', title: 'Option 2' },
      ]

      const { rerender } = render(
        <Provider locale="en-GB">
          <Field.MultiSelection
            data={data}
            value={['option1', 'option2']}
          />
        </Provider>
      )

      await waitFor(() => {
        expect(
          document.querySelector('.dnb-dropdown__text__inner')
        ).toHaveTextContent('2 of 2 selected')
      })

      // Clear value externally
      rerender(
        <Provider locale="en-GB">
          <Field.MultiSelection data={data} value={undefined} />
        </Provider>
      )

      await waitFor(() => {
        expect(
          document.querySelector('.dnb-dropdown__text__inner')
        ).toHaveTextContent('0 of 2 selected')
      })
    })
  })
})
