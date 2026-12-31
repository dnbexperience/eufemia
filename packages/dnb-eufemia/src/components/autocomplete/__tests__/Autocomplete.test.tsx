/**
 * Autocomplete Test
 *
 */

import { useEffect, useMemo, useState } from 'react'
import type { RefObject } from 'react'
import { renderToString } from 'react-dom/server'
import {
  axeComponent,
  loadScss,
  spyOnEufemiaWarn,
  wait,
} from '../../../core/test-utils/testSetup'
import * as helpers from '../../../shared/helpers'
import type { AutocompleteAllProps } from '../Autocomplete'
import Autocomplete from '../Autocomplete'
import NumberFormat from '../../number-format/NumberFormat'
import { SubmitButton } from '../../input/Input'
import { List } from '../../lib'
import {
  formatBankAccountNumber,
  formatCurrency,
  formatPhoneNumber,
  formatNumber,
} from '../../number-format/NumberUtils'
import userEvent from '@testing-library/user-event'
import {
  mockImplementationForDirectionObserver,
  testDirectionObserver,
  waitForAnimationFrame,
} from '../../../fragments/drawer-list/__tests__/DrawerListTestMocks'
import {
  fireEvent,
  render,
  act,
  waitFor,
  screen,
} from '@testing-library/react'
import type {
  DrawerListData,
  DrawerListDataArrayObject,
  DrawerListDataArray,
  DrawerListGroupTitles,
} from '../../../fragments/drawer-list'
import { Provider } from '../../../shared'
import Dialog from '../../dialog/Dialog'
import locales from '../../../shared/locales/nb-NO'

const nbNO = locales['nb-NO'].DrawerList

const mockProps: AutocompleteAllProps = {
  id: 'autocomplete-id',
  noAnimation: true, // use noAnimation so we don't need to wait
  skipPortal: true,
}
const props: AutocompleteAllProps = {
  id: 'autocomplete-id',
  mode: 'sync',
  value: 1,
  showSubmitButton: true,
  noAnimation: true,
  skipPortal: true,
}

const mockData: DrawerListDataArray = [
  'AA c',
  'BB cc zethx',
  { content: ['CC', 'cc'] },
]

mockImplementationForDirectionObserver()

describe('Autocomplete component', () => {
  it('should not forward DrawerList properties to the DOM', () => {
    const consoleError = vi.spyOn(console, 'error')

    render(
      <Autocomplete
        data={['A', 'B']}
        groups={['Group']}
        alignDrawer="right"
        minHeight="small"
        cacheHash="hash"
        wrapperElement="div"
        arrowPosition="left"
        isPopup
        preventFocus
        skipKeysearch
        ignoreEvents={false}
        handleDismissFocus={() => null}
        onPreChange={() => null}
      />
    )

    for (const attribute of [
      'groups',
      'aligndrawer',
      'minheight',
      'cachehash',
      'wrapperelement',
      'arrowposition',
    ]) {
      expect(document.querySelector(`[${attribute}]`)).toBeNull()
    }

    expect(consoleError).not.toHaveBeenCalled()

    consoleError.mockRestore()
  })

  it('uses an opt-in list rendering driver', () => {
    const listDriver = {
      Renderer: ({ rows }) => (
        <>
          {rows
            .filter(({ type }) => type === 'option')
            .slice(0, 3)
            .map(({ render }) => render())}
        </>
      ),
    }

    render(
      <Autocomplete
        data={Array.from({ length: 100 }, (_, index) => `Item ${index}`)}
        open
        {...({ listDriver } as AutocompleteAllProps)}
        {...mockProps}
      />
    )

    expect(
      document.querySelectorAll('li.dnb-drawer-list__option')
    ).toHaveLength(3)
  })

  it('uses the default icon size at size="large"', () => {
    render(<Autocomplete {...mockProps} data={mockData} size="large" />)

    expect(document.querySelector('.dnb-input__icon')).toHaveClass(
      'dnb-icon--default'
    )
    expect(document.querySelector('.dnb-input')).not.toHaveClass(
      'dnb-input--icon-size-medium'
    )
  })

  it('uses a given iconSize at size="large"', () => {
    render(
      <Autocomplete
        {...mockProps}
        data={mockData}
        size="large"
        iconSize="medium"
      />
    )

    expect(document.querySelector('.dnb-input__icon')).toHaveClass(
      'dnb-icon--medium'
    )
    expect(document.querySelector('.dnb-input')).toHaveClass(
      'dnb-input--icon-size-medium'
    )
  })

  it('has correct word and in-word highlighting', () => {
    render(
      <Autocomplete
        data={['aaa', 'The Godfather the godfather The Godfather', 'ccc']}
        open
        inputValue="the g th"
        {...mockProps}
      />
    )
    expect(
      document.querySelectorAll('li.dnb-drawer-list__option')[0].outerHTML
    ).toBe(
      /* html */ `<li class="first-item first-of-type dnb-drawer-list__option" role="option" tabindex="-1" aria-selected="false" data-item="1" id="option-autocomplete-id-1"><span class="dnb-drawer-list__option__inner"><span class="dnb-drawer-list__option__item"><span><span class="dnb-drawer-list__option__item--highlight">Th</span>e <span class="dnb-drawer-list__option__item--highlight">G</span>odfa<span class="dnb-drawer-list__option__item--highlight">th</span>er <span class="dnb-drawer-list__option__item--highlight">th</span>e <span class="dnb-drawer-list__option__item--highlight">g</span>odfa<span class="dnb-drawer-list__option__item--highlight">th</span>er <span class="dnb-drawer-list__option__item--highlight">Th</span>e <span class="dnb-drawer-list__option__item--highlight">G</span>odfa<span class="dnb-drawer-list__option__item--highlight">th</span>er</span></span></span></li>`
    )
  })

  it('does not render HTML tags when highlighting', async () => {
    render(
      <Autocomplete
        data={['hello <em>world</em>']}
        open
        inputValue="hello"
        {...mockProps}
      />
    )

    await waitFor(() => {
      expect(
        document.querySelector('li.dnb-drawer-list__option')
      ).not.toBeNull()
    })

    const option = document.querySelector(
      'li.dnb-drawer-list__option'
    ) as HTMLElement
    expect(option.querySelector('em')).toBeNull()
    expect(option.innerHTML).toContain('&lt;em&gt;')
    expect(option.innerHTML).toContain('&lt;/em&gt;')
  })

  it('keeps highlighting inside nested components', () => {
    render(
      <Autocomplete
        data={[
          <span key="item">
            Use <code>Card</code>
          </span>,
        ]}
        open
        inputValue="Ca"
        search={{ filter: false }}
        {...mockProps}
      />
    )

    const option = document.querySelector('li.dnb-drawer-list__option')
    const code = option?.querySelector('code')
    const highlight = code?.querySelector(
      '.dnb-drawer-list__option__item--highlight'
    )

    expect(code).toHaveTextContent('Card')
    expect(highlight).toHaveTextContent('Ca')
  })

  it('has correct attributes on input', () => {
    render(<Autocomplete data={mockData} open {...mockProps} />)

    const input = document.querySelector('input')

    expect(input).toHaveAttribute('autocomplete', 'off')
    expect(input).toHaveAttribute('autocapitalize', 'none')
    expect(input).toHaveAttribute('spellcheck', 'false')
    expect(input).toHaveAttribute('autocorrect', 'off')
    expect(input).toHaveAttribute('role', 'combobox')
    expect(input).toHaveAttribute('aria-autocomplete', 'list')
    expect(input).toHaveAttribute('aria-haspopup', 'listbox')
    expect(input).toHaveAttribute('aria-controls', 'autocomplete-id-ul')
    expect(input).toHaveAttribute('aria-expanded', 'true')
    expect(input).toHaveAttribute('name', 'autocomplete-id')

    keyDownOnInput('Escape')

    expect(input).not.toHaveAttribute('aria-controls')
    expect(input).toHaveAttribute('aria-expanded', 'false')
  })

  it('forwards type to input', () => {
    render(<Autocomplete type="search" {...mockProps} />)

    expect(document.querySelector('input')).toHaveAttribute(
      'type',
      'search'
    )
  })

  it('supports setting autocomplete', () => {
    render(
      <Autocomplete
        data={mockData}
        open
        autoComplete="language"
        {...mockProps}
      />
    )

    const input = document.querySelector('input')

    expect(input).toHaveAttribute('autocomplete', 'language')
  })

  it('keeps dialog open when Escape is pressed inside the autocomplete input', async () => {
    render(
      <Dialog noAnimation open={true} title="Dialog">
        <Autocomplete {...mockProps} open data={mockData} noAnimation />
      </Dialog>
    )

    const input = document.querySelector('input') as HTMLInputElement
    act(() => input.focus())

    await userEvent.keyboard('{Escape}')

    await waitFor(() => {
      expect(
        document.querySelector('.dnb-drawer-list__options')
      ).not.toBeInTheDocument()
    })

    expect(document.documentElement).toHaveAttribute(
      'data-dnb-modal-active'
    )

    await userEvent.keyboard('{Escape}')

    expect(document.documentElement).not.toHaveAttribute(
      'data-dnb-modal-active'
    )

    document.body.removeAttribute('style')
  })

  it('keeps dialog open when Escape is pressed while the list opens', async () => {
    // Without noAnimation, the list waits DrawerListProvider.blurDelay before it handles keys itself
    render(
      <Dialog noAnimation open title="Dialog">
        <Autocomplete id="autocomplete-id" data={mockData} />
      </Dialog>
    )
    await waitFor(() => {
      expect(document.activeElement).toHaveAttribute('role', 'dialog')
    })

    const input = document.querySelector('input') as HTMLInputElement
    act(() => input.focus())
    fireEvent.focus(input)
    fireEvent.change(input, { target: { value: 'cc' } })
    expect(input).toHaveAttribute('aria-expanded', 'true')

    // false: the list handles Escape (preventDefault), as after the opening delay
    expect(fireEvent.keyDown(input, { key: 'Escape' })).toBe(false)

    await waitFor(() => {
      expect(input).toHaveAttribute('aria-expanded', 'false')
    })
    expect(document.documentElement).toHaveAttribute(
      'data-dnb-modal-active'
    )
    expect(document.activeElement).toBe(input)

    document.body.removeAttribute('style')
  })

  it('has correct options after filter', () => {
    render(
      <Autocomplete data={mockData} showSubmitButton {...mockProps} />
    )

    toggle()

    fireEvent.change(document.querySelector('.dnb-input__input'), {
      target: { value: 'aa' },
    })
    expect(
      document.querySelectorAll(
        'li.dnb-drawer-list__option:not(.dnb-autocomplete__show-all)'
      ).length
    ).toBe(1)
    expect(
      document.querySelector(
        'li.dnb-drawer-list__option:not(.dnb-autocomplete__show-all)'
      ).textContent
    ).toBe(mockData[0])

    // check "cc"
    fireEvent.change(document.querySelector('.dnb-input__input'), {
      target: { value: 'cc' },
    })
    expect(
      document.querySelectorAll(
        'li.dnb-drawer-list__option:not(.dnb-autocomplete__show-all)'
      ).length
    ).toBe(2)

    // check "bb cc"
    fireEvent.change(document.querySelector('.dnb-input__input'), {
      target: { value: 'bb cc' },
    })
    expect(
      document.querySelectorAll('li.dnb-drawer-list__option')[0]
        .textContent
    ).toBe(mockData[1])
    expect(
      document.querySelectorAll(
        'li.dnb-drawer-list__option:not(.dnb-autocomplete__show-all)'
      ).length
    ).toBe(2)

    // check "aa cc"
    fireEvent.change(document.querySelector('.dnb-input__input'), {
      target: { value: 'aa cc' },
    })
    expect(
      document.querySelectorAll('li.dnb-drawer-list__option')[0]
        .textContent
    ).toBe(mockData[0])

    // check inside words
    fireEvent.change(document.querySelector('.dnb-input__input'), {
      target: { value: 'bb cc th x' },
    })
    expect(
      document.querySelectorAll('li.dnb-drawer-list__option')[0]
        .textContent
    ).toBe(mockData[1])
    expect(
      document.querySelectorAll('li.dnb-drawer-list__option')[0].outerHTML
    ).toBe(
      /* html */ `<li class="first-item first-of-type dnb-drawer-list__option" role="option" tabindex="-1" aria-selected="false" data-item="1" id="option-autocomplete-id-1"><span class="dnb-drawer-list__option__inner"><span class="dnb-drawer-list__option__item"><span><span class="dnb-drawer-list__option__item--highlight">BB</span> <span class="dnb-drawer-list__option__item--highlight">cc</span> ze<span class="dnb-drawer-list__option__item--highlight">thx</span></span></span></span></li>`
    )

    // check "invalid"
    fireEvent.change(document.querySelector('.dnb-input__input'), {
      target: { value: 'invalid' },
    })
    expect(
      document.querySelectorAll('li.dnb-drawer-list__option')[0]
        .textContent
    ).toBe('Ingen alternativer')
  })

  it('ranks items matching more distinct search words first', () => {
    const data = [
      'foo',
      'x foo bar',
      'The Lord of the Rings: The Return of the King',
      'The Godfather',
    ]

    render(<Autocomplete data={data} showSubmitButton {...mockProps} />)

    toggle()

    fireEvent.change(document.querySelector('.dnb-input__input'), {
      target: { value: 'foo bar' },
    })

    let options = document.querySelectorAll(
      'li.dnb-drawer-list__option:not(.dnb-autocomplete__show-all)'
    )

    expect(options[0].textContent).toBe('x foo bar')

    fireEvent.change(document.querySelector('.dnb-input__input'), {
      target: { value: 'foo foo bar' },
    })

    options = document.querySelectorAll(
      'li.dnb-drawer-list__option:not(.dnb-autocomplete__show-all)'
    )

    expect(options[0].textContent).toBe('x foo bar')

    fireEvent.change(document.querySelector('.dnb-input__input'), {
      target: { value: 'the godfather' },
    })

    options = document.querySelectorAll(
      'li.dnb-drawer-list__option:not(.dnb-autocomplete__show-all)'
    )

    expect(options[0].textContent).toBe('The Godfather')
  })

  it('uses occurrence frequency to break matching word count ties', () => {
    render(
      <Autocomplete
        data={['foo', 'foo foo']}
        inputValue="foo"
        open
        {...mockProps}
      />
    )

    const options = document.querySelectorAll(
      'li.dnb-drawer-list__option:not(.dnb-autocomplete__show-all)'
    )

    expect(options[0].textContent).toBe('foo foo')
  })

  it('will set correct width when independentWidth is set', async () => {
    const style = {
      getPropertyValue: () => 20,
    } as undefined

    vi.spyOn(window, 'getComputedStyle').mockImplementation(() => style)

    const { rerender } = render(
      <Autocomplete value={1} data={mockData} open />
    )

    const styleElement = document.querySelector(
      '.dnb-drawer-list__portal__style'
    )

    await waitFor(() => {
      expect(styleElement.getAttribute('style')).toBe(
        'width: 64px; --drawer-list-width: 4rem; top: 0px; left: 0px;'
      )
    })

    rerender(
      <Autocomplete value={1} data={mockData} independentWidth open />
    )

    expect(styleElement.getAttribute('style')).toBe(
      'width: 320px; --drawer-list-width: 20rem; top: 0px; left: 0px;'
    )

    const element = document.querySelector('.dnb-drawer-list')
    expect(Array.from(element.classList)).toContain(
      'dnb-drawer-list--independent-width'
    )
  })

  describe('when the title of the selected item changes', () => {
    const norwegian = [
      { selectedKey: 'no', content: 'Norge' },
      { selectedKey: 'se', content: 'Sverige' },
    ]
    const english = [
      { selectedKey: 'no', content: 'Norway' },
      { selectedKey: 'se', content: 'Sweden' },
    ]

    it('should show the new title', async () => {
      const onChange = vi.fn()
      const { rerender } = render(
        <Autocomplete value="se" data={norwegian} onChange={onChange} />
      )
      const input = document.querySelector('input')
      expect(input.value).toBe('Sverige')

      rerender(
        <Autocomplete value="se" data={english} onChange={onChange} />
      )
      await waitFor(() => {
        expect(input.value).toBe('Sweden')
      })
      expect(onChange).toHaveBeenCalledTimes(0)
    })

    it('should find the selected item when the order changes', async () => {
      const { rerender } = render(
        <Autocomplete value="se" data={norwegian} />
      )
      const input = document.querySelector('input')
      expect(input.value).toBe('Sverige')

      rerender(<Autocomplete value="se" data={[...english].reverse()} />)
      await waitFor(() => {
        expect(input.value).toBe('Sweden')
      })
    })

    it('should keep text the user has typed', async () => {
      const { rerender } = render(
        <Autocomplete value="se" data={norwegian} />
      )
      const input = document.querySelector('input')
      await userEvent.clear(input)
      await userEvent.type(input, 'Nor')
      expect(input.value).toBe('Nor')

      rerender(<Autocomplete value="se" data={english} />)
      await act(() => wait(50))
      expect(input.value).toBe('Nor')
    })
  })

  describe('suffixValue', () => {
    const mockData = [
      {
        selectedValue: 'a selected',
        suffixValue: 'a suffix',
        content: '11 aa',
      },
      {
        selectedValue: 'b selected',
        suffixValue: <span>b suffix</span>,
        content: '22 bb',
      },
      {
        selectedValue: 'c selected',
        suffixValue: 'c suffix',
        content: '22 cc',
      },
    ]

    it('will show suffixValue in options and in input when selected', () => {
      let index = 1

      const { rerender } = render(
        <Autocomplete {...mockProps} value={index} data={mockData} />
      )

      const assertInputValue = () => {
        expect(
          (document.querySelector('.dnb-input__input') as HTMLInputElement)
            .value
        ).toBe(mockData[index].selectedValue)
      }

      assertInputValue()

      index = 2
      rerender(
        <Autocomplete {...mockProps} value={index} data={mockData} />
      )

      assertInputValue()

      // open
      keyDownOnInput('ArrowDown')

      expect(
        document
          .querySelectorAll('.dnb-drawer-list__option')[1]
          .querySelector(
            '.dnb-drawer-list__option__item.dnb-drawer-list__option__suffix'
          ).textContent
      ).toBe('b suffix')
      expect(
        document
          .querySelectorAll('.dnb-drawer-list__option')[2]
          .querySelector(
            '.dnb-drawer-list__option__item.dnb-drawer-list__option__suffix'
          ).textContent
      ).toBe(mockData[2].suffixValue)
    })

    it('will not open drawer-list when click on suffixValue and is disabled', () => {
      render(
        <Autocomplete {...mockProps} value={1} data={mockData} disabled />
      )

      fireEvent.click(
        document.querySelector('.dnb-autocomplete__suffix-value')
      )

      expect(
        document.querySelector('.dnb-autocomplete').classList
      ).not.toContain('dnb-autocomplete--open')

      expect(document.activeElement.tagName).toBe('BODY')
    })

    it('will open drawer-list when click on suffixValue', () => {
      render(<Autocomplete {...mockProps} value={1} data={mockData} />)

      expect(
        document.querySelector('.dnb-autocomplete').classList
      ).not.toContain('dnb-autocomplete--open')

      fireEvent.click(
        document.querySelector('.dnb-autocomplete__suffix-value')
      )
      expect(
        document.querySelector('.dnb-autocomplete').classList
      ).toContain('dnb-autocomplete--open')

      expect(document.activeElement.tagName).toBe('INPUT')
    })

    it('has inner id, used to compute form status width, when status and suffix value', () => {
      render(
        <Autocomplete
          data={mockData}
          {...mockProps}
          status="status text"
          statusState="information"
          statusProps={{ stretch: true }}
          showSubmitButton
          stretch
          value={1}
        />
      )

      expect(
        document.querySelector('.dnb-autocomplete__inner')
      ).toHaveAttribute('id')
    })

    it('sets aria-invalid when status is an error', () => {
      const { rerender } = render(
        <Autocomplete data={mockData} {...mockProps} status="status" />
      )
      expect(document.querySelector('input')).toHaveAttribute(
        'aria-invalid',
        'true'
      )

      rerender(
        <Autocomplete
          data={mockData}
          {...mockProps}
          status="status"
          statusState="warning"
        />
      )
      expect(document.querySelector('input')).not.toHaveAttribute(
        'aria-invalid'
      )
    })

    it('keeps the submit button free of the given statusProps', () => {
      const onClick = vi.fn()

      render(
        <Autocomplete
          data={mockData}
          {...mockProps}
          showSubmitButton
          statusProps={{ className: 'custom-status', onClick }}
        />
      )

      const button = document.querySelector(
        '.dnb-input__submit-button button'
      )

      expect(button).toHaveClass('dnb-input__submit-button__button')
      expect(button).not.toHaveClass('custom-status')

      fireEvent.click(button)

      expect(document.querySelector('.dnb-input__input')).toHaveAttribute(
        'aria-expanded',
        'true'
      )
    })

    it('applies the given statusProps to the form status only', () => {
      render(
        <Autocomplete
          data={mockData}
          {...mockProps}
          status="status text"
          statusProps={{
            className: 'custom-status',
            id: 'custom-status-id',
          }}
        />
      )

      expect(document.querySelector('.custom-status')).toHaveClass(
        'dnb-form-status'
      )
      expect(document.querySelector('.dnb-input')).toHaveClass(
        'dnb-autocomplete__input'
      )
      expect(document.querySelector('.dnb-input__input')).toHaveAttribute(
        'id',
        mockProps.id
      )
    })
  })

  it('keyboard navigation loops', () => {
    render(
      <Autocomplete
        data={mockData}
        {...mockProps}
        value={1}
        showSubmitButton
      />
    )
    toggle()

    expect(
      document.querySelectorAll('.dnb-drawer-list__option')[1].classList
    ).toContain('dnb-drawer-list__option--focus')

    keyDownOnInput('ArrowUp')

    expect(
      document.querySelectorAll('.dnb-drawer-list__option')[0].classList
    ).toContain('dnb-drawer-list__option--focus')

    keyDownOnInput('ArrowUp')

    expect(
      document.querySelectorAll('.dnb-drawer-list__option')[2].classList
    ).toContain('dnb-drawer-list__option--focus')

    keyDownOnInput('ArrowDown')

    expect(
      document.querySelectorAll('.dnb-drawer-list__option')[0].classList
    ).toContain('dnb-drawer-list__option--focus')
  })

  describe('id', () => {
    const testAllIds = (id) => {
      // DrawerList specifics
      expect(
        document.querySelector('.dnb-drawer-list').getAttribute('id')
      ).toBe(`${id}-drawer-list`)

      expect(
        document.querySelector('.dnb-drawer-list__list').getAttribute('id')
      ).toBe(`${id}-listbox`)

      expect(
        document
          .querySelector('.dnb-drawer-list__options')
          .getAttribute('id')
      ).toBe(`${id}-ul`)

      expect(
        document
          .querySelector('.dnb-drawer-list__option')
          .getAttribute('id')
      ).toBe(`option-${id}-0`)

      keyDownOnInput('ArrowDown')

      expect(
        document
          .querySelector('.dnb-drawer-list__options')
          .getAttribute('aria-activedescendant')
      ).toBe(`option-${id}-2`)

      expect(
        document.documentElement.getAttribute(
          'data-dnb-drawer-list-active'
        )
      ).toBe(id)

      // Autocomplete specifics
      const input = document.querySelector(
        '.dnb-autocomplete__input .dnb-input__input'
      )
      expect(input.getAttribute('aria-controls')).toBe(`${id}-ul`)
      expect(input.getAttribute('aria-activedescendant')).toBe(
        `option-${id}-2`
      )
      expect(input.getAttribute('aria-describedby')).toBe(
        `${id}-status ${id}-suffix`
      )

      expect(
        document
          .querySelector('.dnb-autocomplete__inner')
          .getAttribute('id')
      ).toBe(`${id}-inner`)

      expect(
        document
          .querySelector('.dnb-autocomplete .dnb-button')
          .getAttribute('id')
      ).toBe(`${id}-submit-button`)

      const formLabel = document.querySelector(
        '.dnb-autocomplete .dnb-form-label'
      )
      expect(formLabel.getAttribute('id')).toBe(`${id}-label`)
      expect(formLabel.getAttribute('for')).toBe(`${id}`)

      expect(
        document
          .querySelector('.dnb-autocomplete .dnb-form-status')
          .getAttribute('id')
      ).toBe(`${id}-form-status`)

      expect(
        document
          .querySelector('.dnb-autocomplete .dnb-form-status__text')
          .getAttribute('id')
      ).toBe(`${id}-status`)

      expect(
        document
          .querySelector('.dnb-autocomplete__suffix')
          .getAttribute('id')
      ).toBe(`${id}-suffix`)
    }

    const idTestProps = {
      data: ['A', { content: 'B', suffixValue: 'suffix B' }, 'C'],
      showSubmitButton: true,
      value: 1,
      status: 'status text',
      suffix: 'suffix text',
      label: 'Autocomplete label',
      noAnimation: true,
      skipPortal: true,
    }

    it('is same when set', () => {
      render(<Autocomplete {...idTestProps} id="custom-id" />)

      toggle()

      expect(document.querySelector('.dnb-drawer-list')).toHaveAttribute(
        'id',
        'custom-id-drawer-list'
      )
      testAllIds('custom-id')
    })

    it('is same when generated', () => {
      render(<Autocomplete {...idTestProps} />)

      toggle()

      const domId = document
        .querySelector('.dnb-drawer-list')
        .getAttribute('id')

      expect(domId.endsWith('-drawer-list')).toBe(true)

      const id = domId.replace('-drawer-list', '')

      expect(id.length).toBeGreaterThan(0)

      testAllIds(id)
    })
  })
  // @deprecated - Test for deprecated `searchInWordIndex` prop.
  it('has correct options when searchInWordIndex is set to 1', () => {
    const log = spyOnEufemiaWarn()

    render(
      <Autocomplete
        data={mockData}
        searchInWordIndex="1"
        showSubmitButton
        {...mockProps}
      />
    )

    toggle()

    fireEvent.change(document.querySelector('.dnb-input__input'), {
      target: { value: 'ethx' },
    })
    expect(
      document.querySelectorAll('li.dnb-drawer-list__option')[0]
        .textContent
    ).toBe(mockData[1])

    fireEvent.change(document.querySelector('.dnb-input__input'), {
      target: { value: 'thx' },
    })
    expect(
      document.querySelectorAll('li.dnb-drawer-list__option')[0]
        .textContent
    ).toBe(mockData[1])

    fireEvent.change(document.querySelector('.dnb-input__input'), {
      target: { value: 'ethxX' },
    })
    expect(
      document.querySelectorAll('li.dnb-drawer-list__option')[0]
        .textContent
    ).toBe('Ingen alternativer')

    expectDeprecationWarning(log, 'searchInWordIndex')

    log.mockRestore()
  })

  // @deprecated - Tests for deprecated `searchMatch` prop.
  describe('searchMatch', () => {
    it('filters by starts-with when searchMatch is set', () => {
      const log = spyOnEufemiaWarn()

      const data = ['Back to the Future', 'The Godfather', 'The Matrix']

      render(
        <Autocomplete
          data={data}
          searchMatch="starts-with"
          showSubmitButton
          {...mockProps}
        />
      )

      toggle()

      fireEvent.change(document.querySelector('.dnb-input__input'), {
        target: { value: 'The' },
      })

      const optionTexts = Array.from(
        document.querySelectorAll('li.dnb-drawer-list__option')
      ).map((node) => node.textContent)

      expect(optionTexts).toEqual(
        expect.arrayContaining(['The Godfather', 'The Matrix'])
      )
      expect(optionTexts).not.toEqual(
        expect.arrayContaining(['Back to the Future'])
      )

      expectDeprecationWarning(log, 'searchMatch')

      log.mockRestore()
    })

    it('filters numbers by starts-with when searchMatch is set', () => {
      const log = spyOnEufemiaWarn()

      const data = ['123 124', '124 123']

      render(
        <Autocomplete
          data={data}
          searchNumbers
          searchMatch="starts-with"
          showSubmitButton
          {...mockProps}
        />
      )

      toggle()

      fireEvent.change(document.querySelector('.dnb-input__input'), {
        target: { value: '123' },
      })

      const optionTexts = Array.from(
        document.querySelectorAll('li.dnb-drawer-list__option')
      ).map((node) => node.textContent)

      expect(optionTexts).toEqual(expect.arrayContaining(['123 124']))
      expect(optionTexts).not.toEqual(expect.arrayContaining(['124 123']))

      fireEvent.change(document.querySelector('.dnb-input__input'), {
        target: { value: '123 1' },
      })

      const optionTextsWithSpace = Array.from(
        document.querySelectorAll('li.dnb-drawer-list__option')
      ).map((node) => node.textContent)

      expect(optionTextsWithSpace).toEqual(
        expect.arrayContaining(['123 124'])
      )
      expect(optionTextsWithSpace).not.toEqual(
        expect.arrayContaining(['124 123'])
      )

      fireEvent.change(document.querySelector('.dnb-input__input'), {
        target: { value: '123-1' },
      })

      const optionTextsWithPunctuation = Array.from(
        document.querySelectorAll('li.dnb-drawer-list__option')
      ).map((node) => node.textContent)

      expect(optionTextsWithPunctuation).toEqual(
        expect.arrayContaining(['123 124'])
      )
      expect(optionTextsWithPunctuation).not.toEqual(
        expect.arrayContaining(['124 123'])
      )

      fireEvent.change(document.querySelector('.dnb-input__input'), {
        target: { value: '123 125' },
      })

      const optionTextsWithLetters = Array.from(
        document.querySelectorAll('li.dnb-drawer-list__option')
      ).map((node) => node.textContent)

      expect(optionTextsWithLetters).toEqual(
        expect.arrayContaining(['Ingen alternativer'])
      )

      expectDeprecationWarning(log, 'searchNumbers')
      expectDeprecationWarning(log, 'searchMatch')

      log.mockRestore()
    })
  })

  it('should update aria-live with results', async () => {
    render(
      <Autocomplete data={mockData} showSubmitButton {...mockProps} />
    )

    const inputElement = document.querySelector('.dnb-input__input')

    toggle()

    fireEvent.focus(inputElement)
    fireEvent.change(inputElement, {
      target: { value: 'bb' },
    })

    await waitFor(() => {
      const nodes = document.querySelectorAll('.dnb-sr-only')
      expect(nodes[nodes.length - 1].textContent).toBe('1 alternativer')
    })
    expect(
      document.querySelectorAll('li.dnb-drawer-list__option')[0]
        .textContent
    ).toBe(mockData[1])

    fireEvent.change(inputElement, {
      target: { value: 'cc' },
    })

    const content = (mockData[2] as DrawerListDataArrayObject).content

    await waitFor(() => {
      const nodes1 = document.querySelectorAll('.dnb-sr-only')
      expect(nodes1[nodes1.length - 1].textContent).toBe('2 alternativer')
    })
    expect(
      document.querySelectorAll('li.dnb-drawer-list__option')[0]
        .textContent
    ).toBe((content as string[]).join(''))

    fireEvent.change(inputElement, {
      target: { value: 'c' },
    })

    await waitFor(() => {
      const nodes2 = document.querySelectorAll('.dnb-sr-only')
      expect(nodes2[nodes2.length - 1].textContent).toBe('3 alternativer')
    })
    expect(
      document.querySelectorAll('li.dnb-drawer-list__option')[0]
        .textContent
    ).toBe((content as string[]).join(''))

    fireEvent.change(inputElement, {
      target: { value: 'invalid' },
    })

    await waitFor(() => {
      const nodes3 = document.querySelectorAll('.dnb-sr-only')
      expect(nodes3[nodes3.length - 1].textContent).toBe(
        'Ingen alternativer'
      )
    })
    expect(
      document.querySelectorAll('li.dnb-drawer-list__option')[0]
        .textContent
    ).toBe('Ingen alternativer')
  })

  it('will prefer searchContent over content', () => {
    const mockData = [
      { content: 'item aa', searchContent: ['AA c'] },
      { content: 'item bb', searchContent: ['BB cc zethx'] },
      { content: 'item cc', searchContent: ['CC', 'cc'] },
      { content: 'item cc second', searchContent: ['CC', 'cc', 'more'] },
    ]

    render(
      <Autocomplete data={mockData} showSubmitButton {...mockProps} />
    )

    toggle()

    fireEvent.change(document.querySelector('.dnb-input__input'), {
      target: { value: 'bb' },
    })
    expect(
      document.querySelectorAll('li.dnb-drawer-list__option')[0].outerHTML
    ).toBe(
      '<li class="first-item first-of-type dnb-drawer-list__option dnb-drawer-list__option--focus" role="option" tabindex="-1" aria-selected="false" aria-current="true" data-item="1" id="option-autocomplete-id-1"><span class="dnb-drawer-list__option__inner"><span class="dnb-drawer-list__option__item"><span>item <span class="dnb-drawer-list__option__item--highlight">bb</span></span></span></span></li>'
    )

    // More distinct matches outrank the first-word bonus
    fireEvent.change(document.querySelector('.dnb-input__input'), {
      target: { value: 'cc bb' },
    })
    expect(
      document.querySelectorAll('li.dnb-drawer-list__option')[0].outerHTML
    ).toBe(
      '<li class="first-item first-of-type dnb-drawer-list__option dnb-drawer-list__option--focus" role="option" tabindex="-1" aria-selected="false" aria-current="true" data-item="1" id="option-autocomplete-id-1"><span class="dnb-drawer-list__option__inner"><span class="dnb-drawer-list__option__item"><span>item <span class="dnb-drawer-list__option__item--highlight">bb</span></span></span></span></li>'
    )

    // Second result direction
    fireEvent.change(document.querySelector('.dnb-input__input'), {
      target: { value: 'bb cc' },
    })
    expect(
      document.querySelectorAll('li.dnb-drawer-list__option')[0].outerHTML
    ).toBe(
      '<li class="first-item first-of-type dnb-drawer-list__option dnb-drawer-list__option--focus" role="option" tabindex="-1" aria-selected="false" aria-current="true" data-item="1" id="option-autocomplete-id-1"><span class="dnb-drawer-list__option__inner"><span class="dnb-drawer-list__option__item"><span>item <span class="dnb-drawer-list__option__item--highlight">bb</span></span></span></span></li>'
    )

    // With three matches, we prioritize the second one to be on the first place
    fireEvent.change(document.querySelector('.dnb-input__input'), {
      target: { value: 'cc bb more' },
    })
    expect(
      document.querySelectorAll('li.dnb-drawer-list__option')[0].outerHTML
    ).toBe(
      '<li class="first-item first-of-type dnb-drawer-list__option" role="option" tabindex="-1" aria-selected="false" data-item="3" id="option-autocomplete-id-3"><span class="dnb-drawer-list__option__inner"><span class="dnb-drawer-list__option__item"><span>item <span class="dnb-drawer-list__option__item--highlight">cc</span> second</span></span></span></li>'
    )

    // Do not find item, as there is defined a searchContent
    fireEvent.change(document.querySelector('.dnb-input__input'), {
      target: { value: 'item' },
    })
    expect(
      document.querySelectorAll('li.dnb-drawer-list__option')[0]
        .textContent
    ).toBe('Ingen alternativer')
  })

  it.each([
    {
      data: [
        [
          'Second option',
          <a key="legacy-link" href="#legacy">
            Nested link
          </a>,
        ],
      ],
      expected: 'Second option Nested link',
    },
    {
      data: [
        {
          content: ['Sparekonto', '2000 12 34567'],
          suffixValue: (
            <NumberFormat.Currency srLabel="Balance:">
              {12345678}
            </NumberFormat.Currency>
          ),
        },
      ],
      expected: 'Sparekonto 2000 12 34567 Balance: 12 345 678,00 kroner',
    },
    {
      data: [
        [
          'Sparekonto',
          <NumberFormat.Currency key="amount" value={1234} />,
        ],
      ],
      expected: 'Sparekonto 1234,00 kroner',
    },
  ])(
    'announces rendered option content as plain text for VoiceOver: $expected',
    async ({ data, expected }) => {
      const isMac = helpers.IS_MAC
      Object.defineProperty(helpers, 'IS_MAC', { value: true })

      try {
        render(
          <Autocomplete {...mockProps} showSubmitButton data={data} />
        )
        toggle()
        await act(async () => {
          keyDownOnInput('ArrowDown')
        })

        const announcement = document.querySelector(
          '.dnb-aria-live[aria-live="assertive"]:not([hidden])'
        )
        await waitFor(() => {
          expect(announcement).toHaveTextContent(expected)
        })
        expect(announcement.querySelector('a, button, input')).toBeNull()

        act(() => {
          dispatchKeyDown('Enter')
        })
        await waitFor(() => {
          expect(announcement).toHaveTextContent(`Valgt: ${expected}`)
        })
      } finally {
        Object.defineProperty(helpers, 'IS_MAC', { value: isMac })
      }
    }
  )

  it('announces the kept selection and later controlled changes while closed', async () => {
    const isMac = helpers.IS_MAC
    Object.defineProperty(helpers, 'IS_MAC', { value: true })

    try {
      const { rerender } = render(
        <Autocomplete {...mockProps} data={mockData} value={0} />
      )
      const input = document.querySelector('input')
      fireEvent.focus(input)
      keyDownOnInput('ArrowDown')
      keyDownOnInput('ArrowDown')

      const announcement = document.querySelector(
        '.dnb-aria-live[aria-live="assertive"]:not([hidden])'
      )
      await waitFor(() => {
        expect(announcement).toHaveTextContent('BB cc zethx')
      })

      keyDownOnInput('Tab')
      fireEvent.blur(input)

      expect(input).toHaveValue('AA c')
      await waitFor(() => {
        expect(announcement).toHaveTextContent('Valgt: AA c')
      })

      rerender(<Autocomplete {...mockProps} data={mockData} value={2} />)

      expect(input).toHaveValue('CC cc')
      expect(
        document.querySelector('.dnb-autocomplete--open')
      ).not.toBeInTheDocument()
      await waitFor(() => {
        expect(announcement).toHaveTextContent('Valgt: CC cc')
      })
    } finally {
      Object.defineProperty(helpers, 'IS_MAC', { value: isMac })
    }
  })

  it('announces the option selected by pointer for VoiceOver', async () => {
    const isMac = helpers.IS_MAC
    Object.defineProperty(helpers, 'IS_MAC', { value: true })

    try {
      render(
        <Autocomplete {...mockProps} showSubmitButton data={mockData} />
      )
      toggle()
      await act(async () => {
        keyDownOnInput('ArrowDown')
      })

      fireEvent.click(document.querySelectorAll('[role="option"]')[2])

      await waitFor(() => {
        expect(
          document.querySelector(
            '.dnb-aria-live[aria-live="assertive"]:not([hidden])'
          )
        ).toHaveTextContent('Valgt: CC cc')
      })
    } finally {
      Object.defineProperty(helpers, 'IS_MAC', { value: isMac })
    }
  })

  it('should update aria-live (for VoiceOver support) with selected item', async () => {
    Object.defineProperty(helpers, 'IS_MAC', {
      value: true,
    })

    render(
      <Autocomplete data={mockData} showSubmitButton {...mockProps} />
    )

    toggle()

    // Wait for autocomplete to open and AriaLive elements to be rendered
    await waitFor(() => {
      expect(
        document.querySelector('.dnb-autocomplete--open')
      ).toBeInTheDocument()
    })

    // There are two AriaLive elements - find the one that's not hidden (VoiceOver active item)
    // The VoiceOver aria-live has aria-live="assertive" and priority="high"
    const getVoiceOverAriaLive = () => {
      const allAriaLive = document.querySelectorAll(
        '.dnb-aria-live[aria-live="assertive"]'
      )
      // When IS_MAC is true, the VoiceOver aria-live should not be hidden
      return Array.from(allAriaLive).find(
        (el) => !el.hasAttribute('hidden')
      ) as HTMLElement
    }

    // Initially, AriaLive should be empty
    await waitFor(() => {
      const ariaLive = getVoiceOverAriaLive()
      expect(ariaLive).toBeInTheDocument()
      expect(ariaLive?.textContent || '').toBe('')
    })

    // simulate changes - press down arrow to select first item
    await act(async () => {
      keyDownOnInput('ArrowDown')
    })

    // Wait for activeItem to be set in drawerList context
    await waitFor(() => {
      const input = document.querySelector('.dnb-input__input')
      expect(input).toHaveAttribute(
        'aria-activedescendant',
        'option-autocomplete-id-0'
      )
    })

    // Wait for component to re-render with new activeItem and aria-live to update
    // The useAriaLive hook uses setTimeout even with delay=0 in test mode
    await waitFor(
      () => {
        const ariaLive = getVoiceOverAriaLive()
        const textContent = ariaLive?.textContent?.trim() || ''
        expect(textContent).toBe('AA c')
      },
      { timeout: 3000 }
    )

    // simulate changes
    await act(async () => {
      keyDownOnInput('ArrowDown')
    })

    // Wait for activeItem to be set in drawerList context
    await waitFor(() => {
      const input = document.querySelector('.dnb-input__input')
      expect(input).toHaveAttribute(
        'aria-activedescendant',
        'option-autocomplete-id-1'
      )
    })

    // Wait for component to re-render with new activeItem and aria-live to update
    await waitFor(
      () => {
        const ariaLive = getVoiceOverAriaLive()
        expect(ariaLive?.textContent).toBe('BB cc zethx')
      },
      { timeout: 3000 }
    )

    // simulate changes
    await act(async () => {
      keyDownOnInput('ArrowDown')
    })

    // Wait for activeItem to be set in drawerList context
    await waitFor(() => {
      const input = document.querySelector('.dnb-input__input')
      expect(input).toHaveAttribute(
        'aria-activedescendant',
        'option-autocomplete-id-2'
      )
    })

    // Wait for component to re-render with new activeItem and aria-live to update
    await waitFor(
      () => {
        const ariaLive = getVoiceOverAriaLive()
        expect(ariaLive?.textContent).toBe('CC cc')
      },
      { timeout: 3000 }
    )

    act(() => {
      dispatchKeyDown('Enter')
    })

    await waitFor(
      () => {
        const ariaLive = getVoiceOverAriaLive()
        expect(ariaLive?.textContent).toBe('Valgt: CC cc')
      },
      { timeout: 2000 }
    )

    // simulate changes
    toggle()
    act(() => {
      keyDownOnInput('ArrowUp')
    })

    await waitFor(
      () => {
        const ariaLive = getVoiceOverAriaLive()
        expect(ariaLive?.textContent).toBe('BB cc zethx')
      },
      { timeout: 2000 }
    )

    Object.defineProperty(helpers, 'IS_MAC', {
      value: false,
    })

    // simulate changes
    act(() => {
      keyDownOnInput('ArrowUp')
    })

    // When IS_MAC is false, the VoiceOver AriaLive is hidden, so check the count one
    const countAriaLive = Array.from(
      document.querySelectorAll('.dnb-aria-live')
    ).find((el) => el.hasAttribute('hidden')) as HTMLElement
    expect(countAriaLive?.textContent || '').toBe('')
  })

  it('should track canRenderAria state for accessibility announcements', async () => {
    render(
      <Autocomplete data={mockData} showSubmitButton {...mockProps} />
    )

    // Initially closed - canRenderAria should be false
    const autocompleteElement = document.querySelector('.dnb-autocomplete')
    expect(autocompleteElement.classList).not.toContain(
      'dnb-autocomplete--open'
    )

    // Open the autocomplete
    fireEvent.mouseDown(document.querySelector('.dnb-input__input'))

    await waitFor(() => {
      expect(autocompleteElement.classList).toContain(
        'dnb-autocomplete--open'
      )
    })

    // Make a selection to close the autocomplete
    fireEvent.click(
      document.querySelectorAll('li.dnb-drawer-list__option')[0]
    )

    await waitFor(() => {
      expect(autocompleteElement.classList).not.toContain(
        'dnb-autocomplete--open'
      )
    })

    // Check that aria-live elements are present (indicating wasOpen is true)
    // This tests that the component remembers it was open for accessibility
    const ariaLiveElements = document.querySelectorAll('.dnb-aria-live')
    expect(ariaLiveElements.length).toBeGreaterThan(0)
  })

  it('can be used with regex chars', () => {
    const mockData = [
      'AA aa',
      'BB * bb',
      'CC + cc',
      'DD - dd',
      'EE / ee',
      'FF \\ ff',
    ]

    render(
      <Autocomplete data={mockData} showSubmitButton {...mockProps} />
    )

    toggle()

    fireEvent.change(document.querySelector('.dnb-input__input'), {
      target: { value: '*+-/\\' },
    })
    expect(
      document.querySelectorAll('li.dnb-drawer-list__option')[0]
        .textContent
    ).toBe('Ingen alternativer')

    fireEvent.change(document.querySelector('.dnb-input__input'), {
      target: { value: 'aa' },
    })
    expect(
      document.querySelectorAll('li.dnb-drawer-list__option')[0]
        .textContent
    ).toBe(mockData[0])

    fireEvent.change(document.querySelector('.dnb-input__input'), {
      target: { value: 'bb *' },
    })
    expect(
      document.querySelectorAll('li.dnb-drawer-list__option')[0]
        .textContent
    ).toBe(mockData[1])

    fireEvent.change(document.querySelector('.dnb-input__input'), {
      target: { value: 'cc +' },
    })
    expect(
      document.querySelectorAll('li.dnb-drawer-list__option')[0]
        .textContent
    ).toBe(mockData[2])

    fireEvent.change(document.querySelector('.dnb-input__input'), {
      target: { value: 'dd -' },
    })
    expect(
      document.querySelectorAll('li.dnb-drawer-list__option')[0]
        .textContent
    ).toBe(mockData[3])

    fireEvent.change(document.querySelector('.dnb-input__input'), {
      target: { value: 'ee /' },
    })
    expect(
      document.querySelectorAll('li.dnb-drawer-list__option')[0]
        .textContent
    ).toBe(mockData[4])

    fireEvent.change(document.querySelector('.dnb-input__input'), {
      target: { value: 'ff \\' },
    })
    expect(
      document.querySelectorAll('li.dnb-drawer-list__option')[0]
        .textContent
    ).toBe(mockData[5])
  })

  // @deprecated - Test for deprecated `searchNumbers` prop.
  it('has correct options when using searchNumbers', () => {
    const log = spyOnEufemiaWarn()

    const mockData = [
      formatBankAccountNumber(20001234567),
      formatBankAccountNumber(22233344425),
      formatCurrency(1234.5),
      formatPhoneNumber('+47116000'),
    ] as DrawerListData

    render(
      <Autocomplete
        data={mockData}
        searchNumbers
        showSubmitButton
        {...mockProps}
      />
    )

    toggle()

    fireEvent.change(document.querySelector('.dnb-input__input'), {
      target: { value: '222333.444' },
    })
    expect(
      document.querySelectorAll('li.dnb-drawer-list__option')[0]
        .textContent
    ).toBe(mockData[1])
    expect(
      document.querySelectorAll('li.dnb-drawer-list__option')[0].outerHTML
    ).toBe(
      /* html */ `<li class="first-item first-of-type dnb-drawer-list__option dnb-drawer-list__option--focus" role="option" tabindex="-1" aria-selected="false" aria-current="true" data-item="1" id="option-autocomplete-id-1"><span class="dnb-drawer-list__option__inner"><span class="dnb-drawer-list__option__item"><span>2223 33 44425</span></span></span></li>`
    )

    fireEvent.change(document.querySelector('.dnb-input__input'), {
      target: { value: '222333 444' },
    })
    expect(
      document.querySelectorAll('li.dnb-drawer-list__option')[0]
        .textContent
    ).toBe(mockData[1])

    fireEvent.change(document.querySelector('.dnb-input__input'), {
      target: { value: '1234' },
    })
    expect(
      document.querySelectorAll('li.dnb-drawer-list__option')[0]
        .textContent
    ).toBe(mockData[0])
    expect(
      document.querySelectorAll('li.dnb-drawer-list__option')[1]
        .textContent
    ).toBe(mockData[2])

    fireEvent.change(document.querySelector('.dnb-input__input'), {
      target: { value: '00' },
    })
    expect(
      document.querySelectorAll('li.dnb-drawer-list__option')[0]
        .textContent
    ).toBe(mockData[0])
    expect(
      document.querySelectorAll('li.dnb-drawer-list__option')[1]
        .textContent
    ).toBe(mockData[3])

    expectDeprecationWarning(log, 'searchNumbers')

    log.mockRestore()
  })

  // @deprecated - Test for deprecated `searchNumbers` prop.
  it('matches last digits when using searchNumbers', () => {
    const log = spyOnEufemiaWarn()

    const mockData = [
      '2111 11 34567',
      '2222 22 42567',
      '2333 33 44425',
    ] as DrawerListData

    render(
      <Autocomplete
        data={mockData}
        searchNumbers
        showSubmitButton
        {...mockProps}
      />
    )

    toggle()

    fireEvent.change(document.querySelector('.dnb-input__input'), {
      target: { value: '25' },
    })
    expect(
      document.querySelectorAll('li.dnb-drawer-list__option')
    ).toHaveLength(3)
    expect(
      document.querySelectorAll('li.dnb-drawer-list__option')[0]
        .textContent
    ).toBe(mockData[1])
    expect(
      document.querySelectorAll('li.dnb-drawer-list__option')[1]
        .textContent
    ).toBe(mockData[2])
    expect(
      document.querySelectorAll('li.dnb-drawer-list__option')[2]
        .textContent
    ).toContain('Vis alt')

    expectDeprecationWarning(log, 'searchNumbers')

    log.mockRestore()
  })

  // @deprecated - Test for deprecated `searchNumbers` prop.
  it('should narrow down when numbers with whitespace are given and searchNumbers is used', () => {
    const log = spyOnEufemiaWarn()

    const mockData = [
      '2111 11 34567',
      '2222 22 42567',
      '2333 33 44425',
    ] as DrawerListData

    render(
      <Autocomplete
        data={mockData}
        searchNumbers
        showSubmitButton
        {...mockProps}
      />
    )

    toggle()

    fireEvent.change(document.querySelector('.dnb-input__input'), {
      target: { value: '25 44' },
    })
    expect(
      document.querySelectorAll('li.dnb-drawer-list__option')
    ).toHaveLength(2)
    expect(
      document.querySelectorAll('li.dnb-drawer-list__option')[0]
        .textContent
    ).toBe(mockData[2])
    expect(
      document.querySelectorAll('li.dnb-drawer-list__option')[1]
        .textContent
    ).toContain('Vis alt')

    expectDeprecationWarning(log, 'searchNumbers')

    log.mockRestore()
  })

  it('does not crash when showing all after searching a full number with whitespace', () => {
    const mockData = [
      formatBankAccountNumber(20001234567),
      formatBankAccountNumber(22233344425),
      formatCurrency(1234.5),
      formatPhoneNumber('+47116000'),
    ] as DrawerListData

    render(
      <Autocomplete
        data={mockData}
        search={{ numbers: true }}
        showSubmitButton
        {...mockProps}
      />
    )

    toggle()

    fireEvent.change(document.querySelector('.dnb-input__input'), {
      target: { value: '2000 12 34567' },
    })

    expect(
      document.querySelectorAll('li.dnb-drawer-list__option')
    ).toHaveLength(2)

    fireEvent.click(
      document.querySelector('li.dnb-autocomplete__show-all')
    )

    expect(
      document.querySelectorAll(
        'li.dnb-drawer-list__option:not(.dnb-autocomplete__show-all)'
      )
    ).toHaveLength(4)
  })

  it('omits the show all item when showAll is false', async () => {
    render(
      <Autocomplete
        data={['AA', 'AB', 'BB']}
        showAll={false}
        {...mockProps}
      />
    )

    await userEvent.type(document.querySelector('.dnb-input__input'), 'A')

    expect(
      document.querySelectorAll('li.dnb-drawer-list__option')
    ).toHaveLength(2)
    expect(
      document.querySelector('li.dnb-autocomplete__show-all')
    ).toBeNull()
  })

  it('does not crash with filter disabled when searching a full number with whitespace', () => {
    const mockData = [
      formatBankAccountNumber(20001234567),
      formatBankAccountNumber(22233344425),
      formatCurrency(1234.5),
      formatPhoneNumber('+47116000'),
    ] as DrawerListData

    render(
      <Autocomplete
        data={mockData}
        search={{ numbers: true, filter: false }}
        showSubmitButton
        {...mockProps}
      />
    )

    toggle()

    fireEvent.change(document.querySelector('.dnb-input__input'), {
      target: { value: '2000 12 34567' },
    })

    expect(
      document.querySelectorAll(
        'li.dnb-drawer-list__option:not(.dnb-autocomplete__show-all)'
      )
    ).toHaveLength(4)
  })

  it('does not crash when showing all with nested content after searching a full number with whitespace', () => {
    const mockData = [
      {
        selectedKey: 'a',
        content: <span>{formatBankAccountNumber(20001234567)}</span>,
      },
      {
        selectedKey: 'b',
        content: <span>{formatBankAccountNumber(22233344425)}</span>,
      },
    ] as DrawerListData

    render(
      <Autocomplete
        data={mockData}
        search={{ numbers: true }}
        showSubmitButton
        {...mockProps}
      />
    )

    toggle()

    fireEvent.change(document.querySelector('.dnb-input__input'), {
      target: { value: '2000 12 34567' },
    })

    expect(
      document.querySelectorAll('li.dnb-drawer-list__option')
    ).toHaveLength(2)

    fireEvent.click(
      document.querySelector('li.dnb-autocomplete__show-all')
    )

    expect(
      document.querySelectorAll(
        'li.dnb-drawer-list__option:not(.dnb-autocomplete__show-all)'
      )
    ).toHaveLength(2)
  })

  // @deprecated - Test for deprecated `searchNumbers` prop.
  it('has correct options when using searchNumbers, and searching with æøå', () => {
    const log = spyOnEufemiaWarn()

    const mockData = [
      ['Åge Ørn Ærlig', formatNumber('12345678901')],
      ["Andrè Ørjåsæter O'Neill", formatNumber('12345678901')],
    ] as DrawerListData

    render(
      <Autocomplete
        data={mockData}
        searchNumbers
        showSubmitButton
        {...mockProps}
      />
    )

    toggle()

    fireEvent.change(document.querySelector('.dnb-input__input'), {
      target: { value: 'Åge Ørn Ærlig' },
    })
    expect(
      document.querySelectorAll('li.dnb-drawer-list__option')[0]
        .textContent
    ).toBe('Åge Ørn Ærlig12 345 678 901')

    fireEvent.change(document.querySelector('.dnb-input__input'), {
      target: { value: "Andrè Ørjåsæter O'Neill" },
    })
    expect(
      document.querySelectorAll('li.dnb-drawer-list__option')[0]
        .textContent
    ).toBe("Andrè Ørjåsæter O'Neill12 345 678 901")

    expectDeprecationWarning(log, 'searchNumbers')

    log.mockRestore()
  })

  it('has correct options after filter and key interaction', () => {
    render(
      <Autocomplete data={mockData} showSubmitButton {...mockProps} />
    )

    const inputElement = document.querySelector('.dnb-input__input')
    const optionElements = () =>
      document.querySelectorAll('li.dnb-drawer-list__option')

    // check "cc"
    fireEvent.focus(inputElement)
    fireEvent.change(inputElement, {
      target: { value: 'cc' },
    })
    const content = (mockData[2] as DrawerListDataArrayObject).content
    expect(optionElements()[0].textContent).toBe(
      (content as string[]).join('')
    )
    expect(
      document.querySelectorAll(
        'li.dnb-drawer-list__option:not(.dnb-autocomplete__show-all)'
      ).length
    ).toBe(2)
    expect(
      document.querySelector('li.dnb-drawer-list__option--focus')
    ).not.toBeInTheDocument()

    // then simulate changes
    keyDownOnInput('ArrowDown')

    expect(optionElements()[0].classList).toContain(
      'dnb-drawer-list__option--focus'
    )

    // then simulate changes
    keyDownOnInput('ArrowDown')

    expect(optionElements()[1].classList).toContain(
      'dnb-drawer-list__option--focus'
    )
    expect(
      document
        .querySelectorAll('li.dnb-drawer-list__option')[1]
        .getAttribute('id')
    ).toBe(
      document
        .querySelector('.dnb-input__input')
        .getAttribute('aria-activedescendant')
    )

    // check "cc bb"
    fireEvent.change(inputElement, {
      target: { value: 'cc bb' },
    })
    expect(
      document.querySelectorAll(
        'li.dnb-drawer-list__option:not(.dnb-autocomplete__show-all)'
      ).length
    ).toBe(2)
    expect(
      document.querySelector('li.dnb-autocomplete__show-all').textContent
    ).toBe('Vis alt')
    expect(optionElements().length).toBe(3)
    expect(
      document
        .querySelectorAll('li.dnb-drawer-list__option')[0]
        .getAttribute('aria-current')
    ).toBe('true')

    let elem = optionElements()[0]
    expect(elem.textContent).toBe(mockData[1])
    expect(elem.getAttribute('aria-current')).toBe('true')

    // remove selection and reset the order and open again
    // aria-current should remain on the same item
    keyDownOnInput('Escape')
    toggle()

    elem = optionElements()[0]
    expect(elem.textContent).toBe(mockData[1])
    expect(elem.getAttribute('aria-current')).toBe('true')
  })

  // @deprecated - Tests for deprecated `disableFilter` prop.
  // These should be removed when the deprecated prop is removed.
  describe('disableFilter', () => {
    it('has correct options after filter if filter is disabled', () => {
      const log = spyOnEufemiaWarn()

      render(
        <Autocomplete
          disableFilter
          data={mockData}
          showSubmitButton
          {...mockProps}
        />
      )

      toggle()

      fireEvent.change(document.querySelector('.dnb-input__input'), {
        target: { value: 'aa' },
      })
      expect(
        document.querySelectorAll(
          'li.dnb-drawer-list__option:not(.dnb-autocomplete__show-all)'
        ).length
      ).toBe(3)

      expectDeprecationWarning(log, 'disableFilter')

      log.mockRestore()
    })

    it('should still highlight when disabled', () => {
      const log = spyOnEufemiaWarn()

      render(
        <Autocomplete
          disableFilter
          data={mockData}
          showSubmitButton
          {...mockProps}
        />
      )

      toggle()

      fireEvent.change(document.querySelector('.dnb-input__input'), {
        target: { value: 'c' },
      })
      expect(
        document.querySelectorAll(
          'li.dnb-drawer-list__option:not(.dnb-autocomplete__show-all)'
        ).length
      ).toBe(3)

      expect(
        document.querySelectorAll(
          'li.dnb-drawer-list__option:not(.dnb-autocomplete__show-all)'
        )[0].innerHTML
      ).toBe(
        '<span class="dnb-drawer-list__option__inner"><span class="dnb-drawer-list__option__item"><span>AA <span class="dnb-drawer-list__option__item--highlight">c</span></span></span></span>'
      )
      expect(
        document.querySelectorAll(
          'li.dnb-drawer-list__option:not(.dnb-autocomplete__show-all)'
        )[1].innerHTML
      ).toBe(
        '<span class="dnb-drawer-list__option__inner"><span class="dnb-drawer-list__option__item"><span>BB <span class="dnb-drawer-list__option__item--highlight">cc</span> zethx</span></span></span>'
      )
      expect(
        document.querySelectorAll(
          'li.dnb-drawer-list__option:not(.dnb-autocomplete__show-all)'
        )[2].innerHTML
      ).toBe(
        '<span class="dnb-drawer-list__option__inner"><span class="dnb-drawer-list__option__item item-nr-1"><span><span class="dnb-drawer-list__option__item--highlight">CC</span></span></span><span class="dnb-drawer-list__option__item item-nr-2"><span><span class="dnb-drawer-list__option__item--highlight">cc</span></span></span></span>'
      )

      expectDeprecationWarning(log, 'disableFilter')

      log.mockRestore()
    })
  })

  describe('search config', () => {
    describe('search.filter', () => {
      it('filters by the whole phrase and keeps highlighting and Show all', () => {
        render(
          <Autocomplete
            {...mockProps}
            data={[
              'DNB Global',
              'DNB Teknologi A',
              'DNB Global Teknologi',
            ]}
            search={{ filter: Autocomplete.matchPhrase }}
            showSubmitButton
          />
        )

        toggle()
        fireEvent.change(document.querySelector('input'), {
          target: { value: 'dnb tek' },
        })

        const options = () =>
          document.querySelectorAll(
            'li.dnb-drawer-list__option:not(.dnb-autocomplete__show-all)'
          )
        expect(options()).toHaveLength(1)
        expect(options()[0].textContent).toBe('DNB Teknologi A')
        expect(
          document.querySelectorAll(
            '.dnb-drawer-list__option__item--highlight'
          )
        ).toHaveLength(2)

        fireEvent.click(
          document.querySelector('.dnb-autocomplete__show-all')
        )
        expect(options()).toHaveLength(3)
      })

      it('matches inside searchContent in the original order when reorder is false', () => {
        render(
          <Autocomplete
            {...mockProps}
            data={[
              { content: 'First', searchContent: 'DNBGlobal' },
              { content: 'Second', searchContent: 'Global' },
              { content: 'Global', searchContent: 'Norden' },
            ]}
            search={{ filter: Autocomplete.matchPhrase, reorder: false }}
            showSubmitButton
            showAll={false}
          />
        )

        toggle()
        fireEvent.change(document.querySelector('input'), {
          target: { value: 'global' },
        })

        const options = document.querySelectorAll(
          'li.dnb-drawer-list__option'
        )
        expect(
          Array.from(options, (option) => option.textContent)
        ).toEqual(['First', 'Second'])
      })

      it('lets a custom filter accept and reject options independently of word matches', () => {
        render(
          <Autocomplete
            {...mockProps}
            data={[
              { content: '123 456', selectedKey: 'other' },
              { content: 'Technology', selectedKey: '123 456' },
            ]}
            search={{
              numbers: true,
              filter: (_text, value, item) => item.selectedKey === value,
            }}
            showSubmitButton
          />
        )

        toggle()
        const input = document.querySelector('input')
        fireEvent.change(input, { target: { value: '123 456' } })
        expect(
          document.querySelector('li.dnb-drawer-list__option').textContent
        ).toBe('Technology')

        fireEvent.change(input, { target: { value: 'Technology' } })
        expect(
          document.querySelector('.dnb-autocomplete__no-options')
        ).toBeInTheDocument()
      })

      it('does not filter options when search.filter is false', () => {
        render(
          <Autocomplete
            search={{ filter: false }}
            data={mockData}
            showSubmitButton
            {...mockProps}
          />
        )

        toggle()

        fireEvent.change(document.querySelector('.dnb-input__input'), {
          target: { value: 'aa' },
        })
        expect(
          document.querySelectorAll(
            'li.dnb-drawer-list__option:not(.dnb-autocomplete__show-all)'
          ).length
        ).toBe(3)
      })

      it('should still highlight when filter is false', () => {
        render(
          <Autocomplete
            search={{ filter: false }}
            data={mockData}
            showSubmitButton
            {...mockProps}
          />
        )

        toggle()

        fireEvent.change(document.querySelector('.dnb-input__input'), {
          target: { value: 'c' },
        })
        expect(
          document.querySelectorAll(
            'li.dnb-drawer-list__option:not(.dnb-autocomplete__show-all)'
          ).length
        ).toBe(3)

        expect(
          document.querySelectorAll(
            'li.dnb-drawer-list__option:not(.dnb-autocomplete__show-all)'
          )[0].innerHTML
        ).toBe(
          '<span class="dnb-drawer-list__option__inner"><span class="dnb-drawer-list__option__item"><span>AA <span class="dnb-drawer-list__option__item--highlight">c</span></span></span></span>'
        )
      })
    })

    describe('search.highlight', () => {
      it('has no highlighted value when search.highlight is false', () => {
        render(
          <Autocomplete
            mode="async"
            search={{ highlight: false }}
            data={mockData}
            showSubmitButton
            {...mockProps}
          />
        )

        toggle()

        const result = document
          .querySelectorAll('li.dnb-drawer-list__option')[0]
          .querySelector('.dnb-drawer-list__option__inner').outerHTML

        fireEvent.change(document.querySelector('.dnb-input__input'), {
          target: { value: 'aa' },
        })

        expect(
          document
            .querySelectorAll('li.dnb-drawer-list__option')[0]
            .querySelector('.dnb-drawer-list__option__inner').outerHTML
        ).toBe(result)
      })

      it('has no highlighted value after the input is clicked again', async () => {
        render(
          <>
            <Autocomplete
              search={{ highlight: false }}
              data={mockData}
              {...mockProps}
            />
            <button id="outside">Outside</button>
          </>
        )

        const input = document.querySelector('input')

        await userEvent.click(input)
        await userEvent.type(input, 'cc')
        await userEvent.click(document.querySelector('#outside'))
        await userEvent.click(input)
        await userEvent.clear(input)
        await userEvent.type(input, 'cc')

        expect(
          document.querySelectorAll('li.dnb-drawer-list__option').length
        ).toBeGreaterThan(0)
        expect(
          document.querySelectorAll(
            '.dnb-drawer-list__option__item--highlight'
          )
        ).toHaveLength(0)
      })
    })

    describe('search.reorder', () => {
      it('does not reorder results when search.reorder is false', () => {
        const data = ['ccc', 'aaa bbb', 'bbb aaa ccc']

        render(
          <Autocomplete
            search={{ reorder: false }}
            data={data}
            showSubmitButton
            {...mockProps}
          />
        )

        toggle()

        fireEvent.change(document.querySelector('.dnb-input__input'), {
          target: { value: 'aaa' },
        })

        const options = document.querySelectorAll(
          'li.dnb-drawer-list__option'
        )
        // Order should be preserved (not reordered by relevance)
        expect(options[0].textContent).toBe('aaa bbb')
        expect(options[1].textContent).toBe('bbb aaa ccc')
      })
    })

    it('updates filter and reorder when search config changes', () => {
      const data = ['bbb aaa ccc', 'aaa bbb', 'ccc']
      const { rerender } = render(
        <Autocomplete
          search={{ filter: false, reorder: false }}
          data={data}
          showSubmitButton
          {...mockProps}
        />
      )

      toggle()

      fireEvent.change(document.querySelector('.dnb-input__input'), {
        target: { value: 'a' },
      })

      expect(
        Array.from(
          document.querySelectorAll(
            'li.dnb-drawer-list__option:not(.dnb-autocomplete__show-all)'
          )
        ).map((option) => option.textContent)
      ).toEqual(data)

      rerender(
        <Autocomplete
          search={{ filter: true, reorder: true }}
          data={data}
          showSubmitButton
          {...mockProps}
        />
      )

      fireEvent.change(document.querySelector('.dnb-input__input'), {
        target: { value: 'aaa' },
      })

      expect(
        Array.from(
          document.querySelectorAll(
            'li.dnb-drawer-list__option:not(.dnb-autocomplete__show-all)'
          )
        ).map((option) => option.textContent)
      ).toEqual(['aaa bbb', 'bbb aaa ccc'])
    })

    describe('search.numbers', () => {
      it('filters numbers when search.numbers is true', () => {
        const numberData = [
          formatBankAccountNumber(20001234567),
          formatBankAccountNumber(22233344425),
        ] as DrawerListData

        render(
          <Autocomplete
            data={numberData}
            search={{ numbers: true }}
            showSubmitButton
            {...mockProps}
          />
        )

        toggle()

        fireEvent.change(document.querySelector('.dnb-input__input'), {
          target: { value: '222333.444' },
        })
        expect(
          document.querySelectorAll('li.dnb-drawer-list__option')[0]
            .textContent
        ).toBe(numberData[1])
      })
    })

    describe('search.matchInsideWordsFrom', () => {
      it('searches inside words when search.matchInsideWordsFrom is 1', () => {
        render(
          <Autocomplete
            data={mockData}
            search={{ matchInsideWordsFrom: 1 }}
            showSubmitButton
            {...mockProps}
          />
        )

        toggle()

        fireEvent.change(document.querySelector('.dnb-input__input'), {
          target: { value: 'ethx' },
        })
        expect(
          document.querySelectorAll('li.dnb-drawer-list__option')[0]
            .textContent
        ).toBe(mockData[1])
      })
    })

    describe('search.match', () => {
      it('filters by starts-with when search.match is starts-with', () => {
        const data = ['Back to the Future', 'The Godfather', 'The Matrix']

        render(
          <Autocomplete
            data={data}
            search={{ match: 'starts-with' }}
            showSubmitButton
            {...mockProps}
          />
        )

        toggle()

        fireEvent.change(document.querySelector('.dnb-input__input'), {
          target: { value: 'The' },
        })

        const optionTexts = Array.from(
          document.querySelectorAll('li.dnb-drawer-list__option')
        ).map((node) => node.textContent)

        expect(optionTexts).toEqual(
          expect.arrayContaining(['The Godfather', 'The Matrix'])
        )
        expect(optionTexts).not.toEqual(
          expect.arrayContaining(['Back to the Future'])
        )
      })
    })

    it('search config takes precedence over deprecated props', () => {
      const log = spyOnEufemiaWarn()

      render(
        <Autocomplete
          disableFilter
          search={{ filter: true }}
          data={mockData}
          showSubmitButton
          {...mockProps}
        />
      )

      toggle()

      fireEvent.change(document.querySelector('.dnb-input__input'), {
        target: { value: 'aa' },
      })
      // search.filter=true should override disableFilter=true, so items are filtered
      expect(
        document.querySelectorAll(
          'li.dnb-drawer-list__option:not(.dnb-autocomplete__show-all)'
        ).length
      ).toBe(1)

      expectDeprecationWarning(log, 'disableFilter')

      log.mockRestore()
    })

    it('can combine multiple search options', () => {
      const data = ['Back to the Future', 'The Godfather', 'The Matrix']

      render(
        <Autocomplete
          search={{ filter: true, highlight: false, match: 'starts-with' }}
          data={data}
          showSubmitButton
          {...mockProps}
        />
      )

      toggle()

      fireEvent.change(document.querySelector('.dnb-input__input'), {
        target: { value: 'The' },
      })

      const optionTexts = Array.from(
        document.querySelectorAll('li.dnb-drawer-list__option')
      ).map((node) => node.textContent)

      // starts-with: only items starting with "The"
      expect(optionTexts).toEqual(
        expect.arrayContaining(['The Godfather', 'The Matrix'])
      )
      expect(optionTexts).not.toEqual(
        expect.arrayContaining(['Back to the Future'])
      )

      // No highlighting when highlight is false
      const options = document.querySelectorAll(
        'li.dnb-drawer-list__option:not(.dnb-autocomplete__show-all)'
      )
      expect(options[0].innerHTML).not.toContain(
        'dnb-drawer-list__option__item--highlight'
      )
    })

    it('warns when a deprecated search prop is used', () => {
      const log = vi
        .spyOn(console, 'log')
        .mockImplementation(() => undefined)

      render(<Autocomplete disableFilter data={mockData} {...mockProps} />)

      expect(log).toHaveBeenCalledWith(
        expect.stringContaining('Eufemia'),
        'Autocomplete: `disableFilter` is deprecated. Use `search={{ filter: false }}` instead.'
      )

      log.mockRestore()
    })

    it('does not warn when the search prop is used instead', () => {
      const log = vi
        .spyOn(console, 'log')
        .mockImplementation(() => undefined)

      render(
        <Autocomplete
          search={{ filter: false }}
          data={mockData}
          {...mockProps}
        />
      )

      expect(log).not.toHaveBeenCalledWith(
        expect.stringContaining('Eufemia'),
        expect.stringContaining('is deprecated')
      )

      log.mockRestore()
    })
  })

  it('has correct "aria-expanded"', () => {
    render(<Autocomplete {...props} data={mockData} />)

    keyDownOnInput('Enter')

    const elem = document.querySelector('.dnb-autocomplete')
    expect(
      elem
        .querySelector(
          'button.dnb-input__submit-button__button:not(.dnb-input__clear-button)'
        )
        .getAttribute('aria-expanded')
    ).toBe('true')
  })

  it('has correct "opened" state on click in input', () => {
    render(<Autocomplete {...mockProps} data={mockData} />)

    fireEvent.mouseDown(document.querySelector('.dnb-input__input'))

    const elem = document.querySelector('.dnb-autocomplete')
    expect(elem.classList).toContain('dnb-autocomplete--open')

    expect(
      elem.querySelectorAll(
        'li.dnb-drawer-list__option:not(.dnb-autocomplete__show-all)'
      ).length
    ).toBe(3)
  })

  it('has correct "opened" state on submit button click', () => {
    render(<Autocomplete {...props} data={mockData} />)

    const submitButton = document.querySelector(
      'button.dnb-input__submit-button__button:not(.dnb-input__clear-button)'
    )
    const elem = document.querySelector('.dnb-autocomplete')

    fireEvent.click(submitButton)

    expect(elem.classList).toContain('dnb-autocomplete--open')

    fireEvent.click(submitButton)

    expect(elem.classList).not.toContain('dnb-autocomplete--open')

    fireEvent.keyDown(submitButton, {
      key: 'Enter',
    })

    expect(elem.classList).toContain('dnb-autocomplete--open')
  })

  it('has type="button" on submit button', () => {
    render(<Autocomplete {...props} data={mockData} />)

    expect(
      document
        .querySelector('button.dnb-input__submit-button__button')
        .getAttribute('type')
    ).toBe('button')
  })

  it('has correct length of li elements', () => {
    render(<Autocomplete {...props} data={mockData} />)

    toggle()

    expect(
      document.querySelectorAll(
        'li.dnb-drawer-list__option:not(.dnb-autocomplete__show-all)'
      ).length
    ).toBe(mockData.length)
  })

  it('has valid events returning all additional attributes in the event return', () => {
    const onOpen = vi.fn()
    const onClose = vi.fn()
    const onFocus = vi.fn()
    const onBlur = vi.fn()
    const params = { 'data-attr': 'value' }

    render(
      <Autocomplete
        onOpen={onOpen}
        onClose={onClose}
        onFocus={onFocus}
        onBlur={onBlur}
        {...params}
        data={mockData}
        showSubmitButton
        {...mockProps}
      />
    )

    const inputElement = document.querySelector('input')

    act(() => inputElement.focus())
    expect(onFocus).toHaveBeenCalledTimes(1)
    expect(onFocus.mock.calls[0][0].attributes).toMatchObject(params)
    expect(document.activeElement.tagName).toBe('INPUT')

    // ensure we focus only once
    act(() => inputElement.focus())
    expect(onFocus).toHaveBeenCalledTimes(1)

    fireEvent.blur(inputElement)
    expect(onBlur).toHaveBeenCalledTimes(1)
    expect(onBlur.mock.calls[0][0].attributes).toMatchObject(params)

    // ensure we blur only once
    fireEvent.blur(inputElement)
    expect(onBlur).toHaveBeenCalledTimes(1)

    toggle()
    expect(onOpen).toHaveBeenCalledTimes(1)
    expect(onOpen.mock.calls[0][0].attributes).toMatchObject(params)
    expect(onOpen).toHaveBeenCalledWith({
      attributes: {
        ...params,
        onMouseDown: expect.any(Function),
      },
      data: null,
      ulElement: null,
    })

    keyDownOnInput('Escape')
    expect(onClose).toHaveBeenCalledTimes(1)
    expect(onClose.mock.calls[0][0].attributes).toMatchObject(params)
    expect(onClose.mock.calls[0][0].event).toEqual(
      new KeyboardEvent('keydown', {})
    )

    expect(
      document.querySelector('.dnb-autocomplete').classList
    ).not.toContain('dnb-autocomplete--open')

    // ensure we blur only once
    fireEvent.blur(inputElement)
    expect(onBlur).toHaveBeenCalledTimes(1)

    toggle()
    expect(onOpen).toHaveBeenCalledTimes(2)
    expect(onOpen.mock.calls[1][0].attributes).toMatchObject(params)

    expect(
      document.querySelector('.dnb-autocomplete').classList
    ).toContain('dnb-autocomplete--open')

    keyDownOnInput('Escape')

    expect(
      document.querySelector('.dnb-autocomplete').classList
    ).not.toContain('dnb-autocomplete--open')

    toggle()
    expect(onOpen).toHaveBeenCalledTimes(3)
  })

  it('updates its input value if value and data prop changes', async () => {
    const value = 0
    const data = mockData

    const { rerender } = render(<Autocomplete value={value} data={data} />)

    expect(
      (document.querySelector('.dnb-input__input') as HTMLInputElement)
        .value
    ).toBe(data[value])

    const newValue = 1
    const newData = [...mockData, 'New data']

    rerender(<Autocomplete value={newValue} data={newData} />)

    expect(
      (document.querySelector('.dnb-input__input') as HTMLInputElement)
        .value
    ).toBe(newData[newValue])
  })

  it('can be reset to null', () => {
    let value: number
    const { rerender } = render(
      <Autocomplete
        {...props}
        placeholder="placeholder"
        value={null}
        data={mockData}
      />
    )

    const inputElement = document.querySelector(
      '.dnb-input__input'
    ) as HTMLInputElement

    expect(inputElement.value).toBe('')
    expect(
      document.querySelector('.dnb-input__placeholder').textContent
    ).toBe('placeholder')

    value = 1
    rerender(
      <Autocomplete
        {...props}
        placeholder="placeholder"
        value={value}
        data={mockData}
      />
    )

    expect(inputElement.value).toBe(mockData[value])

    rerender(
      <Autocomplete
        {...props}
        placeholder="placeholder"
        value={undefined}
        data={mockData}
      />
    )

    expect(inputElement.value).toBe('')

    value = 0
    rerender(
      <Autocomplete
        {...props}
        placeholder="placeholder"
        value={value}
        data={mockData}
      />
    )

    expect(inputElement.value).toBe(mockData[value])

    rerender(
      <Autocomplete
        {...props}
        placeholder="placeholder"
        value={null}
        data={mockData}
      />
    )

    expect(inputElement.value).toBe('')
  })

  it('will invalidate selectedItem when selectedKey changes', () => {
    const mockData = [
      { selectedKey: 'a', content: 'AA c' },
      { selectedKey: 'b', content: 'BB cc zethx' },
      { selectedKey: 'c', content: ['CC', 'cc'] },
    ]

    const newMockData = [
      { selectedKey: 'a', content: 'AA c' },
      { selectedKey: 'x', content: 'BB cc changed value' },
      { selectedKey: 'c', content: ['CC', 'cc'] },
    ]

    const onTypeHandler = ({ value, updateData }) => {
      if (value === 'c') {
        updateData(newMockData)
      }
    }

    const onChange = vi.fn()
    const onType = vi.fn(onTypeHandler)

    const { rerender } = render(
      <Autocomplete
        {...mockProps}
        onChange={onChange}
        onType={onType}
        data={mockData}
      />
    )

    // 1. Make first a selectedItem change
    rerender(
      <Autocomplete
        {...mockProps}
        onChange={onChange}
        onType={onType}
        data={mockData}
        value={2}
      />
    )

    expect(document.querySelector('input').value).toBe(
      Array.from(mockData[2].content).join(' ')
    )

    // 2. Then update the data
    rerender(
      <Autocomplete
        {...mockProps}
        onChange={onChange}
        onType={onType}
        data={newMockData}
        value={2}
      />
    )

    expect(document.querySelector('input').value).toBe(
      Array.from(newMockData[2].content).join(' ')
    )

    // 3. And change the value again
    rerender(
      <Autocomplete
        {...mockProps}
        onChange={onChange}
        onType={onType}
        data={newMockData}
        value={1}
      />
    )

    expect(document.querySelector('input').value).toBe(
      newMockData[1].content
    )

    // Reset data and value
    rerender(
      <Autocomplete
        {...mockProps}
        onChange={onChange}
        onType={onType}
        data={mockData}
        value={null}
      />
    )

    expect(document.querySelector('input').value).toBe('')

    fireEvent.focus(document.querySelector('input'))
    fireEvent.change(document.querySelector('input'), {
      target: { value: 'cc' },
    })

    // Make a selection
    fireEvent.click(
      document.querySelectorAll('li.dnb-drawer-list__option')[1]
    )

    expect(document.querySelector('input').value).toBe(mockData[1].content)

    expect(onChange).toHaveBeenCalledTimes(1)
    expect(onChange.mock.calls[0][0].data).toEqual(mockData[1])

    // Trigger data update
    fireEvent.change(document.querySelector('input'), {
      target: { value: 'c' },
    })

    expect(document.querySelector('input').value).toBe('c')

    expect(onChange).toHaveBeenCalledTimes(2)
    expect(onChange.mock.calls[1][0].data).toEqual(undefined)

    fireEvent.focus(document.querySelector('input'))
    fireEvent.change(document.querySelector('input'), {
      target: { value: 'cc' },
    })
    expect(onType).toHaveBeenCalledTimes(3)

    // Make a selection
    fireEvent.click(
      document.querySelectorAll('li.dnb-drawer-list__option')[1]
    )

    expect(onChange).toHaveBeenCalledTimes(3)
    expect(onChange.mock.calls[2][0].data).toEqual(newMockData[1])
    expect(document.querySelector('input').value).toBe(
      newMockData[1].content
    )
  })

  it('should show "no-options" when in sync mode', async () => {
    const mockData = [
      { selectedKey: 'a', content: 'AA c' },
      { selectedKey: 'b', content: 'BB cc zethx' },
      { selectedKey: 'c', content: ['CC', 'cc'] },
    ]

    render(<Autocomplete {...mockProps} data={mockData} mode="sync" />)

    const inputElement = document.querySelector('input')

    await userEvent.type(inputElement, 'aa')

    expect(
      document.querySelectorAll('li.dnb-drawer-list__option')
    ).toHaveLength(2)
    expect(
      document.querySelector('.dnb-autocomplete__no-options')
    ).not.toBeInTheDocument()

    await userEvent.type(inputElement, 'invalid')

    expect(
      document.querySelectorAll('li.dnb-drawer-list__option')
    ).toHaveLength(1)
    expect(
      document.querySelector('.dnb-autocomplete__no-options')
    ).toBeInTheDocument()
  })

  it('should keep submit button open when no-options is shown', async () => {
    render(
      <Autocomplete data={mockData} showSubmitButton {...mockProps} />
    )

    toggle()

    const submitButton = document.querySelector(
      'button.dnb-input__submit-button__button:not(.dnb-input__clear-button)'
    )

    const openIcon = submitButton.querySelector(
      'svg[data-icon-state="open"]'
    )
    const closedIcon = submitButton.querySelector(
      'svg[data-icon-state="closed"]'
    )

    expect(submitButton).toHaveAttribute('aria-expanded', 'true')
    expect(openIcon).toHaveClass('dnb-icon__state--active')
    expect(closedIcon).not.toHaveClass('dnb-icon__state--active')

    await userEvent.type(document.querySelector('input'), 'invalid')

    expect(
      document.querySelector('.dnb-autocomplete__no-options')
    ).toBeInTheDocument()
    expect(submitButton).toHaveAttribute('aria-expanded', 'true')
    expect(openIcon).toHaveClass('dnb-icon__state--active')
    expect(closedIcon).not.toHaveClass('dnb-icon__state--active')
  })

  it('should not show "no-options" during async mode', async () => {
    const mockData = [
      { selectedKey: 'a', content: 'AA c' },
      { selectedKey: 'b', content: 'BB cc zethx' },
      { selectedKey: 'c', content: ['CC', 'cc'] },
    ]

    render(<Autocomplete {...mockProps} data={mockData} mode="async" />)

    const inputElement = document.querySelector('input')

    await userEvent.type(inputElement, 'aa')

    expect(
      document.querySelectorAll('li.dnb-drawer-list__option')
    ).toHaveLength(2)
    expect(
      document.querySelector('.dnb-autocomplete__no-options')
    ).not.toBeInTheDocument()

    await userEvent.type(inputElement, 'invalid')

    expect(
      document.querySelectorAll('li.dnb-drawer-list__option')
    ).toHaveLength(2)
    expect(
      document.querySelector('.dnb-autocomplete__no-options')
    ).not.toBeInTheDocument()
  })

  it('should allow showing "no-options" via showNoOptionsItem in async mode', async () => {
    const onTypeHandler = ({ value, updateData, showNoOptionsItem }) => {
      if (value === 'x') {
        updateData([])
        showNoOptionsItem()
      }
    }

    render(
      <Autocomplete
        {...mockProps}
        mode="async"
        data={mockData}
        noOptions="No options"
        onType={onTypeHandler}
      />
    )

    const inputElement = document.querySelector('input')

    await userEvent.type(inputElement, 'x')

    await waitFor(() => {
      expect(
        document.querySelector('.dnb-autocomplete__no-options')
      ).toBeInTheDocument()
    })

    expect(
      document.querySelector('.dnb-autocomplete__no-options')
    ).toHaveTextContent('No options')
  })

  it('should support inline styling', () => {
    render(<Autocomplete data={[]} style={{ color: 'red' }} />)

    expect(
      document.querySelector('.dnb-input__input').getAttribute('style')
    ).toBe('color: red;')
  })

  it('will call onChange on each change, when selecting the first option from different data sources', async () => {
    const mockDataA = [{ selectedKey: 'a', content: 'A' }]
    const mockDataB = [{ selectedKey: 'b', content: 'B' }]

    const onTypeHandler = ({ value, updateData }) => {
      if (value === 'a') {
        updateData(mockDataA)
      } else if (value === 'b') {
        updateData(mockDataB)
      }
    }

    const onChange = vi.fn()
    const onType = vi.fn(onTypeHandler)

    render(
      <Autocomplete
        {...mockProps}
        onChange={onChange}
        onType={onType}
        data={mockDataA}
        mode="async"
      />
    )

    const inputElement = document.querySelector('input')
    const firstElement = () =>
      document.querySelectorAll('li.dnb-drawer-list__option')[0]

    await userEvent.type(inputElement, 'a')

    expect(onChange).toHaveBeenCalledTimes(0)
    expect(inputElement.value).toBe('a')

    fireEvent.click(firstElement())

    expect(onChange).toHaveBeenCalledTimes(1)
    expect(onChange.mock.calls[0][0].data).toMatchObject(mockDataA[0])
    expect(inputElement.value).toBe(mockDataA[0].content)

    await userEvent.type(inputElement, '{Backspace}b')

    expect(onChange).toHaveBeenCalledTimes(2)
    expect(onChange.mock.calls[1][0].data).toEqual(undefined)
    expect(inputElement.value).toBe('b')

    fireEvent.click(firstElement())

    expect(onChange).toHaveBeenCalledTimes(3)
    expect(onChange.mock.calls[2][0].data).toMatchObject(mockDataB[0])
    expect(inputElement.value).toBe(mockDataB[0].content)

    await userEvent.type(inputElement, '{Backspace}a')

    expect(onChange).toHaveBeenCalledTimes(4)
    expect(onChange.mock.calls[3][0].data).toEqual(undefined)
    expect(inputElement.value).toBe('a')

    fireEvent.click(firstElement())

    expect(onChange).toHaveBeenCalledTimes(5)
    expect(onChange.mock.calls[4][0].data).toMatchObject(mockDataA[0])
    expect(inputElement.value).toBe(mockDataA[0].content)
  })

  it('selects correct value and key', () => {
    const mockData = [
      { selectedKey: 'a', content: 'A value' },
      { selectedKey: 'b', content: 'B value' },
      { selectedKey: 'c', content: 'C value' },
      { selectedKey: 'id-123', content: '123 value' },
      { selectedKey: 'id-456', content: '456 value' },
    ]

    const onChange = vi.fn()

    const { rerender } = render(
      <Autocomplete
        {...mockProps}
        noAnimation
        showSubmitButton
        data={mockData}
        onChange={onChange}
      />
    )

    // open first
    toggle()

    const openAndSelectNext = () => {
      // then simulate changes
      keyDownOnInput('ArrowDown')
      act(() => {
        dispatchKeyDown('Enter')
      })
    }

    openAndSelectNext()

    expect(
      (document.querySelector('.dnb-input__input') as HTMLInputElement)
        .value
    ).toBe('A value')
    expect(onChange.mock.calls[0][0].data.selectedKey).toBe('a')

    rerender(
      <Autocomplete
        {...mockProps}
        noAnimation
        showSubmitButton
        data={mockData}
        onChange={onChange}
        value="b"
      />
    )

    expect(
      (document.querySelector('.dnb-input__input') as HTMLInputElement)
        .value
    ).toBe('B value')

    toggle()
    openAndSelectNext()

    expect(
      (document.querySelector('.dnb-input__input') as HTMLInputElement)
        .value
    ).toBe('C value')
    expect(onChange.mock.calls[1][0].data.selectedKey).toBe('c')

    rerender(
      <Autocomplete
        {...mockProps}
        noAnimation
        showSubmitButton
        data={mockData}
        onChange={onChange}
        value="id-123"
      />
    )

    expect(
      (document.querySelector('.dnb-input__input') as HTMLInputElement)
        .value
    ).toBe('123 value')

    toggle()
    openAndSelectNext()

    expect(
      (document.querySelector('.dnb-input__input') as HTMLInputElement)
        .value
    ).toBe('456 value')
    expect(onChange.mock.calls[2][0].data.selectedKey).toBe('id-456')

    rerender(
      <Autocomplete
        {...mockProps}
        noAnimation
        showSubmitButton
        data={mockData}
        onChange={onChange}
        value={123}
      />
    )

    expect(
      (document.querySelector('.dnb-input__input') as HTMLInputElement)
        .value
    ).toBe('')
  })

  it('should render "selectedValue" when set to React.Element', async () => {
    function ValueA() {
      return (
        <span>
          Kontonummer:<span>123456789</span>
        </span>
      )
    }

    function ValueB() {
      return (
        <span>
          Kontonummer:<span> 987654321</span>
        </span>
      )
    }
    function ValueC() {
      return (
        <span>
          <ValueA />
        </span>
      )
    }

    const data = [
      {
        selectedValue: <ValueA />,
        content: <ValueA />,
      },
      {
        selectedValue: <ValueB />,
        content: <ValueB />,
      },
      {
        selectedValue: <ValueC />,
        content: <ValueC />,
      },
    ]

    render(<Autocomplete data={data} />)

    const input = document.querySelector('input')
    const options = () =>
      document.querySelectorAll('.dnb-drawer-list__option')

    expect(input.value).toBeFalsy()

    await userEvent.click(input)
    await userEvent.click(options()[0])

    expect(input.value).toBe('Kontonummer: 123456789')

    await userEvent.click(input)
    await userEvent.click(options()[1])

    expect(input.value).toBe('Kontonummer: 987654321')

    await userEvent.click(input)
    await userEvent.click(options()[2])

    expect(input.value).toBe('Kontonummer: 123456789')
  })

  it('should update input value when data prop goes from empty to unempty and value is given', async () => {
    const { rerender } = render(<Autocomplete {...mockProps} data={[]} />)

    const input = document.querySelector('.dnb-input__input')

    expect(input).not.toHaveValue()

    rerender(
      <Autocomplete
        {...mockProps}
        value={1}
        data={[
          {
            selectedValue: 'Bedriftskonto',
            content: 'Bedriftskonto',
          },
          {
            selectedValue: 'Sparekonto',
            content: 'Sparekonto',
          },
          {
            selectedValue: 'Felleskonto',
            content: 'Felleskonto',
          },
        ]}
      />
    )

    expect(input).toHaveValue('Sparekonto')
  })

  describe('should have correct values on input blur', () => {
    it('when no selection is made and "keepValue" and "keepValueAndSelection" is false', async () => {
      const onChange = vi.fn()

      render(
        <Autocomplete data={mockData} {...mockProps} onChange={onChange} />
      )

      const inputElement: HTMLInputElement = document.querySelector(
        '.dnb-input__input'
      )
      const optionElements = () =>
        document.querySelectorAll('li.dnb-drawer-list__option')
      const focusElement = () =>
        document.querySelector('li.dnb-drawer-list__option--focus')
      const selectedElement = () =>
        document.querySelector('li.dnb-drawer-list__option--selected')

      // open
      fireEvent.mouseDown(inputElement)

      expect(optionElements().length).toBe(3)

      await userEvent.type(inputElement, 'cc')

      // Make first item active
      keyDownOnInput('ArrowDown')

      expect(inputElement.value).toBe('cc')
      expect(focusElement()).toBeInTheDocument()

      closeAndReopen()

      expect(inputElement.value).toBe('cc')
      expect(focusElement()).not.toBeInTheDocument()
      expect(selectedElement()).not.toBeInTheDocument()

      await userEvent.type(inputElement, 'cc')

      // Make first item active
      keyDownOnInput('ArrowDown')

      expect(focusElement()).toBeInTheDocument()
      expect(selectedElement()).not.toBeInTheDocument()

      fireEvent.blur(inputElement)

      expect(inputElement.value).toBe('cc')

      await waitFor(() => {
        expect(inputElement.value).toBe('')
      })

      expect(focusElement()).not.toBeInTheDocument()
      expect(selectedElement()).not.toBeInTheDocument()
      expect(onChange).toHaveBeenCalledTimes(0)
    })

    it('when a selection is made and "keepValue" and "keepValueAndSelection" is false', async () => {
      const onChange = vi.fn()

      render(
        <Autocomplete data={mockData} {...mockProps} onChange={onChange} />
      )

      const inputElement: HTMLInputElement = document.querySelector(
        '.dnb-input__input'
      )

      // open
      fireEvent.mouseDown(inputElement)

      await userEvent.type(inputElement, 'cc')

      keyDownOnInput('ArrowDown')
      await userEvent.keyboard('{Enter}')

      expect(inputElement.value).toBe('CC cc')

      fireEvent.blur(inputElement)

      await waitFor(() => {
        expect(inputElement.value).toBe('CC cc')
      })

      expect(onChange).toHaveBeenNthCalledWith(
        1,
        expect.objectContaining({
          value: 2,
          data: { content: ['CC', 'cc'] },
        })
      )

      fireEvent.focus(inputElement)

      await userEvent.type(inputElement, ' invalid')

      expect(inputElement.value).toBe('CC cc invalid')

      fireEvent.blur(inputElement)

      expect(inputElement.value).toBe('CC cc invalid')

      await waitFor(() => {
        expect(inputElement.value).toBe('CC cc')
      })

      expect(onChange).toHaveBeenCalledTimes(1)
      expect(onChange).toHaveBeenNthCalledWith(
        1,
        expect.objectContaining({
          value: 2,
          data: { content: ['CC', 'cc'] },
        })
      )
    })

    it('if "keepValue" is true and value is empty', async () => {
      const onChange = vi.fn()

      render(
        <Autocomplete
          keepValue
          data={mockData}
          {...mockProps}
          onChange={onChange}
        />
      )

      const inputElement: HTMLInputElement = document.querySelector(
        '.dnb-input__input'
      )
      const optionElements = () =>
        document.querySelectorAll('li.dnb-drawer-list__option')
      const focusElement = () =>
        document.querySelector('li.dnb-drawer-list__option--focus')
      const selectedElement = () =>
        document.querySelector('li.dnb-drawer-list__option--selected')

      // open
      fireEvent.mouseDown(inputElement)

      expect(optionElements().length).toBe(3)

      fireEvent.focus(inputElement)
      fireEvent.change(inputElement, {
        target: { value: 'cc' },
      })

      // Make first item active
      keyDownOnInput('ArrowDown')

      expect(focusElement()).toBeInTheDocument()

      closeAndReopen()

      expect(focusElement()).toBeInTheDocument()

      fireEvent.change(inputElement, {
        target: { value: '' },
      })

      expect(focusElement()).not.toBeInTheDocument()

      keyDownOnInput('ArrowDown')

      expect(focusElement()).toBeInTheDocument()

      closeAndReopen()

      // This here is what we expect
      expect(focusElement()).not.toBeInTheDocument()

      // This also opens the drawer-list
      fireEvent.change(inputElement, {
        target: { value: 'cc' },
      })

      keyDownOnInput('ArrowDown')
      dispatchKeyDown('Enter')

      fireEvent.blur(inputElement)

      await act(() => wait(1)) // because the implementation has a delay here of 1ms

      expect(inputElement.value).toBe('CC cc')
      expect(onChange).toHaveBeenCalledTimes(1)
      expect(onChange).toHaveBeenNthCalledWith(
        1,
        expect.objectContaining({
          value: 2,
          data: { content: ['CC', 'cc'] },
        })
      )

      fireEvent.change(inputElement, {
        target: { value: '' },
      })

      closeAndReopen()

      expect(focusElement()).not.toBeInTheDocument()
      expect(selectedElement()).not.toBeInTheDocument()

      expect(onChange).toHaveBeenCalledTimes(2)
      expect(onChange).not.toHaveBeenNthCalledWith(
        2,
        expect.objectContaining({
          value: expect.anything(),
          data: { content: expect.anything() },
        })
      )
    })

    it('if "keepValueAndSelection" is true', async () => {
      const onChange = vi.fn()

      render(
        <Autocomplete
          keepValueAndSelection
          data={mockData}
          {...mockProps}
          onChange={onChange}
        />
      )

      const inputElement = document.querySelector(
        '.dnb-input__input'
      ) as HTMLInputElement
      const optionElements = () =>
        document.querySelectorAll('li.dnb-drawer-list__option')
      const focusElement = () =>
        document.querySelector('li.dnb-drawer-list__option--focus')
      const selectedElement = () =>
        document.querySelector('li.dnb-drawer-list__option--selected')

      // open
      fireEvent.mouseDown(inputElement)

      expect(optionElements().length).toBe(3)

      fireEvent.focus(inputElement)
      fireEvent.change(inputElement, {
        target: { value: 'cc' },
      })

      // Make first item active
      keyDownOnInput('ArrowDown')

      expect(focusElement()).toBeInTheDocument()
      expect(inputElement.value).toBe('cc')

      closeAndReopen()

      expect(focusElement()).not.toBeInTheDocument()
      expect(inputElement.value).toBe('cc')

      fireEvent.change(inputElement, {
        target: { value: '' },
      })

      expect(focusElement()).not.toBeInTheDocument()

      keyDownOnInput('ArrowDown')

      expect(focusElement()).toBeInTheDocument()

      closeAndReopen()

      // This here is what we expect
      expect(focusElement()).not.toBeInTheDocument()
      expect(inputElement.value).toBe('')

      // This also opens the drawer-list
      fireEvent.change(inputElement, {
        target: { value: 'cc' },
      })

      keyDownOnInput('ArrowDown')
      dispatchKeyDown('Enter')

      fireEvent.blur(inputElement)

      await act(() => wait(1)) // because the implementation has a delay here of 1ms

      expect(inputElement.value).toBe('CC cc')

      fireEvent.change(inputElement, {
        target: { value: '' },
      })

      closeAndReopen()

      expect(focusElement()).toBeInTheDocument()
      expect(selectedElement()).toBeInTheDocument()
      expect(inputElement.value).toBe('')

      expect(onChange).toHaveBeenCalledTimes(1)
      expect(onChange).toHaveBeenNthCalledWith(
        1,
        expect.objectContaining({
          value: 2,
          data: { content: ['CC', 'cc'] },
        })
      )
    })

    it('if "keep_election" is true', async () => {
      const onChange = vi.fn()

      render(
        <Autocomplete
          keepSelection
          data={mockData}
          {...mockProps}
          onChange={onChange}
        />
      )

      const inputElement = document.querySelector(
        '.dnb-input__input'
      ) as HTMLInputElement
      const optionElements = () =>
        document.querySelectorAll('li.dnb-drawer-list__option')
      const focusElement = () =>
        document.querySelector('li.dnb-drawer-list__option--focus')
      const selectedElement = () =>
        document.querySelector('li.dnb-drawer-list__option--selected')

      // open
      fireEvent.mouseDown(inputElement)

      expect(optionElements().length).toBe(3)

      fireEvent.focus(inputElement)
      fireEvent.change(inputElement, {
        target: { value: 'cc' },
      })

      // Make first item active
      keyDownOnInput('ArrowDown')

      expect(focusElement()).toBeInTheDocument()
      expect(inputElement.value).toBe('cc')

      closeAndReopen()

      expect(focusElement()).not.toBeInTheDocument()
      expect(inputElement.value).toBe('cc')

      fireEvent.change(inputElement, {
        target: { value: '' },
      })

      expect(focusElement()).not.toBeInTheDocument()

      keyDownOnInput('ArrowDown')

      expect(focusElement()).toBeInTheDocument()

      closeAndReopen()

      // This here is what we expect
      expect(focusElement()).not.toBeInTheDocument()
      expect(inputElement.value).toBe('')

      // This also opens the drawer-list
      fireEvent.change(inputElement, {
        target: { value: 'cc' },
      })

      keyDownOnInput('ArrowDown')
      dispatchKeyDown('Enter')

      fireEvent.blur(inputElement)

      await act(() => wait(1)) // because the implementation has a delay here of 1ms

      expect(inputElement.value).toBe('CC cc')

      fireEvent.change(inputElement, {
        target: { value: '' },
      })

      closeAndReopen()

      expect(focusElement()).toBeInTheDocument()
      expect(selectedElement()).toBeInTheDocument()
      expect(inputElement.value).toBe('')

      expect(onChange).toHaveBeenCalledTimes(1)
      expect(onChange).toHaveBeenNthCalledWith(
        1,
        expect.objectContaining({
          value: 2,
          data: { content: ['CC', 'cc'] },
        })
      )
    })
  })

  it('should have a button for screen readers to open options – regardless', () => {
    render(<Autocomplete {...mockProps} data={mockData} noAnimation />)

    const buttonElem = document
      .querySelector('.dnb-sr-only')
      .querySelector('button')

    expect(buttonElem.textContent).toBe(
      'Bla gjennom alternativer, lukk med esc knappen'
    )
    expect(buttonElem).toBeInTheDocument()
    expect(buttonElem.getAttribute('tabindex')).toBe('-1')

    fireEvent.click(buttonElem)

    expect(
      document.querySelector('.dnb-autocomplete').classList
    ).toContain('dnb-autocomplete--open')
    expect(Array.from(document.activeElement.classList)).toContain(
      'dnb-drawer-list__options'
    )

    fireEvent.click(buttonElem)

    expect(
      document.querySelector('.dnb-autocomplete').classList
    ).not.toContain('dnb-autocomplete--open')
    expect(Array.from(document.activeElement.classList)).toContain(
      'dnb-input__input'
    )
  })

  it('should keep input focus when using show-all or select item', () => {
    render(<Autocomplete data={mockData} {...mockProps} />)

    const inputElement = document.querySelector('input')

    fireEvent.keyDown(inputElement, {
      key: 'Enter',
    })

    act(() => inputElement.focus())
    fireEvent.change(inputElement, {
      target: { value: 'cc' },
    })

    expect(Array.from(document.activeElement.classList)).toContain(
      'dnb-input__input'
    )
    expect(
      document.querySelectorAll(
        'li.dnb-drawer-list__option:not(.dnb-autocomplete__show-all)'
      ).length
    ).toBe(mockData.length - 1)

    act(() => inputElement.focus())

    expect(Array.from(document.activeElement.classList)).toContain(
      'dnb-input__input'
    )

    fireEvent.click(
      document.querySelector('li.dnb-autocomplete__show-all')
    )

    expect(
      document.querySelectorAll('li.dnb-drawer-list__option')[1].classList
    ).toContain('dnb-drawer-list__option--focus')

    expect(Array.from(document.activeElement.classList)).toContain(
      'dnb-input__input'
    )

    expect(
      document.querySelectorAll(
        'li.dnb-drawer-list__option:not(.dnb-autocomplete__show-all)'
      ).length
    ).toBe(mockData.length)

    fireEvent.blur(inputElement)
    fireEvent.click(
      document.querySelectorAll('li.dnb-drawer-list__option')[0]
    )

    expect(Array.from(document.activeElement.classList)).toContain(
      'dnb-input__input'
    )
  })

  it('has correct "open" state on input mousedown', () => {
    render(<Autocomplete {...props} data={mockData} />)

    fireEvent.mouseDown(document.querySelector('.dnb-input__input'))

    expect(
      document.querySelector('.dnb-autocomplete').classList
    ).toContain('dnb-autocomplete--open')

    // close
    keyDownOnInput('Escape')

    expect(
      document.querySelector('.dnb-autocomplete').classList
    ).not.toContain('dnb-autocomplete--open')

    fireEvent.mouseDown(document.querySelector('.dnb-input__input'))

    expect(
      document.querySelector('.dnb-autocomplete').classList
    ).toContain('dnb-autocomplete--open')
  })

  it('will open drawer-list when openOnFocus is set to true', () => {
    const onFocus = vi.fn()
    const onChange = vi.fn()

    render(
      <Autocomplete
        openOnFocus={true}
        onFocus={onFocus}
        onChange={onChange}
        data={mockData}
        {...mockProps}
      />
    )

    fireEvent.focus(document.querySelector('input'))
    expect(onFocus).toHaveBeenCalledTimes(1)

    expect(
      document.querySelector('.dnb-autocomplete').classList
    ).toContain('dnb-autocomplete--open')

    // Make a selection
    fireEvent.click(
      document.querySelectorAll('li.dnb-drawer-list__option')[1]
    )

    expect(onChange).toHaveBeenCalledTimes(1)
    expect(onChange.mock.calls[0][0].data).toBe('BB cc zethx')
  })

  it('will not open drawer-list when openOnFocus is set to true and data is not valid', () => {
    const onFocus = vi.fn()
    const onChange = vi.fn()

    render(
      <Autocomplete
        openOnFocus={true}
        onFocus={onFocus}
        onChange={onChange}
        {...mockProps}
      />
    )

    fireEvent.focus(document.querySelector('input'))
    expect(onFocus).toHaveBeenCalledTimes(1)

    expect(
      document.querySelector('.dnb-autocomplete').classList
    ).not.toContain('dnb-autocomplete--open')
  })

  it('will prevent close if false gets returned from onClose event', () => {
    let preventClose = false
    const onClose = vi.fn(() => !preventClose)
    render(
      <Autocomplete
        onClose={onClose}
        data={mockData}
        showSubmitButton
        {...mockProps}
      />
    )

    // first open
    toggle()

    expect(
      document.querySelector('.dnb-autocomplete').classList
    ).toContain('dnb-autocomplete--open')

    act(() => {
      // close
      dispatchKeyDown('Escape')
    })
    expect(onClose).toHaveBeenCalledTimes(1)

    expect(
      document.querySelector('.dnb-autocomplete').classList
    ).not.toContain('dnb-autocomplete--open')

    // reopen
    toggle()

    expect(
      document.querySelector('.dnb-autocomplete').classList
    ).toContain('dnb-autocomplete--open')

    preventClose = true

    // close again, but with false returned
    act(() => {
      dispatchKeyDown('Escape')
    })
    expect(onClose).toHaveBeenCalledTimes(2)

    // we are still open
    expect(
      document.querySelector('.dnb-autocomplete').classList
    ).toContain('dnb-autocomplete--open')
  })

  // @deprecated - Test for deprecated `disableHighlighting` prop.
  // This should be removed when the deprecated prop is removed.
  it('has no highlighted value by using "disableHighlighting"', () => {
    const log = spyOnEufemiaWarn()

    render(
      <Autocomplete
        mode="async"
        disableHighlighting
        data={mockData}
        showSubmitButton
        {...mockProps}
      />
    )

    toggle()

    const result = document
      .querySelectorAll('li.dnb-drawer-list__option')[0]
      .querySelector('.dnb-drawer-list__option__inner').outerHTML

    fireEvent.change(document.querySelector('.dnb-input__input'), {
      target: { value: 'aa' },
    })

    expect(
      document
        .querySelectorAll('li.dnb-drawer-list__option')[0]
        .querySelector('.dnb-drawer-list__option__inner').outerHTML
    ).toBe(result)

    expectDeprecationWarning(log, 'disableHighlighting')

    log.mockRestore()
  })

  it('and new data has to replace all data properly in sync mode', () => {
    const replaceData = ['aaa']

    const { rerender } = render(
      <Autocomplete data={mockData} {...mockProps} />
    )

    keyDownOnInput('ArrowDown')

    fireEvent.change(document.querySelector('.dnb-input__input'), {
      target: { value: 'aa' },
    })

    expect(
      document.querySelectorAll('li.dnb-drawer-list__option').length
    ).toBe(2)

    // update data
    rerender(<Autocomplete {...mockProps} data={replaceData} />)

    fireEvent.change(document.querySelector('.dnb-input__input'), {
      target: { value: 'a' },
    })

    expect(
      document.querySelectorAll('li.dnb-drawer-list__option').length
    ).toBe(1)
    expect(
      document.querySelectorAll('li.dnb-drawer-list__option')[0]
        .textContent
    ).toBe('aaa')
  })

  it('stays closed when async results arrive after tabbing away', () => {
    const onType = vi.fn()

    render(<Autocomplete mode="async" onType={onType} {...mockProps} />)

    const input = document.querySelector('.dnb-input__input')
    fireEvent.focus(input)
    fireEvent.change(input, { target: { value: 'aa' } })
    fireEvent.keyDown(input, { key: 'Tab' })
    fireEvent.blur(input)

    act(() => {
      onType.mock.calls[0][0].updateData(mockData)
    })

    expect(input).toHaveAttribute('aria-expanded', 'false')
    expect(document.querySelector('li.dnb-drawer-list__option')).toBeNull()

    fireEvent.focus(input)
    fireEvent.change(input, { target: { value: 'aaa' } })

    act(() => {
      onType.mock.calls[1][0].updateData(mockData)
    })

    expect(input).toHaveAttribute('aria-expanded', 'true')
  })

  it('and updateData has to replace all data properly in async mode', () => {
    const onType = vi.fn()
    const replaceData = ['aaa']

    render(
      <Autocomplete
        mode="async"
        search={{ filter: false }}
        onType={onType}
        data={mockData}
        {...mockProps}
      />
    )

    keyDownOnInput('ArrowDown')

    fireEvent.change(document.querySelector('.dnb-input__input'), {
      target: { value: 'aa' },
    })

    const callOne = onType.mock.calls[0][0]
    expect(
      document.querySelectorAll('li.dnb-drawer-list__option').length
    ).toBe(3)
    expect(onType).toHaveBeenCalledTimes(1)
    expect(callOne.value).toBe('aa')
    expect(callOne.dataList.length).toBe(3)

    act(() => {
      // update data
      callOne.updateData(replaceData)
    })

    fireEvent.change(document.querySelector('.dnb-input__input'), {
      target: { value: 'a' },
    })

    const callTwo = onType.mock.calls[1][0]
    expect(
      document.querySelectorAll('li.dnb-drawer-list__option').length
    ).toBe(1)
    expect(onType).toHaveBeenCalledTimes(2)
    expect(callTwo.dataList.length).toBe(1)
    expect(callOne.dataList).not.toBe(callTwo.dataList)

    fireEvent.change(document.querySelector('.dnb-input__input'), {
      target: { value: 'something' },
    })

    const callThree = onType.mock.calls[2][0]
    expect(callThree.dataList).toStrictEqual(callTwo.dataList)
  })

  it('will use selectedValue as the input value when selected', () => {
    const mockData = [
      { selectedValue: 'a value', content: '11 aa' },
      { selectedValue: 'b value', content: '22 bb' },
      { selectedValue: 'c value', content: '22 cc' },
    ]

    let index = 1

    const { rerender } = render(
      <Autocomplete {...mockProps} value={index} data={mockData} />
    )

    const assert = () => {
      expect(
        (document.querySelector('.dnb-input__input') as HTMLInputElement)
          .value
      ).toBe(mockData[index].selectedValue)
    }

    assert()

    index = 2
    rerender(<Autocomplete {...mockProps} value={index} data={mockData} />)

    assert()
  })

  it('will select correct item after updateData', () => {
    const mockData = [
      { selectedValue: 'a value', content: '11 aa' },
      { selectedValue: 'b value', content: '22 bb' },
      { selectedValue: 'c value', content: '22 cc' },
    ]

    const onTypeHandler = ({ updateData }) => {
      updateData(mockData)
    }

    const WithState = () => {
      const [value, setValue] = useState(null)

      return (
        <Autocomplete
          {...mockProps}
          mode="async"
          value={value}
          data={mockData}
          showSubmitButton
          onType={onTypeHandler}
          onChange={(event) => {
            setValue(event.value)
          }}
        />
      )
    }
    render(<WithState />)

    toggle()

    fireEvent.change(document.querySelector('.dnb-input__input'), {
      target: { value: '22' },
    })

    fireEvent.click(
      document.querySelectorAll('li.dnb-drawer-list__option')[1]
    )

    expect(
      (document.querySelector('.dnb-input__input') as HTMLInputElement)
        .value
    ).toBe('c value')
  })

  describe('indicator', () => {
    const onTypeHandler = ({ showIndicator }) => {
      showIndicator()
    }

    it('shows a ProgressIndicator as the input icon while loading', async () => {
      render(
        <Autocomplete
          {...mockProps}
          mode="async"
          data={mockData}
          onType={onTypeHandler}
          showSubmitButton
        />
      )

      toggle()

      fireEvent.change(document.querySelector('.dnb-input__input'), {
        target: { value: 'aa' },
      })

      await waitFor(() => {
        expect(
          document.querySelector(
            '.dnb-input__icon .dnb-progress-indicator'
          )
        ).toBeInTheDocument()
      })
    })

    it('shows a small ProgressIndicator at size="large"', async () => {
      render(
        <Autocomplete
          {...mockProps}
          mode="async"
          data={mockData}
          size="large"
          onType={onTypeHandler}
          showSubmitButton
        />
      )

      toggle()

      fireEvent.change(document.querySelector('.dnb-input__input'), {
        target: { value: 'aa' },
      })

      await waitFor(() => {
        expect(
          document.querySelector(
            '.dnb-input__icon .dnb-progress-indicator'
          )
        ).toHaveClass('dnb-progress-indicator--small')
      })
    })

    it('does not show a ProgressIndicator while loading when icon is null', async () => {
      render(
        <Autocomplete
          {...mockProps}
          mode="async"
          data={mockData}
          icon={null}
          onType={onTypeHandler}
          showSubmitButton
        />
      )

      toggle()

      fireEvent.change(document.querySelector('.dnb-input__input'), {
        target: { value: 'aa' },
      })

      await waitFor(() => {
        expect(
          document.querySelector('.dnb-autocomplete--show-indicator')
        ).toBeInTheDocument()
      })

      expect(
        document.querySelector('.dnb-progress-indicator')
      ).not.toBeInTheDocument()
    })
  })

  it('will filter items with current value after data prop has changed', async () => {
    const mockDataA = ['first', 'foo']
    const mockDataB = ['second', 'bar', 'baz']

    const WithState = () => {
      const [data, setData] = useState(mockDataA)

      const onTypeHandler = ({ debounce, ...args }) => {
        debounce(() => {
          args.showIndicator()
          setTimeout(() => {
            args.hideIndicator()
            setData(mockDataB)
          }, 1)
        }, 1)
      }

      return (
        <Autocomplete
          {...mockProps}
          mode="async"
          data={data}
          onType={onTypeHandler}
          showSubmitButton
        />
      )
    }

    render(<WithState />)

    const options = () =>
      document.querySelectorAll(
        'li.dnb-drawer-list__option:not(.dnb-autocomplete__show-all)'
      )

    toggle()

    expect(options()).toHaveLength(2)

    fireEvent.change(document.querySelector('.dnb-input__input'), {
      target: { value: 'first' },
    })

    expect(options()).toHaveLength(1)
    expect(options()[0]).toHaveTextContent('first')
    expect(options()[0].innerHTML).toBe(
      '<span class="dnb-drawer-list__option__inner"><span class="dnb-drawer-list__option__item"><span><span class="dnb-drawer-list__option__item--highlight">first</span></span></span></span>'
    )

    fireEvent.change(document.querySelector('.dnb-input__input'), {
      target: { value: 'second' },
    })

    await waitFor(() => {
      expect(options()).toHaveLength(1)
      expect(options()[0]).toHaveTextContent('second')
      expect(options()[0].innerHTML).toBe(
        '<span class="dnb-drawer-list__option__inner"><span class="dnb-drawer-list__option__item"><span><span class="dnb-drawer-list__option__item--highlight">second</span></span></span></span>'
      )
    })

    fireEvent.change(document.querySelector('.dnb-input__input'), {
      target: { value: '' },
    })

    expect(options()).toHaveLength(3)
    expect(options()[0]).toHaveTextContent('second')
    expect(options()[0].innerHTML).toBe(
      '<span class="dnb-drawer-list__option__inner"><span class="dnb-drawer-list__option__item">second</span></span>'
    )
    expect(options()[1]).toHaveTextContent('bar')
    expect(options()[2]).toHaveTextContent('baz')
  })

  it('has correct selected value', () => {
    render(<Autocomplete {...props} data={mockData} />)
    expect(
      (document.querySelector('.dnb-input__input') as HTMLInputElement)
        .value
    ).toBe(mockData[props.value])
  })

  it('has correct selected value after new selection', () => {
    render(<Autocomplete {...props} data={mockData} />)
    toggle()

    // then simulate changes
    keyDownOnInput('ArrowDown')

    expect(
      (document.querySelector('.dnb-input__input') as HTMLInputElement)
        .value
    ).toBe(mockData[props.value])
  })

  it('has a default title if no value is given', () => {
    const title = 'Make a selection'
    render(
      <Autocomplete
        data={mockData}
        title={title}
        showSubmitButton
        {...mockProps}
      />
    )
    expect(
      document.querySelector('.dnb-input__placeholder').textContent
    ).toBe(title)
  })

  it('has a correct value content if we send in a React component', () => {
    const value = 1
    render(
      <Autocomplete
        data={mockData}
        value={value}
        showSubmitButton
        {...mockProps}
      />
    )
    expect(
      (document.querySelector('.dnb-input__input') as HTMLInputElement)
        .value
    ).toBe(mockData[value])
  })

  it('has correct value after useEffect value state change', () => {
    const newValue = 0
    const UpdateValue = () => {
      const [value, setValue] = useState(props.value)

      useEffect(() => {
        setValue(newValue)
      }, [])

      return <Autocomplete {...props} data={mockData} value={value} />
    }

    render(<UpdateValue />)

    expect(
      (document.querySelector('.dnb-input__input') as HTMLInputElement)
        .value
    ).toBe(mockData[newValue])
  })

  it.each([
    [
      'the disabled prop',
      (props: AutocompleteAllProps, disabled: boolean) => (
        <Autocomplete {...props} disabled={disabled} />
      ),
    ],
    [
      'Provider formElement',
      (props: AutocompleteAllProps, disabled: boolean) => (
        <Provider formElement={{ disabled }}>
          <Autocomplete {...props} />
        </Provider>
      ),
    ],
    [
      'Provider Autocomplete',
      (props: AutocompleteAllProps, disabled: boolean) => (
        <Provider Autocomplete={{ disabled }}>
          <Autocomplete {...props} />
        </Provider>
      ),
    ],
  ])(
    'ignores selection after the open Autocomplete becomes disabled via %s',
    async (_, renderAutocomplete) => {
      const onChange = vi.fn()
      const onSelect = vi.fn()
      const props: AutocompleteAllProps = {
        ...mockProps,
        data: ['Apple', 'Orange'],
        value: 0,
        showSubmitButton: true,
        onChange,
        onSelect,
      }
      const { rerender } = render(renderAutocomplete(props, false))
      const user = userEvent.setup()
      await user.click(
        document.querySelector(
          'button.dnb-input__submit-button__button:not(.dnb-input__clear-button)'
        )
      )
      rerender(renderAutocomplete(props, true))
      expect(document.querySelector('.dnb-input__input')).toBeDisabled()
      const option = document.querySelectorAll<HTMLElement>(
        'li.dnb-drawer-list__option'
      )[1]
      expect(option).toHaveTextContent('Orange')
      await user.click(option)

      expect(onChange).not.toHaveBeenCalled()
      expect(onSelect).not.toHaveBeenCalled()
      expect(document.querySelector('.dnb-input__input')).toHaveValue(
        'Apple'
      )

      rerender(renderAutocomplete(props, false))
      await user.click(
        document.querySelectorAll<HTMLElement>(
          'li.dnb-drawer-list__option'
        )[1]
      )
      expect(onChange).toHaveBeenCalledTimes(1)
      expect(onSelect).toHaveBeenCalledTimes(1)
      expect(document.querySelector('.dnb-input__input')).toHaveValue(
        'Orange'
      )
    }
  )

  it.each([
    [
      'the disabled prop',
      (props: AutocompleteAllProps) => (
        <Autocomplete {...props} disabled />
      ),
    ],
    [
      'Provider formElement',
      (props: AutocompleteAllProps) => (
        <Provider formElement={{ disabled: true }}>
          <Autocomplete {...props} />
        </Provider>
      ),
    ],
  ])(
    'does not open the options from the screen reader button when disabled via %s',
    (_, renderAutocomplete) => {
      render(
        renderAutocomplete({ ...mockProps, data: ['Apple', 'Orange'] })
      )

      const srButton = document.querySelector(
        '.dnb-autocomplete .dnb-sr-only button'
      )

      expect(srButton).toBeDisabled()

      fireEvent.click(srButton)

      expect(document.querySelector('.dnb-input__input')).toHaveAttribute(
        'aria-expanded',
        'false'
      )
      expect(
        document.querySelector('li.dnb-drawer-list__option')
      ).not.toBeInTheDocument()
    }
  )

  it('has a disabled attribute, once we set disabled to true', () => {
    const { rerender } = render(
      <Autocomplete data={mockData} showSubmitButton {...mockProps} />
    )
    rerender(
      <Autocomplete
        data={mockData}
        showSubmitButton
        {...mockProps}
        disabled={true}
      />
    )
    expect(
      document.querySelector(
        'button.dnb-input__submit-button__button:not(.dnb-input__clear-button)'
      )
    ).toHaveAttribute('disabled')
    expect(
      document
        .querySelector(
          'button.dnb-input__submit-button__button:not(.dnb-input__clear-button)'
        )
        .querySelector('.dnb-icon')
        .getAttribute('data-testid')
    ).toContain('chevron down')
  })

  it('supports inputElement properly', () => {
    const onChange = vi.fn()
    render(
      <Autocomplete
        {...mockProps}
        data={mockData}
        inputElement={(props) => (
          <input
            {...props}
            type="text"
            aria-label="label"
            onChange={onChange}
          />
        )}
      />
    )

    const inputElement = document.querySelector('input')

    expect(inputElement).toBeInTheDocument()
    expect(Array.from(inputElement.classList)).toContain(
      'dnb-autocomplete__input'
    )
    expect(inputElement.getAttribute('aria-label')).toBe('label')

    const value = 'new value'
    fireEvent.change(inputElement, {
      target: { value },
    })
    expect(onChange).toHaveBeenCalledTimes(1)
  })

  it('dismisses results on Tab without moving focus into option content', () => {
    render(
      <Autocomplete
        {...mockProps}
        noAnimation
        data={[
          'first item',
          <a href="/" key="legacy-link">
            Legacy nested link
          </a>,
        ]}
      />
    )

    const input = document.querySelector('input')
    act(() => input.focus())
    keyDownOnInput('ArrowDown')
    keyDownOnInput('ArrowDown')
    keyDownOnInput('ArrowDown')

    expect(
      document.querySelector('.dnb-drawer-list__option--focus')
        ?.textContent
    ).toBe('Legacy nested link')

    keyDownOnInput('Tab')

    expect(document.activeElement).toBe(input)
    expect(
      document.querySelector('.dnb-drawer-list--open')
    ).not.toBeInTheDocument()
    expect(
      document.querySelector('.dnb-drawer-list__option button')
    ).not.toBeInTheDocument()
  })

  it('will keep focus on input when opening', () => {
    const mockData = ['first item', 'one more item']

    render(<Autocomplete data={mockData} {...mockProps} />)

    act(() => document.querySelector('input').focus())

    // open
    keyDownOnInput('ArrowDown')

    expect(document.activeElement.tagName).toBe('INPUT')
  })

  it('submitElement will replace the internal SubmitButton', () => {
    const { rerender } = render(
      <Autocomplete
        data={mockData}
        {...mockProps}
        submitElement={<SubmitButton icon="bell" />}
      />
    )
    rerender(
      <Autocomplete
        data={mockData}
        {...mockProps}
        submitElement={<SubmitButton icon="bell" />}
        disabled={true}
      />
    )
    expect(
      document.querySelector(
        'button.dnb-input__submit-button__button:not(.dnb-input__clear-button)'
      )
    ).toHaveAttribute('disabled')
    expect(
      document
        .querySelector(
          'button.dnb-input__submit-button__button:not(.dnb-input__clear-button)'
        )
        .querySelector('.dnb-icon')
    ).toBeInTheDocument()

    expect(
      document
        .querySelector(
          'button.dnb-input__submit-button__button:not(.dnb-input__clear-button)'
        )
        .querySelector('.dnb-icon')
        .getAttribute('data-testid')
    ).toContain('bell')
  })

  it('has working direction observer', async () => {
    render(<Autocomplete {...props} data={mockData} />)

    // open first
    fireEvent.click(
      document.querySelector(
        'button.dnb-input__submit-button__button:not(.dnb-input__clear-button)'
      )
    )

    expect(
      document.querySelector('.dnb-drawer-list--bottom')
    ).toBeInTheDocument()
    await testDirectionObserver()
  })

  it('has error status when only providing status', () => {
    render(
      <Autocomplete
        data={mockData}
        {...mockProps}
        status="status text"
        showSubmitButton
      />
    )

    expect(
      document.querySelector('.dnb-autocomplete').classList
    ).toContain('dnb-autocomplete__status--error')
    expect(document.querySelector('.dnb-form-status').classList).toContain(
      'dnb-form-status--error'
    )
    expect(document.querySelector('.dnb-input').classList).toContain(
      'dnb-input__status--error'
    )
    expect(
      document.querySelector('button.dnb-input__submit-button__button')
        .classList
    ).toContain('dnb-button__status--error')
  })

  it('has correct status when statusState is error', () => {
    render(
      <Autocomplete
        data={mockData}
        {...mockProps}
        status="status text"
        statusState="error"
        showSubmitButton
      />
    )

    expect(
      document.querySelector('.dnb-autocomplete').classList
    ).toContain('dnb-autocomplete__status--error')
    expect(document.querySelector('.dnb-form-status').classList).toContain(
      'dnb-form-status--error'
    )
    expect(document.querySelector('.dnb-input').classList).toContain(
      'dnb-input__status--error'
    )
    expect(
      document.querySelector('button.dnb-input__submit-button__button')
        .classList
    ).toContain('dnb-button__status--error')
  })

  it('has correct status when statusState is information', () => {
    render(
      <Autocomplete
        data={mockData}
        {...mockProps}
        status="status text"
        statusState="information"
        showSubmitButton
      />
    )

    expect(
      document.querySelector('.dnb-autocomplete').classList
    ).toContain('dnb-autocomplete__status--information')
    expect(document.querySelector('.dnb-form-status').classList).toContain(
      'dnb-form-status--information'
    )
    expect(document.querySelector('.dnb-input').classList).toContain(
      'dnb-input__status--information'
    )
    expect(
      document.querySelector('button.dnb-input__submit-button__button')
        .classList
    ).toContain('dnb-button__status--information')
  })

  it('should support spacing props', () => {
    render(<Autocomplete top="2rem" />)

    const element = document.querySelector('.dnb-autocomplete')

    expect(element.classList).toContain('dnb-space__top--large')
  })

  it('should inherit formElement vertical label', () => {
    render(
      <Provider formElement={{ labelDirection: 'vertical' }}>
        <Autocomplete label="Label" />
      </Provider>
    )

    const element = document.querySelector('.dnb-autocomplete')
    const attributes = Array.from(element.attributes).map(
      (attr) => attr.name
    )

    expect(attributes).toEqual(['class'])
    expect(element).toHaveClass(
      'dnb-autocomplete dnb-form-component dnb-autocomplete--auto dnb-autocomplete--vertical dnb-autocomplete--icon-position-left dnb-autocomplete--default',
      { exact: true }
    )
  })

  it('should set correct value in input', async () => {
    const data = [
      {
        selectedKey: '+93',
        selectedValue: 'AF (+93)',
        content: '+93 Afghanistan',
      },
      {
        selectedKey: '+47',
        selectedValue: 'NO (+47)',
        content: '+47 Norge',
      },
      {
        selectedKey: '+46',
        selectedValue: 'SE (+46)',
        content: '+46 Sverige',
      },
      {
        selectedKey: '+41',
        selectedValue: 'CH (+41)',
        content: '+41 Sveits',
      },
    ]

    const MockComponent = () => {
      const [value, setValue] = useState('+47')
      const allData = useMemo(() => [data[1]], [])

      return (
        <Autocomplete
          data={allData}
          value={value}
          mode="async"
          onChange={(event) => {
            setValue(
              typeof event.data === 'object'
                ? (event.data?.selectedKey as string)
                : undefined
            )
          }}
          onFocus={({ updateData }) => {
            updateData(data)
          }}
          search={{ numbers: true }}
          noAnimation
        />
      )
    }

    render(<MockComponent />)

    const inputElement: HTMLInputElement = document.querySelector('input')
    const items = () =>
      document.querySelectorAll('li.dnb-drawer-list__option')
    const firstItemElement = () => items()[0]
    const mainElement = () => document.querySelector('.dnb-autocomplete')

    expect(inputElement.value).toEqual('NO (+47)')

    // open
    fireEvent.focus(inputElement)
    fireEvent.keyDown(inputElement, {
      key: 'Enter',
    })

    expect(
      document.querySelector('li.dnb-drawer-list__option--selected')
        .textContent
    ).toBe('+47 Norge')
    expect(items()).toHaveLength(4)

    await userEvent.type(inputElement, '{Backspace}')

    expect(inputElement.value).toEqual('NO (+47')
    expect(firstItemElement().textContent).toBe('+47 Norge')

    await userEvent.type(inputElement, '{Backspace>7}+41')

    expect(inputElement.value).toEqual('+41')
    expect(firstItemElement().textContent).toBe('+41 Sveits')
    expect(items()).toHaveLength(2)

    expect(mainElement().classList).toContain('dnb-autocomplete--open')

    fireEvent.keyDown(inputElement, {
      key: 'Enter',
    })

    expect(inputElement.value).toEqual('CH (+41)')
    expect(mainElement().classList).not.toContain('dnb-autocomplete--open')
  })

  it('should reset value and open drawer on clear button click', async () => {
    render(<Autocomplete showClearButton data={mockData} {...mockProps} />)

    const inputElement = document.querySelector(
      '.dnb-input__input'
    ) as HTMLInputElement
    const clearElement = () =>
      document.querySelector('.dnb-input__clear-button')

    // Reset with click
    {
      await userEvent.type(inputElement, 'aa')

      expect(inputElement.value).toBe('aa')
      expect(document.activeElement).toBe(inputElement)

      fireEvent.click(clearElement())

      expect(inputElement.value).toBe('')
      expect(document.activeElement).toBe(inputElement)
    }

    // Reset with keyboard
    {
      await userEvent.type(inputElement, 'bb')

      expect(inputElement.value).toBe('bb')
      expect(document.activeElement).toBe(inputElement)

      await userEvent.type(clearElement(), '{Enter}')

      expect(inputElement.value).toBe('')
      expect(document.activeElement).toBe(inputElement)
    }
  })

  it('should emit onClear event on clear button click', async () => {
    const onClear = vi.fn()

    render(
      <Autocomplete
        showClearButton
        data={mockData}
        onClear={onClear}
        {...mockProps}
      />
    )

    const inputElement = document.querySelector(
      '.dnb-input__input'
    ) as HTMLInputElement
    const clearElement = document.querySelector('.dnb-input__clear-button')

    // Type some text
    await userEvent.type(inputElement, 'test value')

    expect(inputElement.value).toBe('test value')
    expect(onClear).toHaveBeenCalledTimes(0)

    // Click clear button
    fireEvent.click(clearElement)

    expect(inputElement.value).toBe('')
    expect(onClear).toHaveBeenCalledTimes(1)
    expect(onClear).toHaveBeenCalledWith(
      expect.objectContaining({
        value: '',
        previousValue: 'test value',
        event: expect.any(Object),
      })
    )
  })

  it('should support "preventSelection"', async () => {
    render(<Autocomplete data={mockData} preventSelection />)

    const input = document.querySelector('input')
    await userEvent.type(input, 'aa')

    expect(input).toHaveValue('aa')

    {
      await waitFor(() => {
        const options = document.querySelectorAll('[role="option"]')
        expect(options.length).toBeGreaterThan(0)
      })
      const options = document.querySelectorAll('[role="option"]')
      expect(options[0]).toHaveTextContent('AA c')
      expect(options[1]).toHaveTextContent('Vis alt')

      await userEvent.click(options[0])
    }

    expect(
      document.querySelector('.dnb-drawer-list__option--selected')
    ).not.toBeInTheDocument()

    await userEvent.click(input)

    expect(
      document.querySelector('.dnb-drawer-list__option--selected')
    ).not.toBeInTheDocument()

    {
      const options = document.querySelectorAll('[role="option"]')
      expect(options[0]).toHaveTextContent('AA c')
      expect(options[1]).toHaveTextContent('Vis alt')
    }
  })

  describe('input blur', () => {
    const mainElement = () => document.querySelector('.dnb-autocomplete')
    const inputElement = () =>
      document.querySelector('.dnb-input__input') as HTMLInputElement
    const inputComponent = () => document.querySelector('.dnb-input')
    const listElement = () =>
      document.querySelector('.dnb-autocomplete__list')
    const optionElement = () =>
      document.querySelector('li.dnb-drawer-list__option')
    const focusElement = () =>
      document.querySelector('li.dnb-drawer-list__option--focus')
    const selectedElement = () =>
      document.querySelector('li.dnb-drawer-list__option--selected')

    it.each([
      ['Tab', () => userEvent.tab()],
      ['click', () => userEvent.click(document.querySelector('#after'))],
    ] as const)(
      'keeps async results closed when they arrive after leaving with %s',
      async (_, leave) => {
        let events: Parameters<AutocompleteAllProps['onType']>[0]
        render(
          <>
            <Autocomplete
              {...mockProps}
              mode="async"
              onType={(event) => {
                events = event
                event.showIndicator()
              }}
            />
            <button id="after">After</button>
          </>
        )

        await userEvent.type(inputElement(), 'in')
        await leave()
        expect(document.querySelector('#after')).toHaveFocus()

        act(() => {
          events.updateData(['Input'])
          events.hideIndicator()
        })

        expect(inputElement()).toHaveAttribute('aria-expanded', 'false')
        expect(optionElement()).not.toBeInTheDocument()

        await userEvent.click(inputElement())
        await userEvent.type(inputElement(), 'p')
        act(() => {
          events.updateData(['Input'])
        })
        expect(inputElement()).toHaveAttribute('aria-expanded', 'true')
        expect(optionElement()).toHaveTextContent('Input')
      }
    )

    it('should emit with empty value', async () => {
      const onBlur = vi.fn()

      render(
        <Autocomplete onBlur={onBlur} data={mockData} {...mockProps} />
      )

      await userEvent.type(inputElement(), '{Space}')

      expect(mainElement().classList).toContain('dnb-autocomplete--open')
      expect(optionElement()).toBeInTheDocument()
      expect(focusElement()).not.toBeInTheDocument()
      expect(inputComponent()).toHaveAttribute('data-input-state', 'focus')
      expect(onBlur).toHaveBeenCalledTimes(0)
      expect(onBlur).toHaveBeenCalledTimes(0)

      fireEvent.blur(inputElement())
      keyDownOnInput('Enter')

      expect(mainElement().classList).not.toContain(
        'dnb-autocomplete--open'
      )
      expect(inputElement()).toHaveValue('')
      expect(inputComponent()).toHaveAttribute(
        'data-input-state',
        'initial'
      )
      expect(onBlur).toHaveBeenCalledTimes(1)
      expect(onBlur).toHaveBeenCalledTimes(1)
      expect(onBlur).toHaveBeenLastCalledWith(
        expect.objectContaining({ value: '' })
      )
    })

    it('should clear input value', () => {
      render(<Autocomplete data={mockData} {...mockProps} />)

      fireEvent.focus(inputElement())
      keyDownOnInput('Enter')
      keyDownOnInput('ArrowDown')
      keyDownOnInput('Enter')

      fireEvent.blur(inputElement())

      expect(inputElement()).toHaveValue('AA c')

      fireEvent.blur(inputElement())

      fireEvent.focus(inputElement())
      fireEvent.change(inputElement(), {
        target: { value: '' },
      })
      fireEvent.blur(inputElement())

      expect(inputElement()).toHaveValue('')
    })

    it('should not emit on submit button press', () => {
      const onBlur = vi.fn()

      render(
        <Autocomplete
          showSubmitButton
          onBlur={onBlur}
          data={mockData}
          {...mockProps}
        />
      )

      const submitElement = () =>
        document.querySelector(
          'button.dnb-input__submit-button__button:not(.dnb-input__clear-button)'
        )
      const { submitButtonTitle } = locales['nb-NO'].Autocomplete

      expect(submitElement()).toHaveAccessibleName(submitButtonTitle)

      fireEvent.focus(inputElement())
      keyDownOnInput('Enter')

      expect(mainElement().classList).toContain('dnb-autocomplete--open')
      expect(submitElement()).toHaveAccessibleName(submitButtonTitle)

      fireEvent.click(submitElement())

      expect(mainElement().classList).not.toContain(
        'dnb-autocomplete--open'
      )
      expect(submitElement()).toHaveAccessibleName(submitButtonTitle)
      expect(inputComponent()).toHaveAttribute('data-input-state', 'focus')

      fireEvent.click(submitElement())

      expect(mainElement().classList).toContain('dnb-autocomplete--open')
      expect(inputComponent()).toHaveAttribute('data-input-state', 'focus')
      expect(onBlur).toHaveBeenCalledTimes(0)
      expect(onBlur).toHaveBeenCalledTimes(0)

      fireEvent.blur(inputElement())

      expect(inputComponent()).toHaveAttribute(
        'data-input-state',
        'initial'
      )
      expect(onBlur).toHaveBeenCalledTimes(1)
      expect(onBlur).toHaveBeenCalledTimes(1)
      expect(onBlur).toHaveBeenLastCalledWith(
        expect.objectContaining({ value: '' })
      )
    })

    it('should include custom input value and not emit on input enter key', async () => {
      const onBlur = vi.fn()

      render(
        <Autocomplete onBlur={onBlur} data={mockData} {...mockProps} />
      )

      fireEvent.focus(inputElement())
      keyDownOnInput('Enter')

      expect(mainElement().classList).toContain('dnb-autocomplete--open')

      fireEvent.change(inputElement(), {
        target: { value: 'invalid' },
      })

      expect(optionElement()).toBeInTheDocument()
      expect(focusElement()).not.toBeInTheDocument()
      expect(selectedElement()).not.toBeInTheDocument()

      keyDownOnInput('Enter')

      expect(mainElement().classList).not.toContain(
        'dnb-autocomplete--open'
      )
      expect(optionElement()).not.toBeInTheDocument()
      expect(focusElement()).not.toBeInTheDocument()
      expect(selectedElement()).not.toBeInTheDocument()
      expect(inputElement()).toHaveValue('invalid')
      expect(inputComponent()).toHaveAttribute('data-input-state', 'focus')

      expect(onBlur).toHaveBeenCalledTimes(0)
      expect(onBlur).toHaveBeenCalledTimes(0)

      await act(() => wait(1)) // wait for reserveActivityHandler to stop blocking blur events
      fireEvent.blur(inputElement())

      expect(onBlur).toHaveBeenCalledTimes(1)
      expect(onBlur).toHaveBeenCalledTimes(1)
      expect(onBlur).toHaveBeenLastCalledWith(
        expect.objectContaining({
          value: 'invalid',
          dataList: [
            expect.objectContaining({ content: 'Ingen alternativer' }),
          ],
        })
      )
      expect(inputComponent()).toHaveAttribute(
        'data-input-state',
        'initial'
      )
    })

    it('should not emit on item selection with enter key', async () => {
      const onBlur = vi.fn()

      render(
        <Autocomplete onBlur={onBlur} data={mockData} {...mockProps} />
      )

      fireEvent.focus(inputElement())
      keyDownOnInput('Enter')
      keyDownOnInput('ArrowDown')

      expect(mainElement().classList).toContain('dnb-autocomplete--open')
      expect(optionElement()).toBeInTheDocument()
      expect(focusElement()).toBeInTheDocument()
      expect(selectedElement()).not.toBeInTheDocument()

      fireEvent.keyDown(listElement(), {
        key: 'Enter',
      })

      expect(mainElement().classList).not.toContain(
        'dnb-autocomplete--open'
      )
      expect(inputElement()).toHaveValue('AA c')

      keyDownOnInput('Enter')

      expect(mainElement().classList).toContain('dnb-autocomplete--open')
      expect(optionElement()).toBeInTheDocument()
      expect(focusElement()).toBeInTheDocument()
      expect(selectedElement()).toBeInTheDocument()

      keyDownOnInput('Enter')

      expect(mainElement().classList).not.toContain(
        'dnb-autocomplete--open'
      )
      expect(inputComponent()).toHaveAttribute('data-input-state', 'focus')

      await act(() => wait(1))

      expect(onBlur).toHaveBeenCalledTimes(0)
      expect(onBlur).toHaveBeenCalledTimes(0)

      fireEvent.blur(inputElement())

      expect(onBlur).toHaveBeenCalledTimes(1)
      expect(onBlur).toHaveBeenCalledTimes(1)
      expect(onBlur).toHaveBeenLastCalledWith(
        expect.objectContaining({
          value: 'AA c',
          dataList: [
            expect.objectContaining({ content: 'AA c' }),
            expect.anything(),
            expect.anything(),
          ],
        })
      )
      expect(inputComponent()).toHaveAttribute(
        'data-input-state',
        'initial'
      )
    })

    it('should not emit on item selection with mouse click', async () => {
      const onBlur = vi.fn()

      render(
        <Autocomplete onBlur={onBlur} data={mockData} {...mockProps} />
      )

      fireEvent.focus(inputElement())
      keyDownOnInput('Enter')
      keyDownOnInput('ArrowDown')

      expect(mainElement().classList).toContain('dnb-autocomplete--open')
      expect(optionElement()).toBeInTheDocument()
      expect(focusElement()).toBeInTheDocument()
      expect(selectedElement()).not.toBeInTheDocument()

      fireEvent.click(focusElement())

      expect(onBlur).toHaveBeenCalledTimes(0)
      expect(onBlur).toHaveBeenCalledTimes(0)

      expect(mainElement().classList).not.toContain(
        'dnb-autocomplete--open'
      )
      expect(inputComponent()).toHaveAttribute('data-input-state', 'focus')
      expect(inputElement()).toHaveValue('AA c')

      keyDownOnInput('Enter')

      expect(mainElement().classList).toContain('dnb-autocomplete--open')
      expect(optionElement()).toBeInTheDocument()
      expect(focusElement()).toBeInTheDocument()
      expect(selectedElement()).toBeInTheDocument()

      keyDownOnInput('Enter')

      await act(() => wait(1))

      expect(mainElement().classList).not.toContain(
        'dnb-autocomplete--open'
      )
      expect(inputComponent()).toHaveAttribute('data-input-state', 'focus')
      expect(onBlur).toHaveBeenCalledTimes(0)
      expect(onBlur).toHaveBeenCalledTimes(0)

      fireEvent.blur(inputElement())

      expect(onBlur).toHaveBeenCalledTimes(1)
      expect(onBlur).toHaveBeenCalledTimes(1)
      expect(onBlur).toHaveBeenLastCalledWith(
        expect.objectContaining({
          value: 'AA c',
          dataList: [
            expect.objectContaining({ content: 'AA c' }),
            expect.anything(),
            expect.anything(),
          ],
        })
      )
      expect(inputComponent()).toHaveAttribute(
        'data-input-state',
        'initial'
      )
    })

    it('should dismiss focus only on blur', () => {
      const onChange = vi.fn()

      render(
        <Autocomplete onChange={onChange} data={mockData} {...mockProps} />
      )

      const inputElement = document.querySelector('input')

      expect(document.querySelector('.dnb-input')).toHaveAttribute(
        'data-input-state',
        'virgin'
      )

      fireEvent.focus(inputElement)

      fireEvent.keyDown(inputElement, {
        key: 'Enter',
      })

      expect(document.querySelector('.dnb-input')).toHaveAttribute(
        'data-input-state',
        'focus'
      )

      fireEvent.keyDown(inputElement, {
        key: 'Enter',
      })
    })
  })

  describe('onSubmit', () => {
    it('should call onSubmit when pressing Enter with no active item', () => {
      const onSubmit = vi.fn()

      render(
        <Autocomplete onSubmit={onSubmit} data={mockData} {...mockProps} />
      )

      const input = document.querySelector('.dnb-input__input')

      fireEvent.focus(input)
      fireEvent.keyDown(input, { key: 'Enter' })

      expect(onSubmit).toHaveBeenCalledTimes(1)
      expect(onSubmit).toHaveBeenLastCalledWith(
        expect.objectContaining({
          value: '',
          event: expect.objectContaining({ type: 'keydown' }),
        })
      )
    })

    it('should call onSubmit with the current input value', () => {
      const onSubmit = vi.fn()

      render(
        <Autocomplete onSubmit={onSubmit} data={mockData} {...mockProps} />
      )

      const input = document.querySelector('.dnb-input__input')

      fireEvent.focus(input)
      fireEvent.change(input, { target: { value: 'search text' } })
      fireEvent.keyDown(input, { key: 'Enter' })

      expect(onSubmit).toHaveBeenCalledTimes(1)
      expect(onSubmit).toHaveBeenLastCalledWith(
        expect.objectContaining({
          value: 'search text',
        })
      )
    })

    it('should not call onSubmit when an item is active via arrow key', () => {
      const onSubmit = vi.fn()

      render(
        <Autocomplete onSubmit={onSubmit} data={mockData} {...mockProps} />
      )

      const input = document.querySelector('.dnb-input__input')

      fireEvent.focus(input)
      fireEvent.keyDown(input, { key: 'Enter' }) // open dropdown
      fireEvent.keyDown(input, { key: 'ArrowDown' }) // activate first item

      onSubmit.mockClear()

      fireEvent.keyDown(
        document.querySelector('.dnb-autocomplete__list'),
        { key: 'Enter' }
      )

      expect(onSubmit).not.toHaveBeenCalled()
    })

    it('should include event methods in the onSubmit callback', () => {
      const onSubmit = vi.fn()

      render(
        <Autocomplete onSubmit={onSubmit} data={mockData} {...mockProps} />
      )

      const input = document.querySelector('.dnb-input__input')

      fireEvent.focus(input)
      fireEvent.keyDown(input, { key: 'Enter' })

      expect(onSubmit).toHaveBeenCalledTimes(1)
      expect(onSubmit).toHaveBeenLastCalledWith(
        expect.objectContaining({
          dataList: expect.anything(),
          updateData: expect.any(Function),
          focusInput: expect.any(Function),
          setVisible: expect.any(Function),
          setHidden: expect.any(Function),
        })
      )
    })
  })

  it('gets valid element when inputRef is function', () => {
    const ref: RefObject<HTMLInputElement | null> = { current: null }

    const refFn = (elem: HTMLInputElement) => {
      ref.current = elem
    }

    render(<Autocomplete id="unique" inputRef={refFn} />)

    expect(ref.current.getAttribute('id')).toBe('unique')
    expect(ref.current.tagName).toBe('INPUT')
  })

  it('should change input value when prop changes', () => {
    const { rerender } = render(<Autocomplete inputValue="first value" />)

    const input = document.querySelector('input')

    expect(input.value).toBe('first value')

    rerender(<Autocomplete inputValue="second value" />)

    expect(input.value).toBe('second value')
  })

  it('should clear/reset input value when prop changes to empty string', () => {
    const { rerender } = render(<Autocomplete inputValue="first value" />)

    const input = document.querySelector('input')

    expect(input.value).toBe('first value')

    rerender(<Autocomplete inputValue="" />)

    expect(input.value).toBe('')
  })

  it('should show the whole list when clicking the input after item selection', async () => {
    render(<Autocomplete data={mockData} />)

    const input = document.querySelector('input')

    await userEvent.click(input)

    await waitFor(() => {
      expect(screen.getAllByRole('option')).toHaveLength(3)
    })

    await userEvent.type(input, 'aa')

    await waitFor(() => {
      expect(screen.getAllByRole('option')).toHaveLength(2)
    })

    fireEvent.click(screen.getAllByRole('option')[0])
    await userEvent.click(input)

    await waitFor(() => {
      expect(screen.getAllByRole('option')).toHaveLength(3)
    })
  })

  it('should hide the list if noOptions is false and no options are available', async () => {
    render(
      <Autocomplete
        noOptions={false}
        data={[
          { selectedKey: 1, content: 'A' },
          { selectedKey: 2, content: 'B' },
          { selectedKey: 3, content: 'C' },
          { selectedKey: 4, content: 'D' },
        ]}
      />
    )

    const input = document.querySelector('input')

    await userEvent.click(input)
    expect(screen.getAllByRole('option')).toHaveLength(4)
    expect(
      document.querySelector('.dnb-drawer-list__options')
    ).toBeInTheDocument()

    await userEvent.type(input, 'A')
    expect(screen.getAllByRole('option')).toHaveLength(2)
    expect(
      document.querySelector('.dnb-drawer-list__options')
    ).toBeInTheDocument()

    await userEvent.type(input, '{Backspace}F')

    expect(
      document.querySelector('.dnb-drawer-list__options')
    ).not.toBeInTheDocument()
  })

  it('should open and search after clearing input following selection', async () => {
    const movies = [
      'The Shawshank Redemption',
      'The Godfather',
      'The Dark Knight',
    ]

    render(<Autocomplete data={movies} {...mockProps} />)

    const input = document.querySelector('input') as HTMLInputElement

    // Open
    await userEvent.click(input)
    expect(screen.getAllByRole('option')).toHaveLength(3)

    // Type to match only Shawshank
    await userEvent.type(input, 'sha')
    expect(screen.getAllByRole('option')[0].textContent).toBe(
      'The Shawshank Redemption'
    )

    // Select the first item by clicking
    fireEvent.click(screen.getAllByRole('option')[0])

    // Ensure it is selected and drawer is closed
    await waitFor(() => {
      expect(input.value).toBe('The Shawshank Redemption')
      expect(
        document.querySelector('.dnb-drawer-list__options')
      ).not.toBeInTheDocument()
    })

    // Clear input (simulate user erasing the text)
    await userEvent.clear(input)
    expect(input.value).toBe('')

    expect(screen.getAllByRole('option')[0].textContent).toBe(
      'The Shawshank Redemption'
    )

    // Now type a valid query again
    await userEvent.type(input, 'the godfather')

    // Expect the drawer to open and show matching option
    expect(screen.getAllByRole('option')[0].textContent).toBe(
      'The Godfather'
    )

    // And allow selecting it
    await userEvent.click(screen.getAllByRole('option')[0])

    await waitFor(() => {
      expect(input.value).toBe('The Godfather')
    })
  })

  it('should close dropdown when selecting an option with Enter after arrow key navigation', async () => {
    render(<Autocomplete data={['AA', 'BB', 'CC']} {...mockProps} />)

    const input = document.querySelector(
      '.dnb-input__input'
    ) as HTMLInputElement

    // Open the dropdown
    keyDownOnInput('ArrowDown')

    expect(
      document.querySelector('.dnb-drawer-list__options')
    ).toBeInTheDocument()

    // Navigate to first option
    keyDownOnInput('ArrowDown')

    // Press Enter to select
    keyDownOnInput('Enter')

    // Wait for all deferred callbacks
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 100))
    })

    // Dropdown should stay closed
    expect(
      document.querySelector('.dnb-drawer-list__options')
    ).not.toBeInTheDocument()

    // Value should be selected
    expect(input.value).toBe('AA')
  })

  it('should close dropdown when selecting with Enter and openOnFocus is true', async () => {
    render(
      <Autocomplete data={['AA', 'BB', 'CC']} openOnFocus {...mockProps} />
    )

    const input = document.querySelector(
      '.dnb-input__input'
    ) as HTMLInputElement

    // Focus opens the dropdown with openOnFocus
    fireEvent.focus(input)

    expect(
      document.querySelector('.dnb-drawer-list__options')
    ).toBeInTheDocument()

    // Navigate to first option
    keyDownOnInput('ArrowDown')

    // Press Enter to select
    keyDownOnInput('Enter')

    // Wait for all deferred callbacks
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 100))
    })

    // Dropdown should stay closed
    expect(
      document.querySelector('.dnb-drawer-list__options')
    ).not.toBeInTheDocument()

    // Value should be selected
    expect(input.value).toBe('AA')
  })

  it('should reopen dropdown with options when typing after Enter key selection', async () => {
    render(<Autocomplete data={['AA', 'AB', 'BB']} {...mockProps} />)

    const input = document.querySelector(
      '.dnb-input__input'
    ) as HTMLInputElement

    // Open the dropdown
    keyDownOnInput('ArrowDown')

    // Navigate to first option and select with Enter
    keyDownOnInput('ArrowDown')
    keyDownOnInput('Enter')

    // Wait for deferred refocus
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 100))
    })

    // Dropdown should be closed and value selected
    expect(input.value).toBe('AA')
    expect(
      document.querySelector('.dnb-drawer-list__options')
    ).not.toBeInTheDocument()

    // Clear and type a new search
    await userEvent.clear(input)
    await userEvent.type(input, 'B')

    // Dropdown should reopen with matching options
    expect(
      document.querySelector('.dnb-drawer-list__options')
    ).toBeInTheDocument()

    const options = document.querySelectorAll(
      '.dnb-drawer-list__option:not(.dnb-autocomplete__show-all)'
    )
    expect(options.length).toBe(1)
    expect(options[0].textContent).toBe('BB')
  })

  it('should not reopen the drawer when the data prop changes (new reference) after a selection', async () => {
    const onChange = vi.fn()

    function Parent() {
      const [data, setData] = useState(['AA', 'AB', 'BB'])

      return (
        <Autocomplete
          {...mockProps}
          data={data}
          onChange={(...args) => {
            onChange(...args)
            // Simulate an async data fetch triggered by the selection that
            // returns a new array reference after the input regains focus.
            setTimeout(() => {
              setData(['AA', 'AB', 'BB'])
            }, 10)
          }}
        />
      )
    }

    render(<Parent />)

    const input = document.querySelector(
      '.dnb-input__input'
    ) as HTMLInputElement

    keyDownOnInput('ArrowDown')
    expect(
      document.querySelector('.dnb-drawer-list__options')
    ).toBeInTheDocument()

    fireEvent.click(document.querySelector('li.dnb-drawer-list__option'))

    // Let the deferred refocus (0ms) and the simulated fetch (10ms) settle.
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 50))
    })

    expect(onChange).toHaveBeenCalledTimes(1)
    expect(input.value).toBe('AA')
    expect(
      document.querySelector('.dnb-drawer-list__options')
    ).not.toBeInTheDocument()
  })

  it.each([false, true])(
    'should not reopen the drawer when the parent passes a new data reference after selection with preventSelection=%s',
    async (preventSelection) => {
      function Parent() {
        const [, forceRender] = useState(0)

        // New array reference on every render, mimicking Field.Selection.
        const data = ['AA', 'AB', 'BB'].map((item) => item)

        return (
          <Autocomplete
            {...mockProps}
            data={data}
            preventSelection={preventSelection}
            onChange={() => {
              setTimeout(() => forceRender((n) => n + 1), 10)
            }}
          />
        )
      }

      render(<Parent />)

      keyDownOnInput('ArrowDown')
      expect(
        document.querySelector('.dnb-drawer-list__options')
      ).toBeInTheDocument()

      fireEvent.click(document.querySelector('li.dnb-drawer-list__option'))

      await act(async () => {
        await new Promise((resolve) => setTimeout(resolve, 50))
      })

      expect(
        document.querySelector('.dnb-drawer-list__options')
      ).not.toBeInTheDocument()
    }
  )

  it('should not reopen the drawer when the data prop changes after typing and selecting with the keyboard', async () => {
    function Parent() {
      const [data, setData] = useState(['AA', 'AB', 'BB'])

      return (
        <Autocomplete
          {...mockProps}
          data={data}
          onChange={() => {
            // Simulate an async data fetch triggered by the selection.
            setTimeout(() => {
              setData(['AA', 'AB', 'BB'])
            }, 10)
          }}
        />
      )
    }

    render(<Parent />)

    const input = document.querySelector(
      '.dnb-input__input'
    ) as HTMLInputElement

    // Type to filter, then select the highlighted item with the keyboard.
    // The typed value persists (no blur), which is what previously caused
    // the reopen via the updateData filter path.
    await userEvent.type(input, 'A')
    expect(
      document.querySelector('.dnb-drawer-list__options')
    ).toBeInTheDocument()

    keyDownOnInput('ArrowDown')
    keyDownOnInput('Enter')

    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 50))
    })

    expect(input.value).toBe('AA')
    expect(
      document.querySelector('.dnb-drawer-list__options')
    ).not.toBeInTheDocument()
  })

  it('should open the drawer when the data prop fills on focus (no prior selection)', async () => {
    // Mirrors SelectCountry/SelectCurrency, which fill the data on focus and
    // rely on the drawer opening from that data change while focused.
    function Parent() {
      const [data, setData] = useState<string[]>([])

      return (
        <Autocomplete
          {...mockProps}
          data={data}
          onFocus={() => {
            setData(['AA', 'AB', 'BB'])
          }}
        />
      )
    }

    render(<Parent />)

    const input = document.querySelector(
      '.dnb-input__input'
    ) as HTMLInputElement

    fireEvent.focus(input)

    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 50))
    })

    expect(
      document.querySelector('.dnb-drawer-list__options')
    ).toBeInTheDocument()
    expect(
      document.querySelectorAll(
        '.dnb-drawer-list__option:not(.dnb-autocomplete__show-all)'
      )
    ).toHaveLength(3)
  })

  it('should open and search after clearing input following keyboard selection', async () => {
    const movies = [
      'The Shawshank Redemption',
      'The Godfather',
      'The Dark Knight',
    ]

    render(<Autocomplete data={movies} {...mockProps} />)

    const input = document.querySelector('input') as HTMLInputElement

    // Open and search
    await userEvent.click(input)
    await userEvent.type(input, 'sha')
    expect(screen.getAllByRole('option')[0].textContent).toBe(
      'The Shawshank Redemption'
    )

    // Move focus to list and select with Enter, like other tests do
    keyDownOnInput('Enter')
    keyDownOnInput('ArrowDown')
    const list = document.querySelector('.dnb-autocomplete__list')
    fireEvent.keyDown(list, { key: 'Enter' }) // selects

    // Ensure it is selected and drawer is closed
    expect(input.value).toBe('The Shawshank Redemption')
    expect(
      document.querySelector('.dnb-drawer-list__options')
    ).not.toBeInTheDocument()

    // Clear input and search again
    await userEvent.clear(input)

    expect(screen.getAllByRole('option')[0].textContent).toBe(
      'The Shawshank Redemption'
    )

    await userEvent.type(input, 'the godfather')

    expect(screen.getAllByRole('option')[0].textContent).toBe(
      'The Godfather'
    )
  })

  describe('groups', () => {
    beforeEach(() => {
      global.console.log = vi.fn()
    })
    const dataProp: DrawerListDataArray = [
      { groupIndex: 0, content: 'Item 0.1' },
      { groupIndex: 0, content: 'Item 0.2' },
      { groupIndex: 1, content: 'Item 1.1' },
      { groupIndex: 2, content: 'Item 2.1' },
      { groupIndex: 3, content: 'Item 3.1' },
    ]

    const groupsProp: DrawerListGroupTitles = [
      'First',
      'Second',
      'Third',
      'Fourth',
    ]

    it('renders groups', async () => {
      render(
        <Autocomplete
          noAnimation={true}
          data={dataProp}
          groups={groupsProp}
        />
      )

      const input = document.querySelector(
        '.dnb-autocomplete .dnb-input__input'
      )
      await userEvent.click(input)

      const groupsUL = document.querySelectorAll('.dnb-drawer-list__group')
      expect(groupsUL.length).toBe(4)
      expect(
        groupsUL[0].querySelector('.dnb-drawer-list__group-title')
          .textContent
      ).toBe('First')
      expect(
        groupsUL[1].querySelector('.dnb-drawer-list__group-title')
          .textContent
      ).toBe('Second')
      expect(
        groupsUL[2].querySelector('.dnb-drawer-list__group-title')
          .textContent
      ).toBe('Third')
      expect(
        groupsUL[3].querySelector('.dnb-drawer-list__group-title')
          .textContent
      ).toBe('Fourth')

      const options = document.querySelectorAll('.dnb-drawer-list__option')
      expect(options.length).toBe(5)

      expect(
        groupsUL[0].querySelectorAll('.dnb-drawer-list__option')[0]
          .textContent
      ).toBe('Item 0.1')
      expect(
        groupsUL[0].querySelectorAll('.dnb-drawer-list__option')[1]
          .textContent
      ).toBe('Item 0.2')
      expect(
        groupsUL[1].querySelectorAll('.dnb-drawer-list__option')[0]
          .textContent
      ).toBe('Item 1.1')
      expect(
        groupsUL[2].querySelectorAll('.dnb-drawer-list__option')[0]
          .textContent
      ).toBe('Item 2.1')
      expect(
        groupsUL[3].querySelectorAll('.dnb-drawer-list__option')[0]
          .textContent
      ).toBe('Item 3.1')
    })

    it('uses default title for groups missing title', async () => {
      render(
        <Autocomplete
          noAnimation={true}
          data={dataProp}
          groups={[undefined, undefined, 'Third']}
        />
      )

      const input = document.querySelector(
        '.dnb-autocomplete .dnb-input__input'
      )
      await userEvent.click(input)

      const groupsUL = document.querySelectorAll(
        '.dnb-drawer-list__group-title'
      )
      expect(groupsUL.length).toBe(4)

      expect(groupsUL[0].textContent).toBe(nbNO.defaultGroupSR)
      expect(groupsUL[0].classList).toContain('dnb-sr-only')

      expect(groupsUL[1].textContent).toBe(nbNO.missingGroup + ' 2')
      expect(groupsUL[1].classList).not.toContain('dnb-sr-only')

      expect(groupsUL[2].textContent).toBe('Third')
      expect(groupsUL[2].classList).not.toContain('dnb-sr-only')

      expect(groupsUL[3].textContent).toBe(nbNO.missingGroup + ' 4')
      expect(groupsUL[3].classList).not.toContain('dnb-sr-only')

      expect(global.console.log).toHaveBeenCalledWith(
        expect.stringContaining('Eufemia'),
        `Missing group title for groupIndex: 1`
      )
      expect(global.console.log).toHaveBeenCalledWith(
        expect.stringContaining('Eufemia'),
        `Missing group title for groupIndex: 3`
      )
    })

    it('adds group for items without group index', async () => {
      render(
        <Autocomplete
          noAnimation={true}
          data={[...dataProp, { content: 'Item without groupIndex' }]}
          groups={groupsProp}
        />
      )

      const input = document.querySelector(
        '.dnb-autocomplete .dnb-input__input'
      )
      await userEvent.click(input)

      const groups = document.querySelectorAll('.dnb-drawer-list__group')
      expect(groups.length).toBe(5)

      const finalGroupTitle = groups[4].querySelector(
        '.dnb-drawer-list__group-title'
      )
      expect(finalGroupTitle.textContent).toBe(nbNO.noGroupSR)
      expect(finalGroupTitle.classList).toContain('dnb-sr-only')

      const finalGroupItems = groups[4].querySelectorAll(
        '.dnb-drawer-list__option'
      )
      expect(finalGroupItems.length).toBe(1)
      expect(finalGroupItems[0].textContent).toBe(
        'Item without groupIndex'
      )
    })

    it('has correct options after filter', () => {
      const searchData = [
        { groupIndex: 0, content: 'Abed' },
        { groupIndex: 0, content: 'Better' },
        { groupIndex: 1, content: 'Ask' },
        { groupIndex: 2, content: 'Home Bug' },
        { groupIndex: 3, content: 'Another' },
      ]
      render(
        <Autocomplete
          groups={[undefined, 'One', 'Two']}
          data={searchData}
          showSubmitButton
          noAnimation={true}
        />
      )

      toggle()

      // First search
      fireEvent.change(document.querySelector('.dnb-input__input'), {
        target: { value: 'A' },
      })

      expect(
        document.querySelectorAll('ul.dnb-drawer-list__group').length
      ).toBe(4)

      let results = document.querySelectorAll(
        'li.dnb-drawer-list__option:not(.dnb-autocomplete__show-all)'
      )
      expect(results.length).toBe(3)
      expect(results[0].textContent).toBe(searchData[0].content)
      expect(results[1].textContent).toBe(searchData[2].content)
      expect(results[2].textContent).toBe(searchData[4].content)

      expect(
        document.querySelectorAll(
          'li.dnb-drawer-list__option.dnb-autocomplete__show-all'
        ).length
      ).toBe(1)

      // Second search
      fireEvent.change(document.querySelector('.dnb-input__input'), {
        target: { value: 'B' },
      })

      expect(
        document.querySelectorAll('ul.dnb-drawer-list__group').length
      ).toBe(3)

      results = document.querySelectorAll(
        'li.dnb-drawer-list__option:not(.dnb-autocomplete__show-all)'
      )
      expect(results.length).toBe(2)
      expect(results[0].textContent).toBe(searchData[1].content)
      expect(results[1].textContent).toBe(searchData[3].content)

      expect(
        document.querySelectorAll(
          'li.dnb-drawer-list__option.dnb-autocomplete__show-all'
        ).length
      ).toBe(1)

      // Third search
      fireEvent.change(document.querySelector('.dnb-input__input'), {
        target: { value: 'Be' },
      })

      expect(
        document.querySelectorAll('ul.dnb-drawer-list__group').length
      ).toBe(2)

      results = document.querySelectorAll(
        'li.dnb-drawer-list__option:not(.dnb-autocomplete__show-all)'
      )
      expect(results.length).toBe(1)
      expect(results[0].textContent).toBe(searchData[1].content)

      expect(
        document.querySelectorAll(
          'li.dnb-drawer-list__option.dnb-autocomplete__show-all'
        ).length
      ).toBe(1)

      // Fourth search
      fireEvent.change(document.querySelector('.dnb-input__input'), {
        target: { value: 'None' },
      })

      expect(
        document.querySelectorAll('ul.dnb-drawer-list__group').length
      ).toBe(0)

      const options = document.querySelectorAll(
        'li.dnb-drawer-list__option'
      )
      expect(options.length).toBe(1)
      expect(options[0].classList).toContain(
        'dnb-autocomplete__no-options'
      )
    })
  })

  it('adds class "dnb-drawer-list--no-divider" when noDivider prop is set', () => {
    render(<Autocomplete {...mockProps} data={mockData} open noDivider />)
    expect(document.querySelector('.dnb-drawer-list')).toHaveClass(
      'dnb-drawer-list--no-divider'
    )
  })
})

describe('Autocomplete inline', () => {
  const inlineProps: AutocompleteAllProps = {
    id: 'autocomplete-inline-id',
    inline: true,
    noAnimation: true,
  }

  it('renders the list persistently open in document flow without a portal', () => {
    render(<Autocomplete {...inlineProps} data={mockData} />)

    expect(document.querySelector('.dnb-drawer-list__portal')).toBeNull()
    expect(document.querySelector('.dnb-drawer-list--inline')).toBeTruthy()
    expect(document.querySelector('.dnb-drawer-list__list')).toHaveClass(
      'dnb-drawer-list__list--no-animation'
    )
    expect(document.querySelector('.dnb-drawer-list')).toHaveClass(
      'dnb-drawer-list--no-scroll-animation'
    )
    expect(
      document.querySelectorAll('li.dnb-drawer-list__option')
    ).toHaveLength(mockData.length)
  })

  it('renders the list during SSR', () => {
    const html = renderToString(
      <Autocomplete {...inlineProps} data={mockData} />
    )

    expect(html).toContain('dnb-drawer-list__options')
    expect(html).toContain('AA c')
    expect(html).toContain('aria-expanded="true"')
  })

  it('calls onOpen after mounting the SSR-visible list', () => {
    const onOpen = vi.fn()

    render(
      <Autocomplete {...inlineProps} data={mockData} onOpen={onOpen} />
    )

    expect(onOpen).toHaveBeenCalledTimes(1)
  })

  it('keeps the list interactive with skeleton={false} inside a skeleton Provider', () => {
    const onChange = vi.fn()

    render(
      <Provider skeleton>
        <Autocomplete
          {...inlineProps}
          skeleton={false}
          focusable
          data={mockData}
          onChange={onChange}
        />
      </Provider>
    )

    const ul = document.querySelector('ul.dnb-drawer-list__options')
    expect(ul).not.toHaveClass('dnb-skeleton')
    expect(ul.getAttribute('tabindex')).toBe('0')

    fireEvent.click(
      document.querySelectorAll('li.dnb-drawer-list__option')[1]
    )

    expect(onChange).toHaveBeenCalledTimes(1)
  })

  it('does not move focus on initial render', () => {
    render(<Autocomplete {...inlineProps} data={mockData} />)

    expect(document.activeElement).toBe(document.body)
  })

  it('does not move focus when inline data changes', async () => {
    const { rerender } = render(
      <Autocomplete {...inlineProps} data={[]} />
    )

    rerender(<Autocomplete {...inlineProps} data={mockData} />)

    await waitFor(() => {
      expect(
        document.querySelectorAll('li.dnb-drawer-list__option')
      ).toHaveLength(mockData.length)
    })
    expect(document.activeElement).toBe(document.body)
  })

  it('keeps the default overlay/portal behavior when inline is not set', () => {
    render(
      <Autocomplete id="autocomplete-default-id" open data={mockData} />
    )

    expect(document.querySelector('.dnb-drawer-list__portal')).toBeTruthy()
    expect(document.querySelector('.dnb-drawer-list--inline')).toBeNull()
  })

  it('does not render the submit/toggle button in inline mode', () => {
    render(
      <Autocomplete {...inlineProps} showSubmitButton data={mockData} />
    )

    expect(
      document.querySelector('button.dnb-input__submit-button__button')
    ).toBeNull()
    expect(document.querySelector('.dnb-sr-only button')).toBeNull()
  })

  it('filters options while typing in inline mode', () => {
    render(<Autocomplete {...inlineProps} data={mockData} />)

    fireEvent.change(document.querySelector('.dnb-input__input'), {
      target: { value: 'BB' },
    })

    const options = document.querySelectorAll(
      'li.dnb-drawer-list__option:not(.dnb-autocomplete__show-all)'
    )
    expect(options).toHaveLength(1)
    expect(options[0].textContent).toContain('BB')
  })

  it('filters an initial input value in inline mode', () => {
    render(
      <Autocomplete {...inlineProps} inputValue="BB" data={mockData} />
    )

    const options = document.querySelectorAll(
      'li.dnb-drawer-list__option:not(.dnb-autocomplete__show-all)'
    )
    expect(options).toHaveLength(1)
    expect(options[0].textContent).toContain('BB')
  })

  it('selects an option and keeps the list open in inline mode', () => {
    const onChange = vi.fn()
    render(
      <Autocomplete {...inlineProps} data={mockData} onChange={onChange} />
    )

    fireEvent.click(
      document.querySelectorAll('li.dnb-drawer-list__option')[1]
    )

    expect(onChange).toHaveBeenCalledTimes(1)
    expect(
      document.querySelectorAll('li.dnb-drawer-list__option').length
    ).toBeGreaterThan(0)
  })

  it('supports keyboard navigation and ARIA in inline mode', async () => {
    render(<Autocomplete {...inlineProps} data={mockData} />)

    const ul = document.querySelector('ul.dnb-drawer-list__options')
    const input = document.querySelector(
      '.dnb-input__input'
    ) as HTMLInputElement
    act(() => input.focus())

    keyDownOnInput('ArrowDown')

    await waitFor(() => {
      expect(ul.getAttribute('aria-activedescendant')).toBe(
        `option-${inlineProps.id}-0`
      )
    })

    keyDownOnInput('ArrowDown')

    await waitFor(() => {
      expect(ul.getAttribute('aria-activedescendant')).toBe(
        `option-${inlineProps.id}-1`
      )
    })
  })

  it('should validate with ARIA rules in inline mode', async () => {
    const result = render(
      <Autocomplete
        {...inlineProps}
        label="Autocomplete Label:"
        data={mockData}
      />
    )

    await waitForAnimationFrame()

    expect(await axeComponent(result)).toHaveNoViolations()
  })

  it('keeps a consistent expanded ARIA state with no matching options in inline mode', async () => {
    const result = render(
      <Autocomplete
        {...inlineProps}
        label="Autocomplete Label:"
        data={mockData}
      />
    )

    fireEvent.change(document.querySelector('.dnb-input__input'), {
      target: { value: 'zzzzz' },
    })

    const input = document.querySelector('.dnb-input__input')
    const noOptions = document.querySelector(
      'li.dnb-autocomplete__no-options'
    )

    // The no-options message is a list item, so the combobox stays expanded
    // and keeps pointing at a rendered listbox rather than a contradictory state.
    expect(noOptions).toBeTruthy()
    expect(input.getAttribute('aria-expanded')).toBe('true')
    expect(input.getAttribute('aria-controls')).toBe(
      `${inlineProps.id}-ul`
    )

    // aria-activedescendant must reference an existing option, not a stale index
    const activeDescendant = input.getAttribute('aria-activedescendant')
    expect(activeDescendant).toBe(`option-${inlineProps.id}-noOptions`)
    expect(document.getElementById(activeDescendant)).toBeTruthy()

    await waitForAriaLiveAnnouncement('Ingen alternativer')

    expect(await axeComponent(result)).toHaveNoViolations()
  })

  it('does not allow selection when disabled in inline mode', () => {
    const onChange = vi.fn()
    render(
      <Autocomplete
        {...inlineProps}
        disabled
        data={mockData}
        onChange={onChange}
      />
    )

    fireEvent.click(
      document.querySelectorAll('li.dnb-drawer-list__option')[1]
    )

    expect(onChange).not.toHaveBeenCalled()
  })

  it('does not ignore DrawerList events when inline mode is disabled', () => {
    render(
      <Autocomplete
        {...inlineProps}
        inline={false}
        disabled
        open
        data={mockData}
      />
    )

    expect(
      document.querySelector('li.dnb-drawer-list__option')
    ).not.toHaveClass('dnb-drawer-list__option--ignore')
  })

  it('supports inline from the global Provider context', () => {
    render(
      <Provider Autocomplete={{ inline: true }}>
        <Autocomplete data={mockData} />
      </Provider>
    )

    expect(document.querySelector('.dnb-drawer-list--inline')).toBeTruthy()
    expect(
      document.querySelectorAll('li.dnb-drawer-list__option')
    ).toHaveLength(mockData.length)
  })

  it('closes the list when inline is disabled at runtime', () => {
    const { rerender } = render(
      <Autocomplete {...inlineProps} data={mockData} />
    )

    rerender(
      <Autocomplete {...inlineProps} inline={false} data={mockData} />
    )

    expect(
      document.querySelectorAll('li.dnb-drawer-list__option')
    ).toHaveLength(0)
  })
})

describe('Autocomplete markup', () => {
  it('should validate with ARIA rules', async () => {
    const snapshotProps: AutocompleteAllProps = {
      label: 'Autocomplete Label:',
      status: 'status',
      statusState: 'error',
      statusProps: null,
      value: 2,
      open: true,
      showSubmitButton: true,
      noAnimation: true,
      skipPortal: true,
    }
    const result = render(
      <Autocomplete {...snapshotProps} data={mockData} />
    )

    await waitForAriaLiveAnnouncement('3 alternativer')

    expect(await axeComponent(result)).toHaveNoViolations()
  })

  it('should label the list with the input when there is no label', () => {
    render(<Autocomplete data={mockData} showSubmitButton noAnimation />)

    toggle()

    expect(
      document.querySelector('.dnb-drawer-list__options')
    ).toHaveAttribute(
      'aria-labelledby',
      document.querySelector('.dnb-input__input').id
    )
  })

  it('should have correct aria-activedescendant', async () => {
    render(<Autocomplete {...props} value={undefined} data={mockData} />)

    toggle()

    const ul = document.querySelector('ul.dnb-drawer-list__options')
    const input = document.querySelector(
      '.dnb-autocomplete .dnb-input__input'
    )

    // active descendant should be the first item when no item is focused
    expect(ul.getAttribute('aria-activedescendant')).toEqual(
      `option-${props.id}-0`
    )
    expect(input.getAttribute('aria-activedescendant')).toEqual(
      `option-${props.id}-0`
    )

    keyDownOnInput('ArrowDown')

    // active descendant is still the first item as that is focused now
    await waitFor(() => {
      expect(ul.getAttribute('aria-activedescendant')).toEqual(
        `option-${props.id}-0`
      )
      expect(input.getAttribute('aria-activedescendant')).toEqual(
        `option-${props.id}-0`
      )
    })

    keyDownOnInput('ArrowDown')

    // active descendant is now the second item as that is focused now
    await waitFor(() => {
      expect(ul.getAttribute('aria-activedescendant')).toEqual(
        `option-${props.id}-1`
      )
      expect(input.getAttribute('aria-activedescendant')).toEqual(
        `option-${props.id}-1`
      )
    })
  })
})

describe('Autocomplete with List item content', () => {
  const listData = [
    {
      selectedKey: 'accounts',
      selectedValue: 'Accounts',
      searchContent: 'Accounts Bills Savings',
      content: (
        <List.Item.Basic element="span">
          <List.Cell.Title element="span">Accounts</List.Cell.Title>
          <List.Cell.End element="span">Bills, Savings</List.Cell.End>
        </List.Item.Basic>
      ),
    },
    {
      selectedKey: 'loans',
      selectedValue: 'Loans',
      searchContent: 'Loans Mortgage Car',
      content: (
        <List.Item.Basic element="span">
          <List.Cell.Title element="span">Loans</List.Cell.Title>
          <List.Cell.End element="span">Mortgage, Car</List.Cell.End>
        </List.Item.Basic>
      ),
    },
  ]

  it('renders the List row and cells as spans inside the option', () => {
    render(
      <Autocomplete
        open
        noAnimation
        skipPortal
        data={listData}
        label="Choose account"
      />
    )

    const option = document.querySelector(
      'li.dnb-drawer-list__option:not(.dnb-autocomplete__show-all)'
    )

    expect(option.querySelectorAll('li')).toHaveLength(0)
    expect(option.querySelectorAll('div')).toHaveLength(0)

    const listItem = option.querySelector('.dnb-list__item')
    expect(listItem.tagName).toBe('SPAN')
    expect(listItem.querySelector('.dnb-list__item__title').tagName).toBe(
      'SPAN'
    )
    expect(listItem.querySelector('.dnb-list__item__end').tagName).toBe(
      'SPAN'
    )
  })

  it('renders the List title and cell content inside the option', () => {
    render(
      <Autocomplete
        open
        noAnimation
        skipPortal
        data={listData}
        label="Choose account"
      />
    )

    const option = document.querySelector(
      'li.dnb-drawer-list__option:not(.dnb-autocomplete__show-all)'
    )

    expect(
      option.querySelector('.dnb-list__item__title').textContent
    ).toContain('Accounts')
    expect(
      option.querySelector('.dnb-list__item__end').textContent
    ).toContain('Bills, Savings')
  })

  it('filters options by searchContent when typing', () => {
    render(
      <Autocomplete
        open
        noAnimation
        skipPortal
        data={listData}
        inputValue="loans"
        label="Choose account"
      />
    )

    const titles = Array.from(
      document.querySelectorAll(
        'li.dnb-drawer-list__option:not(.dnb-autocomplete__show-all) .dnb-list__item__title'
      )
    ).map((element) => element.textContent)

    expect(titles).toContain('Loans')
    expect(titles).not.toContain('Accounts')
  })

  it('shows the selectedValue in the input when an option is selected', () => {
    render(
      <Autocomplete
        open
        noAnimation
        skipPortal
        data={listData}
        label="Choose account"
      />
    )

    const input = document.querySelector('input') as HTMLInputElement

    fireEvent.click(
      document.querySelector(
        'li.dnb-drawer-list__option:not(.dnb-autocomplete__show-all)'
      )
    )

    // selectedValue is used as the input value, not the rich cell content
    expect(input.value).toBe('Accounts')
  })

  it('should validate with ARIA rules', async () => {
    const Comp = render(
      <Autocomplete
        open
        noAnimation
        skipPortal
        data={listData}
        label="Choose account"
      />
    )

    await waitForAriaLiveAnnouncement('2 alternativer')

    expect(await axeComponent(Comp)).toHaveNoViolations()
  })
})

describe('Autocomplete given input handlers', () => {
  it('should keep opening the list with ArrowDown when an onKeyDown is given', async () => {
    const onKeyDown = vi.fn()

    render(
      <Autocomplete data={mockData} {...mockProps} onKeyDown={onKeyDown} />
    )

    fireEvent.keyDown(document.querySelector('.dnb-input__input'), {
      key: 'ArrowDown',
    })

    expect(onKeyDown).toHaveBeenCalledTimes(1)
    await waitFor(() => {
      expect(document.querySelector('.dnb-autocomplete')).toHaveClass(
        'dnb-autocomplete--open'
      )
    })
  })

  it('should keep opening the list on mouse down when an onMouseDown is given', async () => {
    const onMouseDown = vi.fn()

    render(
      <Autocomplete
        data={mockData}
        {...mockProps}
        onMouseDown={onMouseDown}
      />
    )

    fireEvent.mouseDown(document.querySelector('.dnb-input__input'))

    expect(onMouseDown).toHaveBeenCalledTimes(1)
    await waitFor(() => {
      expect(document.querySelector('.dnb-autocomplete')).toHaveClass(
        'dnb-autocomplete--open'
      )
    })
  })
})

describe('Autocomplete onItemMouseEnter', () => {
  it('should call onItemMouseEnter when hovering a dropdown item', () => {
    const onItemMouseEnter = vi.fn()

    render(
      <Autocomplete
        onItemMouseEnter={onItemMouseEnter}
        data={mockData}
        {...mockProps}
      />
    )

    const input = document.querySelector('.dnb-input__input')
    fireEvent.focus(input)
    fireEvent.keyDown(input, { key: 'Enter' })

    const options = document.querySelectorAll('li.dnb-drawer-list__option')
    expect(options.length).toBeGreaterThan(0)

    fireEvent.mouseEnter(options[0])

    expect(onItemMouseEnter).toHaveBeenCalledTimes(1)
    expect(onItemMouseEnter).toHaveBeenLastCalledWith(
      expect.objectContaining({
        item: 0,
        data: 'AA c',
        event: expect.objectContaining({ type: 'mouseenter' }),
      })
    )
  })

  it('should return data object for complex items', () => {
    const onItemMouseEnter = vi.fn()

    render(
      <Autocomplete
        onItemMouseEnter={onItemMouseEnter}
        data={mockData}
        {...mockProps}
      />
    )

    const input = document.querySelector('.dnb-input__input')
    fireEvent.focus(input)
    fireEvent.keyDown(input, { key: 'Enter' })

    const options = document.querySelectorAll('li.dnb-drawer-list__option')

    fireEvent.mouseEnter(options[2])

    expect(onItemMouseEnter).toHaveBeenCalledTimes(1)
    expect(onItemMouseEnter).toHaveBeenLastCalledWith(
      expect.objectContaining({
        item: 2,
        data: expect.objectContaining({ content: ['CC', 'cc'] }),
      })
    )
  })

  it('should call onItemMouseEnter for each hovered item', () => {
    const onItemMouseEnter = vi.fn()

    render(
      <Autocomplete
        onItemMouseEnter={onItemMouseEnter}
        data={mockData}
        {...mockProps}
      />
    )

    const input = document.querySelector('.dnb-input__input')
    fireEvent.focus(input)
    fireEvent.keyDown(input, { key: 'Enter' })

    const options = document.querySelectorAll('li.dnb-drawer-list__option')

    fireEvent.mouseEnter(options[0])
    fireEvent.mouseEnter(options[1])

    expect(onItemMouseEnter).toHaveBeenCalledTimes(2)
    expect(onItemMouseEnter).toHaveBeenNthCalledWith(
      1,
      expect.objectContaining({ item: 0, data: 'AA c' })
    )
    expect(onItemMouseEnter).toHaveBeenNthCalledWith(
      2,
      expect.objectContaining({ item: 1, data: 'BB cc zethx' })
    )
  })
})

describe('Autocomplete scss', () => {
  it('has to match style dependencies css', () => {
    const css = loadScss(require.resolve('../style/deps.scss'))
    expect(css).toMatchSnapshot()
  })

  it('have to match default theme snapshot', () => {
    const css = loadScss(require.resolve('../style/dnb-autocomplete.scss'))
    expect(css).toMatchSnapshot()
  })
})

const expectDeprecationWarning = (
  log: ReturnType<typeof spyOnEufemiaWarn>,
  prop: string
) => {
  expect(log).toHaveBeenCalledWith(
    expect.anything(),
    expect.stringContaining(`Autocomplete: \`${prop}\` is deprecated.`)
  )
}

const keyDownOnInput = (key) => {
  fireEvent.keyDown(document.querySelector('.dnb-input__input'), {
    key,
  })
}

/**
 * AriaLive announces the text after a timeout and clears it after another
 * one. Wait for both, so they do not update the component outside of act.
 */
const waitForAriaLiveAnnouncement = async (text: string) => {
  const getAriaLive = () =>
    document.querySelector(
      '.dnb-aria-live[aria-live="assertive"]:not([hidden])'
    )

  await waitFor(() => {
    expect(getAriaLive()).toHaveTextContent(text)
  })
  await waitFor(() => {
    expect(getAriaLive()).toBeEmptyDOMElement()
  })
}

const dispatchKeyDown = (key) => {
  act(() => {
    document.dispatchEvent(
      new KeyboardEvent('keydown', {
        key,
      })
    )
  })
}

const toggle = () => {
  fireEvent.click(
    document.querySelector(
      'button.dnb-input__submit-button__button:not(.dnb-input__clear-button)'
    )
  )
}

const closeAndReopen = () => {
  const input = document.querySelector('.dnb-input__input')
  fireEvent.blur(input)
  fireEvent.focus(input)
  fireEvent.mouseDown(input)
}

describe('Autocomplete skeleton', () => {
  it('lets skeleton={false} override a skeleton Provider', () => {
    render(
      <Provider skeleton>
        <Autocomplete skeleton={false} data={['A']} />
      </Provider>
    )

    expect(document.querySelector('.dnb-skeleton')).toBeNull()
  })

  it('inherits the skeleton from the Provider', () => {
    render(
      <Provider skeleton>
        <Autocomplete data={['A']} />
      </Provider>
    )

    expect(document.querySelector('.dnb-input__icon')).toHaveClass(
      'dnb-skeleton'
    )
  })

  it('lets skeleton={false} override a skeleton Provider in the submit button', () => {
    render(
      <Provider skeleton>
        <Autocomplete skeleton={false} data={['A']} showSubmitButton />
      </Provider>
    )

    const button = document.querySelector(
      '.dnb-input__submit-button__button'
    )
    expect(document.querySelector('.dnb-skeleton')).toBeNull()
    expect(button).not.toBeDisabled()
  })

  it('inherits the skeleton from the Provider in the submit button', () => {
    render(
      <Provider skeleton>
        <Autocomplete data={['A']} showSubmitButton />
      </Provider>
    )

    expect(
      document.querySelector('.dnb-input__submit-button__button')
    ).toHaveClass('dnb-skeleton')
  })

  it('closes the open list when skeleton is enabled', () => {
    const { rerender } = render(
      <Autocomplete {...props} data={mockData} />
    )

    toggle()
    expect(document.querySelector('.dnb-autocomplete')).toHaveClass(
      'dnb-autocomplete--open'
    )

    rerender(<Autocomplete {...props} data={mockData} skeleton />)

    expect(document.querySelector('.dnb-autocomplete')).not.toHaveClass(
      'dnb-autocomplete--open'
    )
  })

  it('keeps the inline list open when skeleton is enabled', () => {
    const { rerender } = render(
      <Autocomplete inline noAnimation data={mockData} />
    )

    rerender(<Autocomplete inline noAnimation data={mockData} skeleton />)

    expect(document.querySelector('.dnb-autocomplete')).toHaveClass(
      'dnb-autocomplete--open'
    )
    expect(
      document.querySelector('ul.dnb-drawer-list__options')
    ).toHaveClass('dnb-skeleton')
  })
})
