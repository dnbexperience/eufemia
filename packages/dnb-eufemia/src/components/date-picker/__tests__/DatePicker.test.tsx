/**
 * DatePicker Test
 *
 */

import { StrictMode, useLayoutEffect, useState } from 'react'
import {
  act,
  fireEvent,
  render,
  waitFor,
  screen,
} from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { axeComponent, loadScss } from '../../../core/test-utils/testSetup'
import {
  addDays,
  addMonths,
  getDaysInMonth,
  isWeekend,
  isSameDay,
} from 'date-fns'
import type { DatePickerAllProps } from '../DatePicker'
import DatePicker from '../DatePicker'
import {
  toRange,
  dayOffset,
  getWeek,
  getMonth,
  getCalendar,
  makeDayObject,
} from '../DatePickerCalc'
import { Dialog } from '../../'
import Input from '../../Input'
import Button from '../../Button'
import Dropdown from '../../Dropdown'
import { Provider } from '../../../shared'
import svSE from '../../../shared/locales/sv-SE'
import enUS from '../../../shared/locales/en-US'
import nbNO from '../../../shared/locales/nb-NO'
import daDK from '../../../shared/locales/da-DK'
import * as helpers from '../../../shared/helpers'
import { getOsloDate } from '../../date-format/DateFormatUtils'
import Popover from '../../popover/Popover'

vi.setConfig({ testTimeout: 30e3 })

const defaultProps: DatePickerAllProps = {
  noAnimation: true,
  range: true,
  showInput: true,
  date: '1970-01-01T00:00:00.000Z',
  startDate: '2019-01-01T00:00:00.000Z',
  endDate: '2019-02-15T00:00:00.000Z',
}

async function typeInField(elem: Element, value: string) {
  const input = elem as HTMLInputElement
  await userEvent.click(input)
  input.setSelectionRange(0, input.value.length)
  await userEvent.keyboard(value)
}

const getSegmentedFields = (selector = '.dnb-input__input') =>
  Array.from(
    document.querySelectorAll(selector)
  ) as Array<HTMLInputElement>

const getDatePickerInputs = (selector = '.dnb-date-picker__input') =>
  Array.from(
    document.querySelectorAll(selector)
  ) as Array<HTMLInputElement>

const getDatePickerRoot = () =>
  document
    .querySelector('.dnb-date-picker__inner')
    ?.closest('.dnb-date-picker')

const getDatePickerTriggerButton = () =>
  getDatePickerRoot().querySelector(
    'button.dnb-input__submit-button__button, button.dnb-button'
  ) as HTMLButtonElement

const getAnnouncementElement = () =>
  document.querySelector('p.dnb-sr-only[aria-live="polite"]')

describe('DatePicker component', () => {
  it('renders with props as an object', () => {
    const props: DatePickerAllProps = {}

    render(<DatePicker {...props} />)
    expect(document.querySelector('input')).toBeInTheDocument()
  })

  it('has a disabled attribute, once we set disabled to true', () => {
    const { rerender } = render(<DatePicker showInput />)
    rerender(<DatePicker showInput disabled={true} />)
    const day = document.querySelector(
      '.dnb-date-picker__input--day'
    ) as HTMLInputElement
    const month = document.querySelector(
      '.dnb-date-picker__input--month'
    ) as HTMLInputElement
    const year = document.querySelector(
      '.dnb-date-picker__input--year'
    ) as HTMLInputElement
    expect(day).toHaveAttribute('aria-disabled', 'true')
    expect(month).toHaveAttribute('aria-disabled', 'true')
    expect(year).toHaveAttribute('aria-disabled', 'true')
    expect(
      document.querySelector('button.dnb-input__submit-button__button')
    ).toHaveAttribute('disabled')
  })

  it('keeps input sections focusable when skeleton is false and context skeleton is true', () => {
    render(
      <Provider skeleton>
        <DatePicker showInput skeleton={false} />
      </Provider>
    )

    const day = document.querySelector('.dnb-date-picker__input--day')

    expect(day).toHaveAttribute('tabindex', '0')
    expect(day).toHaveAttribute('aria-disabled', 'false')
  })

  it('closes the calendar when the Provider enables skeleton', () => {
    const { rerender } = render(
      <Provider skeleton={false}>
        <DatePicker showInput noAnimation />
      </Provider>
    )

    const button = document.querySelector(
      'button.dnb-input__submit-button__button'
    )
    fireEvent.click(button)
    expect(button).toHaveAttribute('aria-expanded', 'true')

    rerender(
      <Provider skeleton>
        <DatePicker showInput noAnimation />
      </Provider>
    )

    expect(button).toHaveAttribute('aria-expanded', 'false')
  })

  it('has correct state after "click" trigger', () => {
    render(<DatePicker {...defaultProps} />)

    fireEvent.click(
      document.querySelector('button.dnb-input__submit-button__button')
    )

    expect(
      document
        .querySelector('button.dnb-input__submit-button__button')

        .getAttribute('aria-expanded')
    ).toBe('true')

    expect(getDatePickerRoot().getAttribute('class')).toContain(
      'dnb-date-picker--open'
    )

    expect(getDatePickerRoot().classList).not.toContain(
      'dnb-date-picker--closed'
    )
  })

  it('does not show the popover arrow', () => {
    render(<DatePicker {...defaultProps} />)

    fireEvent.click(getDatePickerTriggerButton())

    expect(document.querySelector('.dnb-popover')).toBeInTheDocument()
    expect(
      document.querySelector('.dnb-popover__arrow')
    ).not.toBeInTheDocument()
  })

  it('will close the picker on click outside', async () => {
    render(<DatePicker {...defaultProps} />)

    await userEvent.click(
      document.querySelector('button.dnb-input__submit-button__button')
    )

    expect(
      document
        .querySelector('button.dnb-input__submit-button__button')
        .getAttribute('aria-expanded')
    ).toBe('true')

    expect(getDatePickerRoot().getAttribute('class')).toContain(
      'dnb-date-picker--open'
    )

    await userEvent.click(document.body)

    expect(
      document
        .querySelector('button.dnb-input__submit-button__button')
        .getAttribute('aria-expanded')
    ).toBe('false')

    expect(getDatePickerRoot().getAttribute('class')).not.toContain(
      'dnb-date-picker--open'
    )
  })

  it('keeps the focus in another field that is clicked while the picker is open', async () => {
    render(
      <>
        <DatePicker noAnimation />
        <input id="other-field" />
      </>
    )

    await userEvent.click(getDatePickerTriggerButton())
    expect(getDatePickerRoot()).toHaveClass('dnb-date-picker--open')

    const otherField = document.getElementById('other-field')
    await userEvent.click(otherField)

    expect(getDatePickerRoot()).not.toHaveClass('dnb-date-picker--open')

    await waitFor(() => {
      expect(
        document.querySelector('.dnb-date-picker__calendar')
      ).not.toBeInTheDocument()
    })

    // Give a focus restore a frame to run
    await act(async () => {
      await new Promise((resolve) => requestAnimationFrame(resolve))
    })

    expect(document.activeElement).toBe(otherField)
  })

  it('stays open when clicking outside if preventClose is true', async () => {
    render(<DatePicker {...defaultProps} preventClose />)

    await userEvent.click(getDatePickerTriggerButton())

    expect(
      getDatePickerTriggerButton().getAttribute('aria-expanded')
    ).toBe('true')

    await userEvent.click(document.body)

    expect(
      getDatePickerTriggerButton().getAttribute('aria-expanded')
    ).toBe('true')

    expect(getDatePickerRoot().getAttribute('class')).toContain(
      'dnb-date-picker--open'
    )
  })

  it('keeps open when Escape is pressed if preventClose is true', async () => {
    render(<DatePicker {...defaultProps} preventClose />)

    await userEvent.click(getDatePickerTriggerButton())

    expect(
      getDatePickerTriggerButton().getAttribute('aria-expanded')
    ).toBe('true')

    await userEvent.keyboard('{Escape}')

    expect(
      getDatePickerTriggerButton().getAttribute('aria-expanded')
    ).toBe('true')

    expect(getDatePickerRoot().getAttribute('class')).toContain(
      'dnb-date-picker--open'
    )
  })

  it('closes when Escape is pressed', async () => {
    render(<DatePicker {...defaultProps} />)

    await userEvent.click(getDatePickerTriggerButton())

    expect(
      getDatePickerTriggerButton().getAttribute('aria-expanded')
    ).toBe('true')

    await userEvent.keyboard('{Escape}')

    expect(
      getDatePickerTriggerButton().getAttribute('aria-expanded')
    ).toBe('false')

    expect(getDatePickerRoot().getAttribute('class')).not.toContain(
      'dnb-date-picker--open'
    )
  })

  it('lets the dialog close on the second Escape press', async () => {
    render(
      <Dialog noAnimation open title="Dialog">
        <DatePicker {...defaultProps} />
      </Dialog>
    )

    await waitFor(() =>
      expect(document.documentElement).toHaveAttribute(
        'data-dnb-modal-active'
      )
    )

    const trigger = getDatePickerTriggerButton()
    await userEvent.click(trigger)

    await waitFor(() =>
      expect(trigger.getAttribute('aria-expanded')).toBe('true')
    )

    await userEvent.keyboard('{Escape}')

    await waitFor(() =>
      expect(trigger.getAttribute('aria-expanded')).toBe('false')
    )

    expect(document.documentElement).toHaveAttribute(
      'data-dnb-modal-active'
    )

    await userEvent.keyboard('{Escape}')

    await waitFor(() =>
      expect(document.documentElement).not.toHaveAttribute(
        'data-dnb-modal-active'
      )
    )
  })

  it('closes on mousedown elsewhere in a Popover it is placed in', () => {
    render(
      <Popover
        noAnimation
        openInitially
        trigger={({ ref, ...rest }) => (
          <button type="button" ref={ref} {...rest}>
            Outer
          </button>
        )}
      >
        <span id="outer-content">Outer content</span>
        <DatePicker {...defaultProps} showInput />
      </Popover>
    )

    fireEvent.click(getDatePickerTriggerButton())
    expect(getDatePickerRoot()).toHaveClass('dnb-date-picker--open')

    fireEvent.mouseDown(getDatePickerInputs()[0])
    expect(getDatePickerRoot()).toHaveClass('dnb-date-picker--open')

    fireEvent.mouseDown(document.querySelector('#outer-content'))
    expect(getDatePickerRoot()).not.toHaveClass('dnb-date-picker--open')
  })

  it('will close the picker on click outside when `onOpen` callback sets a state', async () => {
    const onOpen = vi.fn()

    const Component = () => {
      const [open, setOpen] = useState(true)
      return (
        <DatePicker
          date="2025-02-21"
          showInput
          showSubmitButton
          onOpen={() => {
            onOpen()
            setOpen(!open)
          }}
        />
      )
    }

    render(<Component />)

    await userEvent.click(getDatePickerTriggerButton())
    expect(onOpen).toHaveBeenCalledTimes(1)

    expect(
      document
        .querySelector('button.dnb-input__submit-button__button')

        .getAttribute('aria-expanded')
    ).toBe('true')

    expect(getDatePickerRoot().getAttribute('class')).toContain(
      'dnb-date-picker--open'
    )

    await userEvent.click(screen.getByLabelText('lørdag 22. februar 2025'))
    await userEvent.click(document.body)
    expect(onOpen).toHaveBeenCalledTimes(1)

    expect(
      document
        .querySelector('button.dnb-input__submit-button__button')
        .getAttribute('aria-expanded')
    ).toBe('false')

    expect(getDatePickerRoot().getAttribute('class')).not.toContain(
      'dnb-date-picker--open'
    )
  })

  it.each([
    ['inline', true],
    ['in a portal', false],
  ])(
    'closes an open Dropdown (%s) in addonElement on mousedown elsewhere in the calendar',
    (_, skipPortal) => {
      render(
        <DatePicker
          noAnimation
          addonElement={
            <Dropdown
              skipPortal={skipPortal}
              noAnimation
              data={['A', 'B']}
            />
          }
        />
      )

      fireEvent.click(getDatePickerTriggerButton())
      fireEvent.click(
        document.querySelector('button.dnb-dropdown__trigger')
      )

      expect(document.querySelector('.dnb-dropdown')).toHaveClass(
        'dnb-dropdown--open'
      )

      fireEvent.mouseDown(
        document.querySelector('.dnb-date-picker__calendar table')
      )

      expect(document.querySelector('.dnb-dropdown')).not.toHaveClass(
        'dnb-dropdown--open'
      )
      expect(getDatePickerRoot()).toHaveClass('dnb-date-picker--open')
    }
  )

  it('stays open on mousedown in the list of a portaled Dropdown in addonElement', () => {
    render(
      <DatePicker
        noAnimation
        addonElement={<Dropdown noAnimation data={['A', 'B']} />}
      />
    )

    fireEvent.click(getDatePickerTriggerButton())
    fireEvent.click(document.querySelector('button.dnb-dropdown__trigger'))

    const option = document.querySelector('li.dnb-drawer-list__option')
    expect(option.closest('.dnb-date-picker__portal')).toBeNull()

    fireEvent.mouseDown(option)

    expect(getDatePickerRoot()).toHaveClass('dnb-date-picker--open')
  })

  it('will close the picker after selection', () => {
    const onChange = vi.fn()
    const { rerender } = render(
      <DatePicker {...defaultProps} onChange={onChange} />
    )

    fireEvent.click(
      document.querySelector('button.dnb-input__submit-button__button')
    )

    expect(getDatePickerRoot().getAttribute('class')).toContain(
      'dnb-date-picker--open'
    )

    const startTd = document.querySelectorAll(
      'td.dnb-date-picker__day'
    )[10]
    const startButton = startTd.querySelector('button')
    const startLabel = startButton.getAttribute('aria-label')

    const endTd = document.querySelectorAll('td.dnb-date-picker__day')[60]
    const endButton = endTd.querySelector('button')
    const endLabel = endButton.getAttribute('aria-label')

    expect(startLabel).toBe('torsdag 10. januar 2019')
    expect(endLabel).toBe('fredag 15. februar 2019')

    expect(onChange).not.toHaveBeenCalled()

    fireEvent.click(startButton)
    expect(onChange).toHaveBeenCalledTimes(1)
    expect(onChange.mock.calls[0][0].startDate).toBe('2019-01-10')
    expect(onChange.mock.calls[0][0].endDate).toBe(null)

    fireEvent.click(endButton)
    expect(onChange).toHaveBeenCalledTimes(2)
    expect(onChange.mock.calls[1][0].startDate).toBe('2019-01-10')
    expect(onChange.mock.calls[1][0].endDate).toBe('2019-02-15')

    expect(getDatePickerRoot().classList).not.toContain(
      'dnb-date-picker--closed'
    )

    rerender(
      <DatePicker
        {...defaultProps}
        onChange={onChange}
        range={false}
        endDate={null}
      />
    )

    expect(onChange).toHaveBeenCalledTimes(2)

    const singleTd = document.querySelectorAll(
      'td.dnb-date-picker__day'
    )[11]
    const singleButton = singleTd.querySelector('button')
    const singleLabel = singleButton.getAttribute('aria-label')

    expect(singleLabel).toBe('fredag 11. januar 2019')

    fireEvent.click(singleButton)

    expect(onChange).toHaveBeenCalledTimes(3)
    expect(onChange.mock.calls[2][0].date).toBe('2019-01-11')
    expect(onChange.mock.calls[2][0].startDate).toBe(undefined)
    expect(onChange.mock.calls[2][0].endDate).toBe(undefined)

    expect(getDatePickerRoot().getAttribute('class')).not.toContain(
      'dnb-date-picker--open'
    )
  })

  it.each([
    ['previous', '2024-09-30'],
    ['next', '2024-11-01'],
  ])('can select a date from the %s month', async (_, date) => {
    const onChange = vi.fn()

    render(<DatePicker date="2024-10-15" onChange={onChange} />)

    await userEvent.click(getDatePickerTriggerButton())

    const day = document.querySelector(
      `td[data-date="${date}"]`
    ) as HTMLTableCellElement
    const button = day.querySelector('button')

    expect(day).toHaveClass('dnb-date-picker__day--outside-month')
    expect(day).not.toHaveClass('dnb-date-picker__day--inactive')
    expect(button).not.toBeDisabled()

    await userEvent.click(button)

    expect(onChange).toHaveBeenCalledWith(
      expect.objectContaining({
        date,
      })
    )
  })

  it('exposes only one control for dates repeated across range calendars', async () => {
    render(
      <DatePicker range startDate="2024-10-15" endDate="2024-11-15" />
    )

    await userEvent.click(getDatePickerTriggerButton())

    expect(
      screen.getAllByRole('button', {
        name: 'torsdag 31. oktober 2024',
      })
    ).toHaveLength(1)
    expect(
      screen.getAllByRole('button', {
        name: 'fredag 1. november 2024',
      })
    ).toHaveLength(1)
  })

  it('changes the range calendar view when selecting an adjacent date', async () => {
    const onChange = vi.fn()

    render(
      <DatePicker
        range
        rangeSingleCalendar
        startDate="2024-10-15"
        endDate="2024-10-20"
        onChange={onChange}
      />
    )

    await userEvent.click(getDatePickerTriggerButton())
    await userEvent.click(
      screen.getByRole('button', {
        name: 'mandag 30. september 2024',
      })
    )

    await waitFor(() => {
      expect(
        document.querySelector('.dnb-date-picker__header__title')
      ).toHaveTextContent('september 2024')
      expect(document.activeElement).toHaveAccessibleName(
        'mandag 30. september 2024'
      )
    })
    expect(onChange).toHaveBeenCalledWith(
      expect.objectContaining({
        startDate: '2024-09-30',
        endDate: null,
      })
    )
  })

  it('will close the picker on reset', async () => {
    const onReset = vi.fn()

    render(
      <DatePicker
        date="1981-01-15"
        showResetButton
        showInput
        onReset={onReset}
      />
    )

    fireEvent.click(
      document.querySelector('button.dnb-input__submit-button__button')
    )

    expect(getDatePickerRoot()).toHaveClass('dnb-date-picker--open')

    const resetButton = document.querySelector(
      'button[data-testid="reset"]'
    )

    await userEvent.click(resetButton)

    expect(onReset).toHaveBeenCalledTimes(1)
    expect(onReset).toHaveBeenCalledWith(
      expect.objectContaining({ date: '1981-01-15' })
    )

    expect(getDatePickerRoot()).not.toHaveClass('dnb-date-picker--open')
  })

  it('should delete input content one date segment at a time when `date` is "prop controlled"', async () => {
    const Component = () => {
      const [date, setDate] = useState('2024-05-17')

      return (
        <DatePicker
          showInput
          date={date}
          onChange={({ date }) => setDate(date)}
        />
      )
    }

    render(<Component />)

    const [day, month, year]: Array<HTMLInputElement> =
      getSegmentedFields()

    expect(day.value).toBe('17')
    expect(month.value).toBe('05')
    expect(year.value).toBe('2024')

    await userEvent.click(year)
    await userEvent.keyboard('{Backspace>2}')
    expect(year.value).toBe('åååå')
    expect(day.value).toBe('17')
    expect(month.value).toBe('05')

    await userEvent.keyboard('{Backspace>2}')
    expect(month.value).toBe('mm')
    expect(day.value).toBe('17')

    await userEvent.keyboard('{Backspace}')
    expect(day.value).toBe('dd')
    expect(month.value).toBe('mm')
    expect(year.value).toBe('åååå')
  })

  it('should delete input content one date segment at a time when `startDate` and `endDate` is "prop controlled" and in ranged mode', async () => {
    const Component = () => {
      const [startDate, setStartDate] = useState('2024-05-01')
      const [endDate, setEndDate] = useState('2025-06-30')

      return (
        <DatePicker
          showInput
          range
          startDate={startDate}
          endDate={endDate}
          onChange={({ startDate, endDate }) => {
            setStartDate(startDate)
            setEndDate(endDate)
          }}
        />
      )
    }

    render(<Component />)

    const [
      startDay,
      startMonth,
      startYear,
      endDay,
      endMonth,
      endYear,
    ]: Array<HTMLInputElement> = getSegmentedFields()

    expect(startDay.value).toBe('01')
    expect(startMonth.value).toBe('05')
    expect(startYear.value).toBe('2024')
    expect(endDay.value).toBe('30')
    expect(endMonth.value).toBe('06')
    expect(endYear.value).toBe('2025')

    await userEvent.click(endYear)
    await userEvent.keyboard('{Backspace>2}')
    expect(endYear.value).toBe('åååå')

    await userEvent.keyboard('{Backspace>2}')
    expect(endMonth.value).toBe('mm')

    await userEvent.keyboard('{Backspace>2}')
    expect(endDay.value).toBe('dd')

    await userEvent.keyboard('{Backspace>5}')
    expect(startDay.value).toBe('dd')
    expect(startMonth.value).toBe('mm')
    expect(startYear.value).toBe('åååå')
  })

  it('should select the whole input during focus', async () => {
    const originalEnv = process.env.NODE_ENV
    process.env.NODE_ENV = 'not-test'

    render(<DatePicker showInput />)

    const [day]: Array<HTMLInputElement> = getSegmentedFields()

    expect(day.selectionStart).toBe(2)
    expect(day.selectionEnd).toBe(2)

    await userEvent.click(day)

    expect(day.selectionStart).toBe(0)
    expect(day.selectionEnd).toBe(2)

    process.env.NODE_ENV = originalEnv
  })

  it('should clear selection when tabbing out of the last date segment', async () => {
    render(
      <>
        <DatePicker showInput date="2024-05-17" />
        <button type="button">Next</button>
      </>
    )

    const [, , year] = getSegmentedFields()

    await userEvent.click(year)

    expect(year.selectionStart).toBe(0)
    expect(year.selectionEnd).toBe(year.value.length)

    await userEvent.tab()

    expect(document.activeElement).toBe(
      document.querySelector('button[type="button"]')
    )
    expect(year.selectionStart).toBe(year.value.length)
    expect(year.selectionEnd).toBe(year.value.length)
  })

  it('should move to the previous input before clearing it when backspacing from a collapsed section start', async () => {
    const Component = () => {
      const [date, setDate] = useState('2024-05-17')

      return (
        <DatePicker
          showInput
          date={date}
          onChange={({ date }) => setDate(date)}
        />
      )
    }

    render(<Component />)

    const [day, month, year]: Array<HTMLInputElement> =
      getSegmentedFields()

    expect(day.value).toBe('17')
    expect(month.value).toBe('05')
    expect(year.value).toBe('2024')

    await userEvent.click(month)
    month.setSelectionRange(0, 0)
    await userEvent.keyboard('{Backspace}')

    expect(day.value).toBe('17')
    expect(month.value).toBe('05')
    expect(day.selectionStart).toBe(0)
    expect(day.selectionEnd).toBe(2)

    await userEvent.keyboard('{Backspace}')

    expect(day.value).toBe('dd')
    expect(day.selectionStart).toBe(0)
    expect(day.selectionEnd).toBe(2)

    await userEvent.keyboard('{Backspace}')

    expect(day.selectionStart).toBe(0)
    expect(day.selectionEnd).toBe(2)
  })

  it('should clear the previous input immediately when pressing backspace after navigating from the second input', async () => {
    render(<DatePicker showInput />)

    const [day, month, year] = getSegmentedFields()

    await userEvent.click(day)
    await userEvent.keyboard('03042026')

    await userEvent.click(month)
    await userEvent.keyboard('{ArrowRight}{ArrowLeft>2}{Backspace}')

    expect(document.activeElement).toBe(day)

    expect(day.value).toBe('dd')
    expect(month.value).toBe('04')
    expect(year.value).toBe('2026')

    await userEvent.keyboard('{Backspace}')

    expect(day.value).toBe('dd')
    expect(month.value).toBe('04')
    expect(year.value).toBe('2026')

    await userEvent.click(year)
    await userEvent.keyboard('{ArrowLeft}{Backspace}')

    expect(day.value).toBe('dd')
    expect(month.value).toBe('mm')
    expect(year.value).toBe('2026')
  })

  describe('Android', () => {
    beforeEach(() => {
      Object.defineProperty(helpers, 'IS_ANDROID', {
        value: true,
      })
    })
    afterEach(() => {
      Object.defineProperty(helpers, 'IS_ANDROID', {
        value: false,
      })
    })

    it('should set focus on previous input on controlled component when pressing backspace and cursor is at the beginning of the input', async () => {
      const Component = () => {
        const [date, setDate] = useState('2024-05-17')

        return (
          <DatePicker
            showInput
            date={date}
            onChange={({ date }) => setDate(date)}
          />
        )
      }

      render(<Component />)

      const [day, month, year]: Array<HTMLInputElement> =
        getSegmentedFields()

      expect(day.value).toBe('17')
      expect(month.value).toBe('05')
      expect(year.value).toBe('2024')

      await userEvent.click(month)
      expect(month.selectionStart).toBe(0)
      expect(month.selectionEnd).toBe(2)

      await userEvent.keyboard('{Backspace>2}')
      expect(month.value).toBe('mm')

      // Set cursor to beginning and simulate Android backspace behavior
      // by dispatching an InputEvent with inputType: 'deleteContentBackward'
      month.setSelectionRange(0, 0)
      fireEvent.input(month, {
        bubbles: true,
        cancelable: true,
        nativeEvent: {
          inputType: 'deleteContentBackward',
        },
      })

      await waitFor(() => {
        expect(document.activeElement).toBe(month)
        expect(month.selectionStart).toBe(0)
        expect(month.selectionEnd).toBe(0)
      })
    })
  })

  it('should insert number in next field when cursor is at the end and the component controlled', async () => {
    const Component = () => {
      const [startDate, setStartDate] = useState('2024-05-01')
      const [endDate, setEndDate] = useState('2025-06-30')

      return (
        <DatePicker
          showInput
          range
          startDate={startDate}
          endDate={endDate}
          onChange={({ startDate, endDate }) => {
            setStartDate(startDate)
            setEndDate(endDate)
          }}
        />
      )
    }

    render(<Component />)

    const [
      startDay,
      startMonth,
      startYear,
      endDay,
      endMonth,
      endYear,
    ]: Array<HTMLInputElement> = getSegmentedFields()

    expect(startDay.value).toBe('01')
    expect(startMonth.value).toBe('05')
    expect(startYear.value).toBe('2024')
    expect(endDay.value).toBe('30')
    expect(endMonth.value).toBe('06')
    expect(endYear.value).toBe('2025')

    await userEvent.click(endYear)
    await userEvent.keyboard('{Backspace>12}')

    expect(startDay.value).toBe('dd')
    expect(startMonth.value).toBe('mm')
    expect(startYear.value).toBe('åååå')
    expect(endDay.value).toBe('dd')
    expect(endMonth.value).toBe('mm')
    expect(endYear.value).toBe('åååå')

    await userEvent.click(endDay)
    await userEvent.keyboard('01')
    expect(startDay.value).toBe('dd')
    expect(startMonth.value).toBe('mm')
    expect(startYear.value).toBe('åååå')
    expect(endDay.value).toBe('01')
    expect(endMonth.value).toBe('mm')
    expect(endYear.value).toBe('åååå')

    await userEvent.keyboard('05')
    expect(startDay.value).toBe('dd')
    expect(startMonth.value).toBe('mm')
    expect(startYear.value).toBe('åååå')
    expect(endDay.value).toBe('01')
    expect(endMonth.value).toBe('05')
    expect(endYear.value).toBe('åååå')

    await userEvent.keyboard('2024')
    expect(startDay.value).toBe('dd')
    expect(startMonth.value).toBe('mm')
    expect(startYear.value).toBe('åååå')
    expect(endDay.value).toBe('01')
    expect(endMonth.value).toBe('05')
    expect(endYear.value).toBe('2024')

    await userEvent.click(endDay)
    await userEvent.keyboard('30062025')
    expect(startDay.value).toBe('dd')
    expect(startMonth.value).toBe('mm')
    expect(startYear.value).toBe('åååå')
    expect(endDay.value).toBe('30')
    expect(endMonth.value).toBe('06')
    expect(endYear.value).toBe('2025')
  })

  it('should shift digits when typing at the start of a filled date segment', async () => {
    render(<DatePicker showInput date="2024-05-12" />)

    const [day]: Array<HTMLInputElement> = getSegmentedFields()

    await userEvent.click(day)
    day.setSelectionRange(0, 0)

    expect(day.selectionStart).toBe(0)
    expect(day.selectionEnd).toBe(0)

    await userEvent.keyboard('3')

    expect(day.value).toBe('31')
    expect(day.selectionStart).toBe(1)
    expect(day.selectionEnd).toBe(1)
    expect(document.activeElement).toBe(day)
  })

  it('should support spinbutton stepping on day, month and year', async () => {
    render(<DatePicker showInput date="2024-12-31" />)

    const [day, month, year]: Array<HTMLInputElement> =
      getSegmentedFields()

    await userEvent.click(day)
    await userEvent.keyboard('{ArrowUp}')
    expect(day.value).toBe('01')
    expect(day.selectionStart).toBe(0)
    expect(day.selectionEnd).toBe(2)

    await userEvent.click(month)
    await userEvent.keyboard('{ArrowDown}')
    expect(month.value).toBe('11')
    expect(month.selectionStart).toBe(0)
    expect(month.selectionEnd).toBe(2)

    await userEvent.click(year)
    await userEvent.keyboard('{ArrowUp}')
    expect(year.value).toBe('2025')
    expect(year.selectionStart).toBe(0)
    expect(year.selectionEnd).toBe(4)
  })

  it('should seed empty spinbutton values from today', async () => {
    vi.useFakeTimers().setSystemTime(
      new Date('2026-03-13T12:00:00.000Z').getTime()
    )

    try {
      render(<DatePicker showInput={true} />)

      const [day, month, year] = Array.from(
        document.querySelectorAll('.dnb-date-picker__input')
      ) as HTMLInputElement[]

      act(() => {
        day.focus()
      })
      fireEvent.keyDown(day, { key: 'ArrowUp' })
      expect(day.value).toBe('13')
      expect(day.selectionStart).toBe(0)
      expect(day.selectionEnd).toBe(2)

      act(() => {
        month.focus()
      })
      fireEvent.keyDown(month, { key: 'ArrowUp' })
      expect(month.value).toBe('03')
      expect(month.selectionStart).toBe(0)
      expect(month.selectionEnd).toBe(2)

      act(() => {
        year.focus()
      })
      fireEvent.keyDown(year, { key: 'ArrowUp' })
      expect(year.value).toBe('2026')
      expect(year.selectionStart).toBe(0)
      expect(year.selectionEnd).toBe(4)
    } finally {
      vi.useRealTimers()
    }
  })

  it('should move between empty date segments with arrow keys', async () => {
    render(<DatePicker showInput={true} />)

    const [day, month, year] = Array.from(
      document.querySelectorAll('.dnb-date-picker__input')
    ) as HTMLInputElement[]

    await userEvent.click(month)
    expect(document.activeElement).toBe(month)

    await userEvent.keyboard('{ArrowRight}')
    expect(document.activeElement).toBe(year)

    await userEvent.keyboard('{ArrowLeft}')
    expect(document.activeElement).toBe(month)

    await userEvent.keyboard('{ArrowLeft}')
    expect(document.activeElement).toBe(day)
  })

  it('moves focus to end day at range boundary (dd.mm.yyyy|-dd.mm.yyyy) when pressing ArrowRight from end of start year', async () => {
    render(<DatePicker showInput range />)

    const [startDay, , startYear, endDay]: Array<HTMLInputElement> =
      getSegmentedFields()

    // Fill start date fields
    await userEvent.click(startDay)
    await userEvent.keyboard('12112024')

    // Ensure caret at end of startYear
    await userEvent.click(startYear)
    startYear.setSelectionRange(4, 4)
    expect(startYear.selectionStart).toBe(4)

    // ArrowRight should move to start of end day
    await userEvent.keyboard('{ArrowRight}')

    expect(document.activeElement).toBe(endDay)
    expect(endDay.selectionStart).toBe(0)
    expect(endDay.selectionEnd).toBe(2)
  })

  it('auto-advances from start year to end day in range mode when start date is fully typed', async () => {
    render(<DatePicker showInput range />)

    const [startDay, , , endDay]: Array<HTMLInputElement> =
      getSegmentedFields()

    await userEvent.click(startDay)
    await userEvent.keyboard('12112024')

    expect(document.activeElement).toBe(endDay)
    expect(endDay.selectionStart).toBe(0)
    expect(endDay.selectionEnd).toBe(2)

    await userEvent.keyboard('3')

    expect(endDay.value).toBe('3d')
  })

  it('moves from start year to end day when typing at the end of a filled start year in range mode', async () => {
    render(
      <DatePicker
        showInput
        range
        startDate="2024-11-12"
        endDate="2025-06-30"
      />
    )

    const [, , startYear, endDay]: Array<HTMLInputElement> =
      getSegmentedFields()

    await userEvent.click(startYear)
    startYear.setSelectionRange(4, 4)

    expect(startYear.selectionStart).toBe(4)
    expect(startYear.selectionEnd).toBe(4)

    await userEvent.keyboard('1')

    expect(document.activeElement).toBe(endDay)
    expect(endDay.value).toBe('1d')
    expect(endDay.selectionStart).toBe(1)
    expect(endDay.selectionEnd).toBe(1)
  })

  it('moves focus back to start year at range boundary when pressing ArrowLeft from start of end day', async () => {
    render(<DatePicker showInput range />)

    const [startDay, , startYear, endDay]: Array<HTMLInputElement> =
      getSegmentedFields()

    await userEvent.click(startDay)
    await userEvent.keyboard('12112024')

    await userEvent.click(endDay)
    endDay.setSelectionRange(0, 0)
    expect(endDay.selectionStart).toBe(0)
    expect(endDay.selectionEnd).toBe(0)

    await userEvent.keyboard('{ArrowLeft}')

    expect(document.activeElement).toBe(startYear)
    expect(startYear.selectionStart).toBe(0)
    expect(startYear.selectionEnd).toBe(4)
  })

  it('moves focus back to start year at range boundary when pressing Backspace from start of end day', async () => {
    render(<DatePicker showInput range />)

    const [startDay, , startYear, endDay]: Array<HTMLInputElement> =
      getSegmentedFields()

    await userEvent.click(startDay)
    await userEvent.keyboard('12112024')

    await userEvent.click(endDay)
    endDay.setSelectionRange(0, 0)
    expect(endDay.selectionStart).toBe(0)
    expect(endDay.selectionEnd).toBe(0)

    await userEvent.keyboard('{Backspace}')

    expect(document.activeElement).toBe(startYear)
    expect(startYear.selectionStart).toBe(0)
    expect(startYear.selectionEnd).toBe(4)
  })

  it('clears selected end day value on first Backspace and moves to start year on the next Backspace', async () => {
    render(
      <DatePicker
        showInput
        range
        startDate="2024-11-12"
        endDate="2025-06-30"
      />
    )

    const [, , startYear, endDay]: Array<HTMLInputElement> =
      getSegmentedFields()

    await userEvent.click(endDay)

    expect(endDay.value).toBe('30')
    expect(endDay.selectionStart).toBe(0)
    expect(endDay.selectionEnd).toBe(2)

    await userEvent.keyboard('{Backspace}')

    expect(endDay.value).toBe('dd')
    expect(document.activeElement).toBe(endDay)
    expect(endDay.selectionStart).toBe(0)
    expect(endDay.selectionEnd).toBe(2)
    expect(startYear.value).toBe('2024')

    await userEvent.keyboard('{Backspace}')

    expect(document.activeElement).toBe(startYear)
    expect(startYear.selectionStart).toBe(0)
    expect(startYear.selectionEnd).toBe(4)
  })

  it('clears selected end day on Delete without moving focus to start year', async () => {
    render(
      <DatePicker
        showInput
        range
        startDate="2024-11-12"
        endDate="2025-06-30"
      />
    )

    const [, , startYear, endDay]: Array<HTMLInputElement> =
      getSegmentedFields()

    await userEvent.click(endDay)

    expect(endDay.value).toBe('30')
    expect(endDay.selectionStart).toBe(0)
    expect(endDay.selectionEnd).toBe(2)

    fireEvent.keyDown(endDay, { key: 'Delete' })

    expect(document.activeElement).toBe(endDay)
    expect(endDay.value).toBe('dd')
    expect(endDay.selectionStart).toBe(0)
    expect(endDay.selectionEnd).toBe(2)
    expect(startYear.value).toBe('2024')
  })

  it('typing fills day and month and auto-advances between fields on typing after filling out', async () => {
    render(<DatePicker showInput />)

    const [day, month, year]: Array<HTMLInputElement> =
      getSegmentedFields()

    // Type day -> 2 digits should auto-advance to month
    await userEvent.click(day)
    await userEvent.keyboard('01')
    expect(document.activeElement).toBe(month)
    expect(month.selectionStart).toBe(0)
    expect(month.selectionEnd).toBe(month.value.length)

    // Type month -> 2 digits should auto-advance to year
    await userEvent.keyboard('12')
    expect(document.activeElement).toBe(year)
    expect(year.selectionStart).toBe(0)
    expect(year.selectionEnd).toBe(year.value.length)
  })

  it('will render the result of "onDaysRender"', () => {
    const customClassName = 'dnb-date-picker__day--weekend'
    const onDaysRender = vi.fn((days) => {
      return days.map((dateObject) => {
        if (isWeekend(dateObject.date)) {
          dateObject.isInactive = true
          dateObject.className = customClassName
        }
        return dateObject
      })
    })

    render(
      <DatePicker
        {...defaultProps}
        onDaysRender={onDaysRender}
        range={false}
        endDate={null}
      />
    )

    fireEvent.click(
      document.querySelector('button.dnb-input__submit-button__button')
    )

    expect(getDatePickerRoot().getAttribute('class')).toContain(
      'dnb-date-picker--open'
    )

    expect(onDaysRender).toHaveBeenCalledTimes(1)
    expect(onDaysRender.mock.calls[0][0].length).toBe(42)
    expect((onDaysRender.mock as any).calls[0][1]).toBe(0)

    const singleTd = document.querySelectorAll(
      'td.dnb-date-picker__day'
    )[12]
    const singleButton = singleTd.querySelector('button')
    const singleLabel = singleButton.getAttribute('aria-label')

    expect(singleLabel).toBe('lørdag 12. januar 2019')
    expect(singleButton).toHaveAttribute('disabled')
    expect(singleTd.classList).toContain(customClassName)
    expect(screen.getByLabelText('lørdag 2. februar 2019')).toBeDisabled()
  })

  it('will render the days changed in place by "onDaysRender"', () => {
    render(
      <DatePicker
        noAnimation
        showInput
        date="2019-01-15"
        onDaysRender={(days) => {
          days.forEach((dayObject) => {
            dayObject.className = 'custom-day'
          })
        }}
      />
    )

    fireEvent.click(
      document.querySelector('button.dnb-input__submit-button__button')
    )

    expect(document.querySelectorAll('td.custom-day')).toHaveLength(42)
  })

  it('only accepts an array of days or nothing as the return value of "onDaysRender"', () => {
    const element = (
      <DatePicker
        // @ts-expect-error -- an array of dates makes the calendar throw "Invalid time value"
        onDaysRender={(days) => days.map((dayObject) => dayObject.date)}
      />
    )
    expect(element).toBeDefined()
  })

  it('will render the result of "onDaysRender" using getOsloDate', () => {
    const osloDate = getOsloDate()

    const onDaysRender = vi.fn((days) => {
      return days.map((dayObject) => {
        dayObject.isToday = isSameDay(dayObject.date, osloDate)
        return dayObject
      })
    })

    render(
      <DatePicker
        noAnimation
        showInput
        date={osloDate}
        onDaysRender={onDaysRender}
      />
    )

    fireEvent.click(
      document.querySelector('button.dnb-input__submit-button__button')
    )

    expect(
      document.querySelector('.dnb-date-picker').getAttribute('class')
    ).toContain('dnb-date-picker--open')

    expect(onDaysRender).toHaveBeenCalledTimes(1)

    const tds = document.querySelectorAll('td.dnb-date-picker__day--today')
    expect(tds).toHaveLength(1)

    const todayTd = Array.from(tds).at(0)
    expect(todayTd).toBeTruthy()
    expect(todayTd.classList).toContain('dnb-date-picker__day--today')

    const todayButton = todayTd.querySelector('button')
    expect(todayButton.textContent).toBe(String(osloDate.getDate()))
  })

  it('should work with shortcuts', () => {
    const onChange = vi.fn()
    render(
      <DatePicker
        noAnimation
        onChange={onChange}
        shortcuts={[
          { title: 'Set date', date: '2020-05-23' },
          { title: 'Set date', closeOnSelect: true, date: '2020-04-23' },
        ]}
      />
    )

    fireEvent.click(getDatePickerTriggerButton())

    fireEvent.click(
      document
        .querySelector('div.dnb-date-picker__addon')
        .querySelectorAll('.dnb-button--secondary')[0]
    )

    expect(
      document.querySelector('span.dnb-date-picker__header__title')
        .textContent
    ).toBe('mai 2020')
    expect(getDatePickerRoot().classList).toContain(
      'dnb-date-picker--open'
    )
    expect(onChange).toHaveBeenCalledTimes(1)

    // Now, test "closeOnSelect"
    fireEvent.click(
      document
        .querySelector('div.dnb-date-picker__addon')
        .querySelectorAll('.dnb-button--secondary')[1]
    )

    expect(
      document.querySelector('span.dnb-date-picker__header__title')
        .textContent
    ).toBe('april 2020')
    expect(getDatePickerRoot().classList).not.toContain(
      'dnb-date-picker--open'
    )
    expect(onChange).toHaveBeenCalledTimes(2)
  })

  it('must have functioning shortcuts for range pickers where dates are defined with a Date object', async () => {
    render(
      <DatePicker
        noAnimation
        range
        shortcuts={[
          {
            title: 'day',
            startDate: new Date('2024-05-17'),
          },
          {
            title: 'week',
            startDate: new Date('2024-06-03'),
            endDate: new Date('2024-06-9'),
          },
          {
            title: 'month',
            startDate: new Date('2024-07-01'),
            endDate: new Date('2024-07-31'),
          },
        ]}
      />
    )

    await userEvent.click(getDatePickerTriggerButton())

    const [starDay, startMonth, startYear, endDay, endMonth, endYear] =
      Array.from(
        document.querySelectorAll('.dnb-date-picker__input')
      ) as Array<HTMLInputElement>

    const [day, week, month] = Array.from(
      document
        .querySelector('div.dnb-date-picker__addon')
        .querySelectorAll('.dnb-button--secondary')
    )

    expect(starDay.value).toBe('dd')
    expect(startMonth.value).toBe('mm')
    expect(startYear.value).toBe('åååå')
    expect(endDay.value).toBe('dd')
    expect(endMonth.value).toBe('mm')
    expect(endYear.value).toBe('åååå')

    await userEvent.click(day)

    const [leftPickerTitle, rightPickerTitle] = Array.from(
      document.querySelectorAll('span.dnb-date-picker__header__title')
    )

    expect(leftPickerTitle).toHaveTextContent('mai 2024')
    expect(rightPickerTitle).toHaveTextContent('juni 2024')

    expect(starDay.value).toBe('17')
    expect(startMonth.value).toBe('05')
    expect(startYear.value).toBe('2024')
    expect(endDay.value).toBe('17')
    expect(endMonth.value).toBe('05')
    expect(endYear.value).toBe('2024')

    await userEvent.click(week)

    expect(leftPickerTitle).toHaveTextContent('juni 2024')
    expect(rightPickerTitle).toHaveTextContent('juli 2024')

    expect(starDay.value).toBe('03')
    expect(startMonth.value).toBe('06')
    expect(startYear.value).toBe('2024')
    expect(endDay.value).toBe('09')
    expect(endMonth.value).toBe('06')
    expect(endYear.value).toBe('2024')

    await userEvent.click(month)

    expect(leftPickerTitle).toHaveTextContent('juli 2024')
    expect(rightPickerTitle).toHaveTextContent('august 2024')

    expect(starDay.value).toBe('01')
    expect(startMonth.value).toBe('07')
    expect(startYear.value).toBe('2024')
    expect(endDay.value).toBe('31')
    expect(endMonth.value).toBe('07')
    expect(endYear.value).toBe('2024')
  })

  describe('range calendar months', () => {
    const getCalendarTitles = () =>
      Array.from(
        document.querySelectorAll('.dnb-date-picker__header__title')
      ).map((element) => element.textContent)

    const clickShortcut = async (title: string) => {
      await userEvent.click(
        Array.from(
          document
            .querySelector('div.dnb-date-picker__addon')
            .querySelectorAll('.dnb-button--secondary')
        ).find((element) => element.textContent === title)
      )
    }

    const shortcuts = [
      {
        title: 'Same month',
        startDate: '2026-10-05',
        endDate: '2026-10-22',
      },
      { title: 'One day', startDate: '2026-10-22' },
      {
        title: 'Three months',
        startDate: '2026-10-05',
        endDate: '2026-12-10',
      },
    ]

    it.each([
      ['with', true],
      ['without', false],
    ])(
      'should show the next month in the second calendar when a shortcut sets dates in the same month, %s link',
      async (_, link) => {
        render(
          <DatePicker
            noAnimation
            range
            link={link}
            shortcuts={shortcuts}
          />
        )

        await userEvent.click(getDatePickerTriggerButton())

        await clickShortcut('Same month')
        expect(getCalendarTitles()).toEqual([
          'oktober 2026',
          'november 2026',
        ])

        await clickShortcut('Three months')
        expect(getCalendarTitles()).toEqual([
          'oktober 2026',
          'desember 2026',
        ])

        await clickShortcut('One day')
        expect(getCalendarTitles()).toEqual([
          'oktober 2026',
          'november 2026',
        ])
      }
    )

    it('should keep linked calendars on different months after a same-month shortcut', async () => {
      render(<DatePicker noAnimation range link shortcuts={shortcuts} />)

      await userEvent.click(getDatePickerTriggerButton())
      await clickShortcut('Same month')

      const [, rightCalendar] = Array.from(
        document.querySelectorAll('.dnb-date-picker__calendar')
      )
      await userEvent.click(
        rightCalendar.querySelector('.dnb-date-picker__next')
      )

      expect(getCalendarTitles()).toEqual([
        'november 2026',
        'desember 2026',
      ])
    })

    it('should show the next month in the second calendar when the user types dates in the same month', async () => {
      render(<DatePicker noAnimation range showInput />)

      await userEvent.click(getDatePickerTriggerButton())
      await new Promise((resolve) => requestAnimationFrame(resolve))

      const [startDay, , , endDay] = getDatePickerInputs()

      await userEvent.click(startDay)
      await userEvent.keyboard('05102026')
      await userEvent.click(endDay)
      await userEvent.keyboard('22102026')

      expect(getDatePickerInputs().map(({ value }) => value)).toEqual([
        '05',
        '10',
        '2026',
        '22',
        '10',
        '2026',
      ])
      expect(getCalendarTitles()).toEqual([
        'oktober 2026',
        'november 2026',
      ])
    })

    it.each([
      ['with', true],
      ['without', false],
    ])(
      'should keep the second calendar after the first one when the user types a start date after it, %s link',
      async (_, link) => {
        render(
          <DatePicker
            noAnimation
            range
            link={link}
            showInput
            startMonth="2026-10-01"
          />
        )

        await userEvent.click(getDatePickerTriggerButton())

        expect(getCalendarTitles()).toEqual([
          'oktober 2026',
          'november 2026',
        ])

        const [startDay] = getDatePickerInputs()

        await new Promise((resolve) => requestAnimationFrame(resolve))
        await userEvent.click(startDay)
        await userEvent.keyboard('05122026')

        expect(getDatePickerInputs().map(({ value }) => value)).toEqual([
          '05',
          '12',
          '2026',
          'dd',
          'mm',
          'åååå',
        ])
        expect(getCalendarTitles()).toEqual([
          'desember 2026',
          'januar 2027',
        ])
      }
    )

    it.each([
      ['with', true],
      ['without', false],
    ])(
      'should show the months set by a shortcut, %s link',
      async (_, link) => {
        render(
          <DatePicker
            noAnimation
            range
            link={link}
            shortcuts={[
              {
                title: 'Today',
                startDate: '2026-10-22',
                endDate: '2026-10-22',
                startMonth: '2026-09-01',
              },
              {
                title: 'Same month',
                startDate: '2026-10-05',
                endDate: '2026-10-22',
                endMonth: new Date('2026-12-01'),
              },
              {
                title: 'From function',
                startDate: '2026-10-05',
                endDate: '2026-10-22',
                startMonth: () => new Date('2026-08-01'),
                endMonth: () => new Date('2026-09-01'),
              },
              {
                title: 'Months in wrong order',
                startDate: '2026-10-05',
                endDate: '2026-10-22',
                startMonth: '2026-10-01',
                endMonth: '2026-09-01',
              },
            ]}
          />
        )

        await userEvent.click(getDatePickerTriggerButton())

        await clickShortcut('Today')
        expect(getCalendarTitles()).toEqual([
          'september 2026',
          'oktober 2026',
        ])

        await clickShortcut('Same month')
        expect(getCalendarTitles()).toEqual([
          'oktober 2026',
          'desember 2026',
        ])

        await clickShortcut('From function')
        expect(getCalendarTitles()).toEqual([
          'august 2026',
          'september 2026',
        ])

        await clickShortcut('Months in wrong order')
        expect(getCalendarTitles()).toEqual([
          'oktober 2026',
          'november 2026',
        ])
      }
    )
  })

  describe('calendar months with minDate and maxDate', () => {
    beforeEach(() => {
      vi.useFakeTimers({ toFake: ['Date'] })
      vi.setSystemTime(new Date('2026-10-22T12:00:00'))
    })

    afterEach(() => {
      vi.useRealTimers()
    })

    const getCalendarTitles = () =>
      Array.from(
        document.querySelectorAll('.dnb-date-picker__header__title')
      ).map((element) => element.textContent)

    const clickShortcut = async (title: string) => {
      await userEvent.click(screen.getByRole('button', { name: title }))
    }

    it.each([
      ['with', true],
      ['without', false],
    ])(
      'should not show a month after maxDate in the second range calendar, %s link',
      async (_, link) => {
        render(
          <DatePicker noAnimation range link={link} maxDate="2026-10-31" />
        )

        await userEvent.click(getDatePickerTriggerButton())

        expect(getCalendarTitles()).toEqual([
          'september 2026',
          'oktober 2026',
        ])
      }
    )

    it.each([
      { startDate: '2026-10-05', endDate: '2026-10-10', link: true },
      { startDate: '2026-10-05', endDate: '2026-10-10', link: false },
      { startDate: '2026-10-15', endDate: '2026-10-20', link: true },
      { startDate: '2026-10-15', endDate: '2026-10-20', link: false },
      {
        startDate: '2026-10-02',
        endDate: '2026-10-09',
        showInput: true,
      },
      {
        startDate: '2026-10-05',
        endDate: '2026-10-10',
        hideAdjacentMonthDates: true,
      },
    ])(
      'should focus the start date in the second range calendar and allow arrow navigation: %j',
      async (props) => {
        render(
          <DatePicker noAnimation range maxDate="2026-10-31" {...props} />
        )

        await userEvent.click(getDatePickerTriggerButton())

        const [, calendar] = document.querySelectorAll(
          '.dnb-date-picker__calendar'
        )
        const startButton = calendar.querySelector(
          `td[data-date="${props.startDate}"] button`
        )

        expect(startButton).not.toBeDisabled()
        await waitFor(() => expect(startButton).toHaveFocus())

        await userEvent.keyboard('{ArrowRight}')

        expect(document.activeElement.closest('td')).toHaveAttribute(
          'data-date',
          addDays(new Date(props.startDate), 1).toISOString().slice(0, 10)
        )
      }
    )

    const getMarkedDates = (selector: string) =>
      Array.from(
        document.querySelectorAll('.dnb-date-picker__calendar')
      ).map((calendar) =>
        Array.from(calendar.querySelectorAll(selector)).map((element) =>
          element.closest('td').getAttribute('data-date')
        )
      )

    it.each<[string, Partial<DatePickerAllProps>, Array<Array<string>>]>([
      [
        'in the second calendar',
        {
          startDate: '2026-10-05',
          endDate: '2026-10-10',
          maxDate: '2026-10-31',
        },
        [[], ['2026-10-05', '2026-10-10']],
      ],
      [
        'in the first calendar',
        { startDate: '2026-10-05', endDate: '2026-10-10' },
        [['2026-10-05', '2026-10-10'], []],
      ],
      [
        'in both calendars',
        { startDate: '2026-10-20', endDate: '2026-11-03' },
        [['2026-10-20'], ['2026-11-03']],
      ],
    ])(
      'should mark the start and end dates as selected %s',
      async (_, props, expectedDates) => {
        render(<DatePicker noAnimation range {...props} />)

        await userEvent.click(getDatePickerTriggerButton())

        expect(getMarkedDates('td[aria-selected="true"]')).toEqual(
          expectedDates
        )
        expect(getMarkedDates('button[aria-current="date"]')).toEqual(
          expectedDates
        )
      }
    )

    it('should not mark a focused day as selected before the end date is chosen', async () => {
      render(
        <DatePicker
          noAnimation
          range
          startDate="2026-10-05"
          maxDate="2026-10-31"
        />
      )

      await userEvent.click(getDatePickerTriggerButton())
      await waitFor(() =>
        expect(document.activeElement.closest('td')).toHaveAttribute(
          'data-date',
          '2026-10-05'
        )
      )
      await userEvent.keyboard('{ArrowRight}')

      expect(document.activeElement.closest('td')).toHaveAttribute(
        'data-date',
        '2026-10-06'
      )
      expect(getMarkedDates('td[aria-selected="true"]')).toEqual([
        [],
        ['2026-10-05'],
      ])
      expect(getMarkedDates('button[aria-current="date"]')).toEqual([
        [],
        ['2026-10-05'],
      ])
    })

    it('should show the month of maxDate in the second range calendar when the dates are in that month', async () => {
      render(
        <DatePicker
          noAnimation
          range
          startDate="2026-10-05"
          endDate="2026-10-22"
          maxDate="2026-10-22"
        />
      )

      await userEvent.click(getDatePickerTriggerButton())

      expect(getCalendarTitles()).toEqual([
        'september 2026',
        'oktober 2026',
      ])
    })

    it('should show the month of maxDate in the second range calendar after a shortcut', async () => {
      render(
        <DatePicker
          noAnimation
          range
          link
          startDate="2026-07-03"
          endDate="2026-08-20"
          maxDate="2026-10-31"
          shortcuts={[
            {
              title: 'This month',
              startDate: '2026-10-01',
              endDate: '2026-10-31',
            },
          ]}
        />
      )

      await userEvent.click(getDatePickerTriggerButton())

      expect(getCalendarTitles()).toEqual(['juli 2026', 'august 2026'])

      await clickShortcut('This month')

      expect(getCalendarTitles()).toEqual([
        'september 2026',
        'oktober 2026',
      ])
    })

    it.each<
      [
        string,
        Record<string, unknown>,
        Partial<DatePickerAllProps>,
        Array<string>,
      ]
    >([
      [
        'endDate is after maxDate',
        { startDate: '2026-10-05', endDate: '2026-11-10' },
        {},
        ['oktober 2026', 'november 2026'],
      ],
      [
        'startMonth is set',
        { startDate: '2026-10-22', startMonth: '2026-10-01' },
        {},
        ['oktober 2026', 'november 2026'],
      ],
      [
        'rangeSingleCalendar is set',
        { startDate: '2026-10-05', endDate: '2026-10-22' },
        { rangeSingleCalendar: true },
        ['oktober 2026'],
      ],
    ])(
      'should keep the months after a shortcut when %s',
      async (_, shortcut, props, expectedTitles) => {
        render(
          <DatePicker
            noAnimation
            range
            startDate="2026-07-03"
            endDate="2026-08-20"
            maxDate="2026-10-31"
            shortcuts={[{ title: 'Shortcut', ...shortcut }]}
            {...props}
          />
        )

        await userEvent.click(getDatePickerTriggerButton())
        await clickShortcut('Shortcut')

        expect(getCalendarTitles()).toEqual(expectedTitles)
      }
    )

    it('should show the month of maxDate in the second range calendar after the user types a start date in that month', async () => {
      render(
        <DatePicker
          noAnimation
          range
          showInput
          startDate="2026-07-03"
          endDate="2026-08-20"
          maxDate="2026-10-31"
        />
      )

      await userEvent.click(getDatePickerTriggerButton())

      const [startDay] = getDatePickerInputs()

      await new Promise((resolve) => requestAnimationFrame(resolve))
      await userEvent.click(startDay)
      await userEvent.keyboard('15102026')

      expect(getCalendarTitles()).toEqual([
        'september 2026',
        'oktober 2026',
      ])
    })

    it('should keep showing an end date after maxDate when the user types a start date', async () => {
      render(
        <DatePicker
          noAnimation
          range
          showInput
          startDate="2026-10-05"
          endDate="2026-11-10"
          maxDate="2026-10-31"
        />
      )

      await userEvent.click(getDatePickerTriggerButton())

      expect(getCalendarTitles()).toEqual([
        'oktober 2026',
        'november 2026',
      ])

      const [startDay] = getDatePickerInputs()

      await new Promise((resolve) => requestAnimationFrame(resolve))
      await userEvent.click(startDay)
      await userEvent.keyboard('07102026')

      expect(getDatePickerInputs().map(({ value }) => value)).toEqual([
        '07',
        '10',
        '2026',
        '10',
        '11',
        '2026',
      ])
      expect(getCalendarTitles()).toEqual([
        'oktober 2026',
        'november 2026',
      ])
    })

    it('should show the month of the start date when the user types an end date after maxDate', async () => {
      render(
        <DatePicker noAnimation range showInput maxDate="2026-10-31" />
      )

      await userEvent.click(getDatePickerTriggerButton())

      const [startDay, , , endDay] = getDatePickerInputs()

      await new Promise((resolve) => requestAnimationFrame(resolve))
      await userEvent.click(startDay)
      await userEvent.keyboard('05102026')

      expect(getCalendarTitles()).toEqual([
        'september 2026',
        'oktober 2026',
      ])

      await userEvent.click(endDay)
      await userEvent.keyboard('05112026')

      expect(getDatePickerInputs().map(({ value }) => value)).toEqual([
        '05',
        '10',
        '2026',
        '05',
        '11',
        '2026',
      ])
      expect(getCalendarTitles()).toEqual([
        'oktober 2026',
        'november 2026',
      ])
    })

    it('should show the current month when the user types an end date after maxDate without a start date', async () => {
      render(
        <DatePicker noAnimation range showInput maxDate="2026-10-31" />
      )

      await userEvent.click(getDatePickerTriggerButton())

      const [, , , endDay] = getDatePickerInputs()

      await new Promise((resolve) => requestAnimationFrame(resolve))
      await userEvent.click(endDay)
      await userEvent.keyboard('05112026')

      expect(getDatePickerInputs().map(({ value }) => value)).toEqual([
        'dd',
        'mm',
        'åååå',
        '05',
        '11',
        '2026',
      ])
      expect(getCalendarTitles()).toEqual([
        'oktober 2026',
        'november 2026',
      ])
    })

    const getNavButtons = (calendarIndex: number, row = 0) => {
      const calendar = document.querySelectorAll(
        '.dnb-date-picker__calendar'
      )[calendarIndex]
      const header = calendar.querySelectorAll(
        '.dnb-date-picker__header__row'
      )[row]

      return {
        prev: header.querySelector('.dnb-date-picker__prev'),
        next: header.querySelector('.dnb-date-picker__next'),
      }
    }

    it('should not let linked calendars move past maxDate', async () => {
      render(<DatePicker noAnimation range link maxDate="2026-12-31" />)

      await userEvent.click(getDatePickerTriggerButton())
      await userEvent.click(getNavButtons(0).next)

      expect(getCalendarTitles()).toEqual([
        'november 2026',
        'desember 2026',
      ])
      expect(getNavButtons(0).next).toHaveClass('disabled')
      expect(getNavButtons(1).next).toHaveClass('disabled')

      await userEvent.click(getNavButtons(0).next)

      expect(getCalendarTitles()).toEqual([
        'november 2026',
        'desember 2026',
      ])
    })

    it('should not let linked calendars move before minDate', async () => {
      render(<DatePicker noAnimation range link minDate="2026-09-10" />)

      await userEvent.click(getDatePickerTriggerButton())
      await userEvent.click(getNavButtons(1).prev)

      expect(getCalendarTitles()).toEqual([
        'september 2026',
        'oktober 2026',
      ])
      expect(getNavButtons(0).prev).toHaveClass('disabled')
      expect(getNavButtons(1).prev).toHaveClass('disabled')

      await userEvent.click(getNavButtons(1).prev)

      expect(getCalendarTitles()).toEqual([
        'september 2026',
        'oktober 2026',
      ])
    })

    it('should only check its own calendar when calendars are not linked', async () => {
      render(
        <DatePicker
          noAnimation
          range
          maxDate="2026-12-31"
          endMonth="2026-12-01"
        />
      )

      await userEvent.click(getDatePickerTriggerButton())

      expect(getCalendarTitles()).toEqual([
        'oktober 2026',
        'desember 2026',
      ])
      expect(getNavButtons(0).next).not.toHaveClass('disabled')
      expect(getNavButtons(1).next).toHaveClass('disabled')
    })

    it('should not let calendars that are not linked show the same month', async () => {
      render(<DatePicker noAnimation range yearNavigation />)

      await userEvent.click(getDatePickerTriggerButton())

      expect(getNavButtons(0).next).toHaveClass('disabled')
      expect(getNavButtons(0, 1).next).toHaveClass('disabled')
      expect(getNavButtons(1).prev).toHaveClass('disabled')
      expect(getNavButtons(1, 1).prev).toHaveClass('disabled')

      await userEvent.click(getNavButtons(0).next)
      await userEvent.click(getNavButtons(1).prev)

      expect(getCalendarTitles()).toEqual([
        'oktober',
        '2026',
        'november',
        '2026',
      ])

      await userEvent.click(getNavButtons(1).next)

      expect(getCalendarTitles()).toEqual([
        'oktober',
        '2026',
        'desember',
        '2026',
      ])
      expect(getNavButtons(0).next).not.toHaveClass('disabled')
      expect(getNavButtons(1).prev).not.toHaveClass('disabled')
    })

    it('should not let a calendar after maxDate move further away', async () => {
      render(
        <DatePicker
          noAnimation
          range
          maxDate="2026-10-31"
          endMonth="2026-12-01"
        />
      )

      await userEvent.click(getDatePickerTriggerButton())

      expect(getCalendarTitles()).toEqual([
        'oktober 2026',
        'desember 2026',
      ])
      expect(getNavButtons(1).next).toHaveClass('disabled')
      expect(getNavButtons(1).prev).not.toHaveClass('disabled')
    })

    it.each([
      ['2026-12-31', true],
      ['2027-03-10', false],
      ['2027-10-01', false],
    ])(
      'should disable the next year button when maxDate is in the same year %s: %s',
      async (maxDate, disabled) => {
        render(<DatePicker noAnimation yearNavigation maxDate={maxDate} />)

        await userEvent.click(getDatePickerTriggerButton())

        const { next } = getNavButtons(0, 1)

        expect(next.classList.contains('disabled')).toBe(disabled)
        expect(next.hasAttribute('aria-disabled')).toBe(disabled)
      }
    )

    it('should keep focus on a navigation button when it becomes disabled', async () => {
      render(<DatePicker noAnimation range link maxDate="2026-12-31" />)

      await userEvent.click(getDatePickerTriggerButton())

      const next = getNavButtons(1).next as HTMLButtonElement

      expect(next).not.toHaveAttribute('aria-disabled')

      act(() => {
        next.focus()
      })
      await userEvent.keyboard('{Enter}')

      expect(getCalendarTitles()).toEqual([
        'november 2026',
        'desember 2026',
      ])
      expect(getNavButtons(0).next).toHaveAttribute(
        'aria-disabled',
        'true'
      )
      expect(getNavButtons(1).next).toHaveAttribute(
        'aria-disabled',
        'true'
      )
      expect(getNavButtons(0).prev).not.toHaveAttribute('aria-disabled')
      expect(getNavButtons(1).prev).not.toHaveAttribute('aria-disabled')
      expect(getNavButtons(1).next).toHaveFocus()
    })

    it.each<[string, Partial<DatePickerAllProps>, Array<string>]>([
      [
        'minDate is after today',
        { minDate: '2026-12-10' },
        ['desember 2026'],
      ],
      [
        'maxDate is before today',
        { maxDate: '2026-08-15' },
        ['august 2026'],
      ],
      [
        'minDate is after today, in range mode',
        { range: true, minDate: '2026-12-10' },
        ['desember 2026', 'januar 2027'],
      ],
      [
        'maxDate is before today, in range mode',
        { range: true, maxDate: '2026-08-15' },
        ['juli 2026', 'august 2026'],
      ],
      [
        'minDate is after today, with onlyMonth',
        { onlyMonth: true, minDate: '2026-12-10' },
        ['desember'],
      ],
    ])(
      'should open on the nearest month with selectable days when %s',
      async (_, props, expectedTitles) => {
        render(<DatePicker noAnimation {...props} />)

        await userEvent.click(getDatePickerTriggerButton())

        expect(getCalendarTitles()).toEqual(expectedTitles)
      }
    )

    it.each<
      [
        string,
        Partial<DatePickerAllProps>,
        Partial<DatePickerAllProps>,
        Array<string>,
      ]
    >([
      ['minDate', {}, { minDate: '2026-12-10' }, ['desember 2026']],
      ['maxDate', {}, { maxDate: '2026-08-15' }, ['august 2026']],
      [
        'minDate, in range mode',
        { range: true },
        { minDate: '2026-12-10' },
        ['desember 2026', 'januar 2027'],
      ],
      [
        'maxDate, in range mode',
        { range: true },
        { maxDate: '2026-08-15' },
        ['juli 2026', 'august 2026'],
      ],
      [
        'maxDate in the current month, in range mode',
        { range: true },
        { maxDate: '2026-10-31' },
        ['september 2026', 'oktober 2026'],
      ],
      [
        'maxDate in the current month, with rangeSingleCalendar',
        { range: true, rangeSingleCalendar: true },
        { maxDate: '2026-10-31' },
        ['oktober 2026'],
      ],
    ])(
      'should open on the nearest month with selectable days after mount, when setting %s',
      async (_, props, limits, expectedTitles) => {
        const { rerender } = render(<DatePicker noAnimation {...props} />)

        rerender(<DatePicker noAnimation {...props} {...limits} />)
        await userEvent.click(getDatePickerTriggerButton())

        expect(getCalendarTitles()).toEqual(expectedTitles)
      }
    )

    it('should keep the month of the date when minDate is set after mount', async () => {
      const { rerender } = render(
        <DatePicker noAnimation date="2026-10-05" />
      )

      rerender(
        <DatePicker noAnimation date="2026-10-05" minDate="2026-12-10" />
      )
      await userEvent.click(getDatePickerTriggerButton())

      expect(getCalendarTitles()).toEqual(['oktober 2026'])
    })

    it.each<[string, Partial<DatePickerAllProps>, Array<string>]>([
      [
        'today is between minDate and maxDate',
        { minDate: '2026-09-10', maxDate: '2026-11-10' },
        ['oktober 2026'],
      ],
      [
        'date is set',
        { date: '2026-10-05', minDate: '2026-12-10' },
        ['oktober 2026'],
      ],
      [
        'month is set',
        { month: '2026-09-01', minDate: '2026-12-10' },
        ['september 2026'],
      ],
    ])(
      'should keep the month when %s',
      async (_, props, expectedTitles) => {
        render(<DatePicker noAnimation {...props} />)

        await userEvent.click(getDatePickerTriggerButton())

        expect(getCalendarTitles()).toEqual(expectedTitles)
      }
    )

    it.each<[string, Partial<DatePickerAllProps>, Array<string>]>([
      [
        'startMonth is set',
        { startMonth: '2026-10-01' },
        ['oktober 2026', 'november 2026'],
      ],
      [
        'endMonth is set',
        { endMonth: '2026-11-01' },
        ['oktober 2026', 'november 2026'],
      ],
      [
        'the month before is before minDate',
        { minDate: '2026-10-01' },
        ['oktober 2026', 'november 2026'],
      ],
      [
        'endDate is after maxDate',
        { startDate: '2026-10-05', endDate: '2026-11-10' },
        ['oktober 2026', 'november 2026'],
      ],
      [
        'rangeSingleCalendar is set',
        { rangeSingleCalendar: true },
        ['oktober 2026'],
      ],
    ])(
      'should keep the months when %s',
      async (_, props, expectedTitles) => {
        render(
          <DatePicker noAnimation range maxDate="2026-10-31" {...props} />
        )

        await userEvent.click(getDatePickerTriggerButton())

        expect(getCalendarTitles()).toEqual(expectedTitles)
      }
    )

    it.each<
      [string, Partial<DatePickerAllProps>, 'prev' | 'next', Array<string>]
    >([
      ['maxDate', { maxDate: '2027-03-10' }, 'next', ['mars', '2027']],
      ['minDate', { minDate: '2025-11-15' }, 'prev', ['november', '2025']],
      [
        'maxDate with linked calendars',
        { range: true, link: true, maxDate: '2027-03-10' },
        'next',
        ['februar', '2027', 'mars', '2027'],
      ],
    ])(
      'should move the year buttons to the month of %s when one year would pass it',
      async (_, props, type, expectedTitles) => {
        render(<DatePicker noAnimation yearNavigation {...props} />)

        await userEvent.click(getDatePickerTriggerButton())
        await userEvent.click(getNavButtons(0, 1)[type])

        expect(getCalendarTitles()).toEqual(expectedTitles)
        expect(getNavButtons(0, 1)[type]).toHaveClass('disabled')
      }
    )
  })

  it('should receive all dates in the shortcut callback', async () => {
    const onShortcutClick = vi.fn()

    render(
      <DatePicker
        noAnimation
        range
        startDate={new Date('2024-05-17')}
        endDate={new Date('2024-05-31')}
        shortcuts={[
          {
            title: 'day',
            date: onShortcutClick,
          },
        ]}
      />
    )

    await userEvent.click(getDatePickerTriggerButton())

    const shortcut = document
      .querySelector('div.dnb-date-picker__addon')
      .querySelector('.dnb-button--secondary')

    await userEvent.click(shortcut)

    expect(onShortcutClick).toHaveBeenCalledTimes(1)
    expect(onShortcutClick).toHaveBeenLastCalledWith(
      expect.objectContaining({
        date: new Date('2024-05-17'),
        startDate: new Date('2024-05-17'),
        endDate: new Date('2024-05-31'),
      })
    )
  })

  it('has two calendar views', () => {
    render(<DatePicker {...defaultProps} />)

    fireEvent.click(
      document.querySelector('button.dnb-input__submit-button__button')
    )
    expect(
      document.querySelector('.dnb-date-picker__views')
    ).toBeInTheDocument()
    expect(
      document.querySelectorAll('.dnb-date-picker__calendar').length
    ).toBe(2)
  })

  it('has correctly synced calendar views based on user navigation and date selection', async () => {
    render(
      <DatePicker range startDate="2024-10-01" endDate="2024-10-24" />
    )

    await userEvent.click(getDatePickerTriggerButton())

    const [leftPicker, rightPicker] = Array.from(
      document.querySelectorAll('.dnb-date-picker__calendar')
    )

    const leftPrev = leftPicker.querySelector('.dnb-date-picker__prev')
    const rightPrev = rightPicker.querySelector('.dnb-date-picker__prev')

    expect(
      leftPicker.querySelector('.dnb-date-picker__header__title')
    ).toHaveTextContent('oktober 2024')
    expect(
      rightPicker.querySelector('.dnb-date-picker__header__title')
    ).toHaveTextContent('november 2024')

    await userEvent.click(leftPrev)
    await userEvent.click(leftPrev)
    await userEvent.click(leftPrev)

    expect(
      leftPicker.querySelector('.dnb-date-picker__header__title')
    ).toHaveTextContent('juli 2024')
    expect(
      rightPicker.querySelector('.dnb-date-picker__header__title')
    ).toHaveTextContent('november 2024')

    await userEvent.hover(screen.getByLabelText('torsdag 11. juli 2024'))

    expect(
      leftPicker.querySelector('.dnb-date-picker__header__title')
    ).toHaveTextContent('juli 2024')
    expect(
      rightPicker.querySelector('.dnb-date-picker__header__title')
    ).toHaveTextContent('november 2024')

    await userEvent.click(rightPrev)
    await userEvent.click(rightPrev)

    expect(
      leftPicker.querySelector('.dnb-date-picker__header__title')
    ).toHaveTextContent('juli 2024')
    expect(
      rightPicker.querySelector('.dnb-date-picker__header__title')
    ).toHaveTextContent('september 2024')

    await userEvent.hover(
      screen.getByLabelText('fredag 20. september 2024')
    )

    expect(
      leftPicker.querySelector('.dnb-date-picker__header__title')
    ).toHaveTextContent('juli 2024')
    expect(
      rightPicker.querySelector('.dnb-date-picker__header__title')
    ).toHaveTextContent('september 2024')

    await userEvent.click(
      screen.getByLabelText('fredag 20. september 2024')
    )

    expect(
      leftPicker.querySelector('.dnb-date-picker__header__title')
    ).toHaveTextContent('juli 2024')
    expect(
      rightPicker.querySelector('.dnb-date-picker__header__title')
    ).toHaveTextContent('september 2024')
  })

  it('should not set the month pickers to same month when `startDate` and `endDate` are set to same day in range mode', async () => {
    render(
      <DatePicker range startDate="2024-10-24" endDate="2024-11-24" />
    )

    await userEvent.click(getDatePickerTriggerButton())

    const [leftPicker, rightPicker] = Array.from(
      document.querySelectorAll('.dnb-date-picker__calendar')
    )

    const leftPrev = leftPicker.querySelector('.dnb-date-picker__prev')
    const rightNext = rightPicker.querySelector('.dnb-date-picker__next')

    expect(
      leftPicker.querySelector('.dnb-date-picker__header__title')
    ).toHaveTextContent('oktober 2024')
    expect(
      rightPicker.querySelector('.dnb-date-picker__header__title')
    ).toHaveTextContent('november 2024')

    await userEvent.click(screen.getByLabelText('mandag 14. oktober 2024'))
    await userEvent.click(screen.getByLabelText('mandag 14. oktober 2024'))
    expect(
      leftPicker.querySelector('.dnb-date-picker__header__title')
    ).toHaveTextContent('oktober 2024')
    expect(
      rightPicker.querySelector('.dnb-date-picker__header__title')
    ).toHaveTextContent('november 2024')

    await userEvent.click(
      screen.getByLabelText('lørdag 16. november 2024')
    )
    await userEvent.click(
      screen.getByLabelText('lørdag 16. november 2024')
    )
    expect(
      leftPicker.querySelector('.dnb-date-picker__header__title')
    ).toHaveTextContent('oktober 2024')
    expect(
      rightPicker.querySelector('.dnb-date-picker__header__title')
    ).toHaveTextContent('november 2024')

    await userEvent.click(rightNext)
    await userEvent.click(rightNext)

    await userEvent.click(screen.getByLabelText('onsdag 1. januar 2025'))
    await userEvent.click(screen.getByLabelText('onsdag 1. januar 2025'))

    expect(
      leftPicker.querySelector('.dnb-date-picker__header__title')
    ).toHaveTextContent('oktober 2024')
    expect(
      rightPicker.querySelector('.dnb-date-picker__header__title')
    ).toHaveTextContent('januar 2025')

    await userEvent.click(leftPrev)
    await userEvent.click(leftPrev)
    await userEvent.click(leftPrev)

    await userEvent.click(screen.getByLabelText('torsdag 18. juli 2024'))
    await userEvent.click(screen.getByLabelText('onsdag 1. januar 2025'))
  })

  it('should not set the month pickers to same month when `startDate` and `endDate` are set to same month in range mode', async () => {
    render(
      <DatePicker range startDate="2024-10-24" endDate="2024-11-24" />
    )

    await userEvent.click(getDatePickerTriggerButton())

    const [leftPicker, rightPicker] = Array.from(
      document.querySelectorAll('.dnb-date-picker__calendar')
    )

    const leftPrev = leftPicker.querySelector('.dnb-date-picker__prev')
    const rightNext = rightPicker.querySelector('.dnb-date-picker__next')

    expect(
      leftPicker.querySelector('.dnb-date-picker__header__title')
    ).toHaveTextContent('oktober 2024')
    expect(
      rightPicker.querySelector('.dnb-date-picker__header__title')
    ).toHaveTextContent('november 2024')

    await userEvent.click(screen.getByLabelText('mandag 14. oktober 2024'))
    await userEvent.click(screen.getByLabelText('onsdag 16. oktober 2024'))
    expect(
      leftPicker.querySelector('.dnb-date-picker__header__title')
    ).toHaveTextContent('oktober 2024')
    expect(
      rightPicker.querySelector('.dnb-date-picker__header__title')
    ).toHaveTextContent('november 2024')

    await userEvent.click(
      screen.getByLabelText('lørdag 16. november 2024')
    )
    await userEvent.click(
      screen.getByLabelText('lørdag 16. november 2024')
    )

    expect(
      leftPicker.querySelector('.dnb-date-picker__header__title')
    ).toHaveTextContent('oktober 2024')
    expect(
      rightPicker.querySelector('.dnb-date-picker__header__title')
    ).toHaveTextContent('november 2024')

    await userEvent.click(rightNext)
    await userEvent.click(rightNext)

    await userEvent.click(screen.getByLabelText('onsdag 1. januar 2025'))
    await userEvent.click(screen.getByLabelText('søndag 13. oktober 2024'))

    expect(
      leftPicker.querySelector('.dnb-date-picker__header__title')
    ).toHaveTextContent('oktober 2024')
    expect(
      rightPicker.querySelector('.dnb-date-picker__header__title')
    ).toHaveTextContent('januar 2025')

    await userEvent.click(leftPrev)
    await userEvent.click(leftPrev)
    await userEvent.click(leftPrev)

    await userEvent.click(screen.getByLabelText('torsdag 18. juli 2024'))
    await userEvent.click(screen.getByLabelText('onsdag 1. januar 2025'))

    await userEvent.click(leftPrev)
    await userEvent.click(screen.getByLabelText('tirsdag 4. juni 2024'))
    await userEvent.click(screen.getByLabelText('tirsdag 11. juni 2024'))

    expect(
      leftPicker.querySelector('.dnb-date-picker__header__title')
    ).toHaveTextContent('juni 2024')
    expect(
      rightPicker.querySelector('.dnb-date-picker__header__title')
    ).toHaveTextContent('januar 2025')

    await userEvent.click(leftPrev)
    await userEvent.click(screen.getByLabelText('fredag 10. mai 2024'))
    await userEvent.click(screen.getByLabelText('fredag 17. mai 2024'))

    expect(
      leftPicker.querySelector('.dnb-date-picker__header__title')
    ).toHaveTextContent('mai 2024')
    expect(
      rightPicker.querySelector('.dnb-date-picker__header__title')
    ).toHaveTextContent('januar 2025')
  })

  it('should set correct month based date selected with keyboard navigation', async () => {
    render(<DatePicker date="2024-10-01" />)

    await userEvent.click(getDatePickerTriggerButton())

    const pickerTitle = document.querySelector(
      '.dnb-date-picker__calendar .dnb-date-picker__header__title'
    )

    expect(pickerTitle).toHaveTextContent('oktober 2024')

    // Focus Oct 1 and navigate left into September
    const oct1Button = document.querySelector(
      '.dnb-date-picker__calendar td[data-date="2024-10-01"] button'
    ) as HTMLButtonElement
    act(() => {
      oct1Button.focus()
    })
    await userEvent.keyboard('{ArrowLeft}')

    expect(pickerTitle).toHaveTextContent('september 2024')

    await userEvent.keyboard('{ArrowRight>32}')

    expect(pickerTitle).toHaveTextContent('november 2024')
  })

  it('should set correct month based date selected with keyboard navigation in range mode', async () => {
    render(
      <DatePicker range startDate="2024-10-15" endDate="2024-11-15" />
    )

    await userEvent.click(getDatePickerTriggerButton())

    const [leftPickerTitle, rightPickerTitle] = Array.from(
      document.querySelectorAll(
        '.dnb-date-picker__calendar .dnb-date-picker__header__title'
      )
    )
    const tables = document.querySelectorAll(
      '.dnb-date-picker__calendar table'
    ) as NodeListOf<HTMLTableElement>

    expect(leftPickerTitle).toHaveTextContent('oktober 2024')
    expect(rightPickerTitle).toHaveTextContent('november 2024')

    // Navigate left past October — left calendar changes to September
    const oct1Button = tables[0].querySelector(
      'td[data-date="2024-10-01"] button'
    ) as HTMLButtonElement
    act(() => {
      oct1Button.focus()
    })
    await userEvent.keyboard('{ArrowLeft}')

    expect(leftPickerTitle).toHaveTextContent('september 2024')
    expect(rightPickerTitle).toHaveTextContent('november 2024')

    // Navigate right from September — October is not in either calendar,
    // so the left calendar changes to October
    await userEvent.keyboard('{ArrowRight}')

    expect(leftPickerTitle).toHaveTextContent('oktober 2024')
    expect(rightPickerTitle).toHaveTextContent('november 2024')

    // Navigate right from October into November — should jump to right calendar
    // without changing either calendar's month
    const oct31Button = tables[0].querySelector(
      'td[data-date="2024-10-31"] button'
    ) as HTMLButtonElement
    act(() => {
      oct31Button.focus()
    })
    await userEvent.keyboard('{ArrowRight}')

    expect(leftPickerTitle).toHaveTextContent('oktober 2024')
    expect(rightPickerTitle).toHaveTextContent('november 2024')
    expect(tables[1].contains(document.activeElement)).toBe(true)

    // Navigate right past November — right calendar changes to December
    const nov30Button = tables[1].querySelector(
      'td[data-date="2024-11-30"] button'
    ) as HTMLButtonElement
    act(() => {
      nov30Button.focus()
    })
    await userEvent.keyboard('{ArrowRight}')

    expect(leftPickerTitle).toHaveTextContent('oktober 2024')
    expect(rightPickerTitle).toHaveTextContent('desember 2024')

    // Navigate left from December — November is not in either calendar,
    // so the right calendar changes to November
    await userEvent.keyboard('{ArrowLeft}')

    expect(rightPickerTitle).toHaveTextContent('november 2024')

    // Navigate left from November into October — should jump to left calendar
    const nov1Button = tables[1].querySelector(
      'td[data-date="2024-11-01"] button'
    ) as HTMLButtonElement
    act(() => {
      nov1Button.focus()
    })
    await userEvent.keyboard('{ArrowLeft}')

    expect(leftPickerTitle).toHaveTextContent('oktober 2024')
    expect(rightPickerTitle).toHaveTextContent('november 2024')
    expect(tables[0].contains(document.activeElement)).toBe(true)
  })

  it('should keep focus in the left calendar after selecting a start date with keyboard', async () => {
    render(
      <DatePicker range startDate="2024-10-01" endDate="2024-10-15" />
    )

    await userEvent.click(getDatePickerTriggerButton())

    const [leftTable, rightTable] = Array.from(
      document.querySelectorAll('.dnb-date-picker__calendar table')
    )

    // Navigate to another date in the left calendar
    await userEvent.keyboard('{ArrowRight}')

    // Select the date with Enter
    await userEvent.keyboard('{Enter}')

    // Focus should remain in the left calendar, not jump to the right one
    expect(leftTable.contains(document.activeElement)).toBe(true)
    expect(rightTable.contains(document.activeElement)).toBe(false)
  })

  it('should set startDate when selecting in the right calendar as the first selection', async () => {
    const onChange = vi.fn()

    render(
      <DatePicker
        range
        startDate="2024-10-01"
        endDate="2024-10-15"
        onChange={onChange}
      />
    )

    await userEvent.click(getDatePickerTriggerButton())

    const tables = document.querySelectorAll(
      '.dnb-date-picker__calendar table'
    )
    const rightTable = tables[1] as HTMLTableElement

    // Focus the right calendar table, then navigate to a date
    act(() => {
      rightTable.focus()
    })
    await userEvent.keyboard('{ArrowRight}')

    // Select the date with Enter — this is the first selection
    await userEvent.keyboard('{Enter}')

    // Should set startDate (not endDate) and keep the picker open
    expect(onChange).toHaveBeenLastCalledWith(
      expect.objectContaining({
        startDate: expect.any(String),
        endDate: null,
      })
    )

    const pickerElement = document.querySelector('.dnb-date-picker--open')
    expect(pickerElement).toBeInTheDocument()
  })

  it.each(['mouse', 'keyboard'])(
    'should move the nearer end of the range when selecting with %s and resetDate is false',
    async (input) => {
      const onChange = vi.fn()

      render(
        <DatePicker
          range
          resetDate={false}
          startDate="2026-03-10"
          endDate="2026-03-20"
          onChange={onChange}
        />
      )

      await userEvent.click(getDatePickerTriggerButton())

      const day = document.querySelector(
        'td[data-date="2026-03-12"] button'
      ) as HTMLButtonElement

      if (input === 'mouse') {
        await userEvent.click(day)
      } else {
        act(() => {
          day.focus()
        })
        await userEvent.keyboard('{Enter}')
      }

      expect(onChange).toHaveBeenLastCalledWith(
        expect.objectContaining({
          startDate: '2026-03-12',
          endDate: '2026-03-20',
        })
      )
    }
  )

  it('should continue arrow key navigation from selected date in right calendar', async () => {
    render(
      <DatePicker range startDate="2024-10-01" endDate="2024-10-15" />
    )

    await userEvent.click(getDatePickerTriggerButton())

    const tables = document.querySelectorAll(
      '.dnb-date-picker__calendar table'
    )
    const rightTable = tables[1] as HTMLTableElement

    // Focus the right calendar table and navigate to a date
    act(() => {
      rightTable.focus()
    })
    await userEvent.keyboard('{ArrowDown}')
    await userEvent.keyboard('{ArrowRight}')

    const focusedLabel = document.activeElement.getAttribute('aria-label')

    // Select the date with Enter (first selection)
    await userEvent.keyboard('{Enter}')

    // Press arrow key — should continue from the selected date, not jump to 1st
    await userEvent.keyboard('{ArrowRight}')

    const nextLabel = document.activeElement.getAttribute('aria-label')

    // The next focused date should be one day after the previously selected date
    expect(nextLabel).not.toContain('1.')
    expect(nextLabel).not.toBe(focusedLabel)
  })

  it('should focus the first day of the month when pressing arrow key without a prior selection', async () => {
    render(<DatePicker range />)

    await userEvent.click(getDatePickerTriggerButton())

    const tables = document.querySelectorAll(
      '.dnb-date-picker__calendar table'
    ) as NodeListOf<HTMLTableElement>

    // Focus the left calendar and press ArrowDown
    act(() => {
      tables[0].focus()
    })
    await userEvent.keyboard('{ArrowDown}')

    const leftFocused = document.activeElement
    expect(leftFocused.getAttribute('aria-label')).toContain('1.')

    // Focus the right calendar and press ArrowDown
    act(() => {
      tables[1].focus()
    })
    await userEvent.keyboard('{ArrowDown}')

    const rightFocused = document.activeElement
    expect(rightFocused.getAttribute('aria-label')).toContain('1.')
  })

  it('should move focus with PageUp, PageDown, Home and End in the calendar', async () => {
    render(<DatePicker noAnimation showInput date="2025-04-16" />)

    await userEvent.click(getDatePickerTriggerButton())

    const focusedDate = () =>
      document.activeElement.closest('td')?.getAttribute('data-date')
    const title = () =>
      document.querySelector('.dnb-date-picker__header__title').textContent

    await waitFor(() => expect(focusedDate()).toBe('2025-04-16'))

    await userEvent.keyboard('{PageDown}')
    expect(focusedDate()).toBe('2025-05-16')
    expect(title()).toBe('mai 2025')

    await userEvent.keyboard('{PageUp}')
    expect(focusedDate()).toBe('2025-04-16')
    expect(title()).toBe('april 2025')

    await userEvent.keyboard('{Shift>}{PageDown}{/Shift}')
    expect(focusedDate()).toBe('2026-04-16')
    expect(title()).toBe('april 2026')

    await userEvent.keyboard('{Shift>}{PageUp}{/Shift}')
    expect(focusedDate()).toBe('2025-04-16')

    await userEvent.keyboard('{Home}')
    expect(focusedDate()).toBe('2025-04-14')

    await userEvent.keyboard('{End}')
    expect(focusedDate()).toBe('2025-04-20')

    await userEvent.keyboard('{Enter}')
    expect(getDatePickerInputs().map(({ value }) => value)).toEqual([
      '20',
      '04',
      '2025',
    ])
  })

  it('should not move focus with PageDown past maxDate', async () => {
    render(
      <DatePicker noAnimation date="2025-04-16" maxDate="2025-05-10" />
    )

    await userEvent.click(getDatePickerTriggerButton())
    await waitFor(() =>
      expect(document.activeElement.closest('td')).toHaveAttribute(
        'data-date',
        '2025-04-16'
      )
    )

    await userEvent.keyboard('{PageDown}')

    expect(document.activeElement.closest('td')).toHaveAttribute(
      'data-date',
      '2025-04-16'
    )
  })

  it.each([
    { key: '{PageDown}', limit: { maxDate: '2025-05-10' } },
    { key: '{PageUp}', limit: { minDate: '2025-03-20' } },
    {
      key: '{Shift>}{PageDown}{/Shift}',
      limit: { maxDate: '2026-04-10' },
    },
    { key: '{Shift>}{PageUp}{/Shift}', limit: { minDate: '2024-04-20' } },
  ])(
    'should keep focus when $key passes a date limit with onDaysRender',
    async ({ key, limit }) => {
      const onError = vi.fn((event: ErrorEvent) => event.preventDefault())
      window.addEventListener('error', onError)

      render(
        <DatePicker
          noAnimation
          date="2025-04-16"
          onDaysRender={(days) => days}
          {...limit}
        />
      )

      await userEvent.click(getDatePickerTriggerButton())
      await userEvent.keyboard(key)
      window.removeEventListener('error', onError)

      expect(onError).not.toHaveBeenCalled()
      expect(document.activeElement.closest('td')).toHaveAttribute(
        'data-date',
        '2025-04-16'
      )
    }
  )

  it.each([
    ['2025-01-31', '{PageDown}', '2025-02-28'],
    ['2024-03-31', '{PageUp}', '2024-02-29'],
    ['2024-02-29', '{Shift>}{PageDown}{/Shift}', '2025-02-28'],
  ])(
    'should clamp page navigation from %s with %s to %s',
    async (date, key, expected) => {
      render(<DatePicker noAnimation date={date} />)
      await userEvent.click(getDatePickerTriggerButton())
      await userEvent.keyboard(key)

      expect(document.activeElement.closest('td')).toHaveAttribute(
        'data-date',
        expected
      )
    }
  )

  it.each([
    ['2025-12-01', '{PageUp}', '2025-11-03'],
    ['2025-10-31', '{PageDown}', '2025-11-28'],
    ['2025-01-31', '{Shift>}{PageDown}{/Shift}', '2026-01-30'],
  ])(
    'should keep page navigation from %s with %s in the target month when the day cannot be selected',
    async (date, key, expected) => {
      render(
        <DatePicker
          noAnimation
          date={date}
          onDaysRender={(days) =>
            days.map((day) =>
              isWeekend(day.date) ? { ...day, isInactive: true } : day
            )
          }
        />
      )
      await userEvent.click(getDatePickerTriggerButton())
      await userEvent.keyboard(key)

      expect(document.activeElement.closest('td')).toHaveAttribute(
        'data-date',
        expected
      )
    }
  )

  it('should use the locale week start for Home and End and skip unselectable days', async () => {
    render(
      <Provider locale="en-US" translations={enUS}>
        <DatePicker
          noAnimation
          date="2025-04-16"
          onDaysRender={(days) =>
            days.map((day) =>
              [13, 19].includes(day.date.getDate())
                ? { ...day, isSelectable: false }
                : day
            )
          }
        />
      </Provider>
    )

    await userEvent.click(getDatePickerTriggerButton())
    await userEvent.keyboard('{Home}')
    expect(document.activeElement.closest('td')).toHaveAttribute(
      'data-date',
      '2025-04-14'
    )

    await userEvent.keyboard('{End}')
    expect(document.activeElement.closest('td')).toHaveAttribute(
      'data-date',
      '2025-04-18'
    )
  })

  it('should not let PageDown move a range calendar without link past the other calendar', async () => {
    render(
      <DatePicker
        noAnimation
        range
        startDate="2025-10-15"
        endDate="2025-11-20"
      />
    )

    await userEvent.click(getDatePickerTriggerButton())

    const [leftTable, rightTable] = Array.from(
      document.querySelectorAll('.dnb-date-picker__calendar table')
    )
    const focusedDate = () =>
      document.activeElement.closest('td')?.getAttribute('data-date')

    act(() => {
      leftTable
        .querySelector<HTMLButtonElement>(
          'td[data-date="2025-10-15"] button'
        )
        .focus()
    })

    await userEvent.keyboard('{Shift>}{PageDown}{/Shift}')
    expect(focusedDate()).toBe('2025-10-15')

    await userEvent.keyboard('{PageDown}')
    expect(rightTable.contains(document.activeElement)).toBe(true)
    expect(focusedDate()).toBe('2025-11-15')
  })

  it('should move linked calendars together with PageDown and Shift+PageUp', async () => {
    render(
      <DatePicker
        noAnimation
        range
        link
        startDate="2024-10-01"
        endDate="2024-11-30"
      />
    )

    await userEvent.click(getDatePickerTriggerButton())

    const getTitles = () =>
      Array.from(
        document.querySelectorAll('.dnb-date-picker__header__title')
      ).map((element) => element.textContent)
    const focusedDate = () =>
      document.activeElement.closest('td')?.getAttribute('data-date')

    act(() => {
      document
        .querySelector<HTMLButtonElement>(
          'td[data-date="2024-11-15"]:not(.dnb-date-picker__day--outside-month) button'
        )
        .focus()
    })

    await userEvent.keyboard('{PageDown}')
    expect(getTitles()).toEqual(['november 2024', 'desember 2024'])
    expect(focusedDate()).toBe('2024-12-15')

    await userEvent.keyboard('{Shift>}{PageUp}{/Shift}')
    expect(getTitles()).toEqual(['november 2023', 'desember 2023'])
    expect(focusedDate()).toBe('2023-12-15')
  })

  it('should jump focus to the other calendar when arrow key crosses into its month', async () => {
    render(
      <DatePicker range startDate="2024-10-31" endDate="2024-11-05" />
    )

    await userEvent.click(getDatePickerTriggerButton())

    const tables = document.querySelectorAll(
      '.dnb-date-picker__calendar table'
    ) as NodeListOf<HTMLTableElement>
    const leftTable = tables[0]
    const rightTable = tables[1]

    // Navigate to Oct 31 in the left calendar
    act(() => {
      leftTable.focus()
    })
    await userEvent.keyboard('{ArrowDown}')

    // Move right from the last day of October — should jump to the right calendar
    const lastDayButton = leftTable.querySelector(
      'td[data-date="2024-10-31"] button'
    ) as HTMLButtonElement
    act(() => {
      lastDayButton.focus()
    })
    await userEvent.keyboard('{ArrowRight}')

    // Focus should now be in the right calendar on Nov 1
    expect(rightTable.contains(document.activeElement)).toBe(true)
    expect(
      document.activeElement.closest('td').getAttribute('data-date')
    ).toBe('2024-11-01')

    // Arrow keys should continue working from the new position
    await userEvent.keyboard('{ArrowRight}')
    expect(rightTable.contains(document.activeElement)).toBe(true)
    expect(
      document.activeElement.closest('td').getAttribute('data-date')
    ).toBe('2024-11-02')

    // Now test the reverse: navigate back to Nov 1, then go left into Oct
    await userEvent.keyboard('{ArrowLeft}') // Nov 2 → Nov 1
    await userEvent.keyboard('{ArrowLeft}') // Nov 1 → should jump to Oct 31

    // Focus should jump to the left calendar on Oct 31
    expect(leftTable.contains(document.activeElement)).toBe(true)
    expect(
      document.activeElement.closest('td').getAttribute('data-date')
    ).toBe('2024-10-31')
  })

  it.each([
    {
      key: '{ArrowLeft}',
      from: '2024-10-01',
      to: '2024-09-30',
      titles: ['september 2024', 'oktober 2024'],
    },
    {
      key: '{ArrowRight}',
      from: '2024-11-30',
      to: '2024-12-01',
      titles: ['november 2024', 'desember 2024'],
    },
  ])(
    'should move linked calendars together when arrow keys leave the calendars: $key',
    async ({ key, from, to, titles }) => {
      render(
        <DatePicker
          noAnimation
          range
          link
          startDate="2024-10-01"
          endDate="2024-11-30"
        />
      )

      await userEvent.click(getDatePickerTriggerButton())

      const fromButton = document.querySelector(
        `td[data-date="${from}"]:not(.dnb-date-picker__day--outside-month) button`
      ) as HTMLButtonElement
      act(() => {
        fromButton.focus()
      })
      await userEvent.keyboard(key)

      expect(
        Array.from(
          document.querySelectorAll('.dnb-date-picker__header__title')
        ).map((element) => element.textContent)
      ).toEqual(titles)
      expect(document.activeElement.closest('td')).toHaveAttribute(
        'data-date',
        to
      )
    }
  )

  it('should show only one calendar in range mode when rangeSingleCalendar is true', async () => {
    render(
      <DatePicker
        range
        rangeSingleCalendar
        startDate="2024-10-01"
        endDate="2024-10-15"
      />
    )

    await userEvent.click(getDatePickerTriggerButton())

    const tables = document.querySelectorAll(
      '.dnb-date-picker__calendar table'
    )
    expect(tables).toHaveLength(1)
  })

  it('should show two calendars in range mode by default', async () => {
    render(
      <DatePicker range startDate="2024-10-01" endDate="2024-10-15" />
    )

    await userEvent.click(getDatePickerTriggerButton())

    const tables = document.querySelectorAll(
      '.dnb-date-picker__calendar table'
    )
    expect(tables).toHaveLength(2)
  })

  it('should support range selection with rangeSingleCalendar', async () => {
    const onChange = vi.fn()

    render(
      <DatePicker
        range
        rangeSingleCalendar
        startDate="2024-10-01"
        endDate="2024-10-15"
        onChange={onChange}
      />
    )

    await userEvent.click(getDatePickerTriggerButton())

    // Select a start date
    const day5Button = document.querySelector(
      'td[data-date="2024-10-05"] button'
    ) as HTMLButtonElement
    await userEvent.click(day5Button)

    // Select an end date
    const day10Button = document.querySelector(
      'td[data-date="2024-10-10"] button'
    ) as HTMLButtonElement
    await userEvent.click(day10Button)

    expect(onChange).toHaveBeenLastCalledWith(
      expect.objectContaining({
        startDate: '2024-10-05',
        endDate: '2024-10-10',
      })
    )
  })

  it('should keep the picker open during tab navigation when showInput is true', async () => {
    render(<DatePicker showInput date="2024-10-01" />)

    const trigger = getDatePickerTriggerButton()

    await userEvent.click(trigger)

    await userEvent.keyboard('{ArrowLeft}')
    await userEvent.keyboard('{ArrowRight>32}')

    expect(trigger.getAttribute('aria-expanded')).toBe('true')
    expect(document.activeElement.nodeName).toBe('BUTTON')

    await userEvent.keyboard('{ArrowRight}')

    expect(trigger.getAttribute('aria-expanded')).toBe('true')
  })

  it('has a reacting start date input with valid value', async () => {
    const { rerender } = render(<DatePicker {...defaultProps} />)
    const elem = document.querySelectorAll(
      '.dnb-date-picker__input--day'
    )[0] as HTMLInputElement

    // by default we have the start day
    expect(elem.value).toBe('01')

    // listen to changes
    let changedStartDate = null
    rerender(
      <DatePicker
        {...defaultProps}
        onChange={({ startDate }) => {
          changedStartDate = startDate
        }}
      />
    )

    // change the date
    const value = '02'
    await userEvent.click(elem)
    await userEvent.keyboard(value)

    // then check the new input value
    expect(elem.value).toBe(value)

    // and the event fired value
    expect(changedStartDate).toBe(`2019-01-${value}`)

    // test prop change to make sure getDerivedStateFromProps works
    rerender(
      <DatePicker
        {...defaultProps}
        onChange={({ startDate }) => {
          changedStartDate = startDate
        }}
        startDate="2019-01-03"
      />
    )
    expect(elem.value).toBe('03')

    // reset the value
    await userEvent.keyboard('01')

    rerender(
      <DatePicker
        {...defaultProps}
        onChange={({ startDate }) => {
          changedStartDate = startDate
        }}
        startDate={defaultProps.startDate}
      />
    )
  })

  it('will set highlight class on fields with a number value', async () => {
    render(<DatePicker showInput />)

    const [day, month, year] = getDatePickerInputs()

    const test = async (elem: HTMLInputElement) => {
      expect(elem.classList).not.toContain(
        'dnb-segmented-field__section--highlight'
      )

      await userEvent.click(elem)
      await userEvent.keyboard('1')

      await waitFor(() =>
        expect(elem.classList).toContain(
          'dnb-segmented-field__section--highlight'
        )
      )

      await userEvent.keyboard('{Backspace>4}') // use 4 because of year

      await waitFor(() =>
        expect(elem.classList).not.toContain(
          'dnb-segmented-field__section--highlight'
        )
      )
    }

    await test(day)
    await test(month)
    await test(year)
  })

  it('uses shift overwrite mode for inline inputs by default', () => {
    const optionsEnhancer = vi.fn((options) => options)
    render(<DatePicker showInput {...({ optionsEnhancer } as any)} />)

    expect(optionsEnhancer).toHaveBeenCalled()
    expect(
      optionsEnhancer.mock.calls.every(
        ([options]) => options?.overwriteMode === 'shift'
      )
    ).toBe(true)
  })

  it('omits input shell class when _omitInputShellClass is true', () => {
    render(<DatePicker showInput _omitInputShellClass />)

    const wrapper = document.querySelector('.dnb-input')
    expect(
      wrapper.querySelector('.dnb-input__shell')
    ).not.toBeInTheDocument()
    expect(
      wrapper.querySelector('.dnb-input__border')
    ).not.toBeInTheDocument()
  })

  it('should reset second input fields to blank during new date selection', () => {
    render(<DatePicker {...defaultProps} />)
    fireEvent.click(
      document.querySelector('button.dnb-input__submit-button__button')
    )

    fireEvent.click(
      document.querySelectorAll(
        'table tbody button.dnb-button--secondary'
      )[10]
    )

    expect(
      (
        document.querySelectorAll(
          '.dnb-date-picker__input--year'
        )[1] as HTMLInputElement
      ).value
    ).toBe('åååå')
  })

  it('footer buttons work properly', async () => {
    const onSubmit = vi.fn()
    const onCancel = vi.fn()
    const onReset = vi.fn()

    const date = '2020-10-20'

    render(
      <DatePicker
        date={date}
        open
        noAnimation
        preventClose
        showResetButton
        showCancelButton
        showSubmitButton
        onSubmit={onSubmit}
        onCancel={onCancel}
        onReset={onReset}
      />
    )

    const [day, month, year] = getDatePickerInputs()

    const resetButton = document.querySelector(
      'button[data-testid="reset"]'
    )
    const cancelButton = document.querySelector(
      'button[data-testid="cancel"]'
    )
    const submitButton = document.querySelector(
      'button[data-testid="submit"]'
    )

    // Check labels
    expect(resetButton).toBeInTheDocument()
    expect(resetButton).toHaveTextContent('Tilbakestill')

    expect(cancelButton).toBeInTheDocument()
    expect(cancelButton).toHaveTextContent('Avbryt')

    expect(submitButton).toBeInTheDocument()
    expect(submitButton).toHaveTextContent('Ok')

    // Validate initial values
    expect(day).toHaveValue('20')
    expect(month).toHaveValue('10')
    expect(year).toHaveValue('2020')

    // Test reset button
    await userEvent.click(screen.getByLabelText('fredag 9. oktober 2020'))
    await userEvent.click(resetButton)

    expect(onReset).toHaveBeenCalled()
    expect(onReset).toHaveBeenCalledWith(expect.objectContaining({ date }))

    expect(day).toHaveValue('20')
    expect(month).toHaveValue('10')
    expect(year).toHaveValue('2020')

    // Test submit button
    await userEvent.click(screen.getByLabelText('torsdag 8. oktober 2020'))
    await userEvent.click(submitButton)

    expect(day).toHaveValue('08')
    expect(month).toHaveValue('10')
    expect(year).toHaveValue('2020')

    expect(onSubmit).toHaveBeenCalled()
    expect(onSubmit).toHaveBeenCalledWith(
      expect.objectContaining({ date: '2020-10-08' })
    )

    // Test cancel button
    await userEvent.click(screen.getByLabelText('fredag 9. oktober 2020'))
    await userEvent.click(submitButton)
    await userEvent.click(screen.getByLabelText('torsdag 8. oktober 2020'))
    await userEvent.click(screen.getByLabelText('mandag 5. oktober 2020'))
    await userEvent.click(cancelButton)
    expect(onCancel).toHaveBeenCalled()

    expect(day).toHaveValue('09')
    expect(month).toHaveValue('10')
    expect(year).toHaveValue('2020')

    expect(onCancel).toHaveBeenCalledWith(
      expect.objectContaining({ date: '2020-10-09' })
    )
  })

  it('should update submittedDates on reopen so cancel reverts to current value', async () => {
    const { rerender } = render(
      <DatePicker
        date="2023-01-16"
        showInput
        showCancelButton
        noAnimation
      />
    )

    const [day, month, year] = Array.from(
      document.querySelectorAll('.dnb-date-picker__input')
    ) as Array<HTMLInputElement>

    expect(day).toHaveValue('16')
    expect(month).toHaveValue('01')
    expect(year).toHaveValue('2023')

    // Open the picker, then close it
    const submitButton = document.querySelector(
      'button.dnb-input__submit-button__button'
    )
    await userEvent.click(submitButton)
    await userEvent.click(submitButton)

    // Change the date via props (simulating an external value change)
    rerender(
      <DatePicker
        date="2025-06-25"
        showInput
        showCancelButton
        noAnimation
      />
    )

    expect(day).toHaveValue('25')
    expect(month).toHaveValue('06')
    expect(year).toHaveValue('2025')

    // Open picker and cancel — should keep the current value (2025-06-25)
    await userEvent.click(submitButton)
    await userEvent.click(
      document.querySelector('button[data-testid="cancel"]')
    )

    expect(day).toHaveValue('25')
    expect(month).toHaveValue('06')
    expect(year).toHaveValue('2025')
  })

  describe('cancel when there was no date at open', () => {
    const now = new Date()
    const midMonth = `${now.getFullYear()}-${String(
      now.getMonth() + 1
    ).padStart(2, '0')}-15`

    const getInputValues = () =>
      getDatePickerInputs().map((input) => input.value)

    const clickCancel = () =>
      userEvent.click(
        document.querySelector('button[data-testid="cancel"]')
      )

    it('should empty the input fields of a picked date', async () => {
      render(
        <DatePicker date={null} showInput showCancelButton noAnimation />
      )

      await userEvent.click(getDatePickerTriggerButton())
      await userEvent.click(
        document.querySelector(`td[data-date="${midMonth}"] button`)
      )

      expect(getInputValues()[0]).toBe('15')

      await clickCancel()

      expect(getInputValues()).toEqual(['dd', 'mm', 'åååå'])
    })

    it('should empty the input fields of a picked start date in range mode', async () => {
      render(
        <DatePicker
          startDate={null}
          endDate={null}
          range
          showInput
          noAnimation
        />
      )

      await userEvent.click(getDatePickerTriggerButton())
      await userEvent.click(
        document.querySelector(
          `.dnb-date-picker__calendar td[data-date="${midMonth}"] button`
        )
      )

      expect(getInputValues()[0]).toBe('15')

      await clickCancel()

      expect(getInputValues()).toEqual([
        'dd',
        'mm',
        'åååå',
        'dd',
        'mm',
        'åååå',
      ])
    })

    it('should empty a picked end date when only a part of it was typed at open', async () => {
      const [year, month] = midMonth.split('-')

      render(
        <DatePicker
          startDate={`${year}-${month}-10`}
          endDate={null}
          range
          showInput
          noAnimation
        />
      )

      await typeInField(getDatePickerInputs()[3], '2')

      expect(getInputValues()).toEqual([
        '10',
        month,
        year,
        '2d',
        'mm',
        'åååå',
      ])

      await userEvent.click(getDatePickerTriggerButton())
      await userEvent.click(
        document.querySelector(
          `.dnb-date-picker__calendar td[data-date="${midMonth}"] button`
        )
      )

      expect(getInputValues()).toEqual([
        '10',
        month,
        year,
        '15',
        month,
        year,
      ])

      await clickCancel()

      expect(getInputValues()).toEqual([
        '10',
        month,
        year,
        'dd',
        'mm',
        'åååå',
      ])
    })

    it('should keep a partly typed date when nothing was picked', async () => {
      render(
        <DatePicker date={null} showInput showCancelButton noAnimation />
      )

      await typeInField(getDatePickerInputs()[0], '15')

      expect(getInputValues()).toEqual(['15', 'mm', 'åååå'])

      await userEvent.click(getDatePickerTriggerButton())
      await clickCancel()

      expect(getInputValues()).toEqual(['15', 'mm', 'åååå'])
    })
  })

  it('should empty the input fields when clicking the reset button when `date` is `undefined`', async () => {
    const onReset = vi.fn()

    render(
      <DatePicker
        date={undefined}
        onReset={onReset}
        showResetButton
        showInput
      />
    )

    const [day, month, year] =
      getDatePickerInputs() as Array<HTMLInputElement>

    // Verify that the date is undefined.
    expect(day.value).toBe('dd')
    expect(month.value).toBe('mm')
    expect(year.value).toBe('åååå')

    // Enter date in the input fields to make sure the test always runs with the same month every time.
    await userEvent.click(day)
    await userEvent.keyboard('01082025')

    expect(day.value).toBe('01')
    expect(month.value).toBe('08')
    expect(year.value).toBe('2025')

    // Open the date picker and select a date.
    await userEvent.click(getDatePickerTriggerButton())
    await userEvent.click(screen.getByLabelText('torsdag 14. august 2025'))

    // Verify that the date is correct
    expect(day.value).toBe('14')
    expect(month.value).toBe('08')
    expect(year.value).toBe('2025')

    // Clear the date based on the undefined date prop and verify.
    await userEvent.click(
      document.querySelector('button[data-testid="reset"]')
    )

    expect(day.value).toBe('dd')
    expect(month.value).toBe('mm')
    expect(year.value).toBe('åååå')
  })

  it('should have functioning reset button with range pickers', async () => {
    render(
      <DatePicker
        startDate="2024-04-01"
        endDate="2024-05-17"
        showInput
        range
      />
    )

    await userEvent.click(getDatePickerTriggerButton())

    const [startDay, startMonth, startYear, endDay, endMonth, endYear] =
      Array.from(
        document.querySelectorAll('.dnb-date-picker__input')
      ) as Array<HTMLInputElement>

    expect(startDay.value).toBe('01')
    expect(startMonth.value).toBe('04')
    expect(startYear.value).toBe('2024')
    expect(endDay.value).toBe('17')
    expect(endMonth.value).toBe('05')
    expect(endYear.value).toBe('2024')

    await userEvent.click(screen.getByText('Avbryt'))

    expect(startDay.value).toBe('01')
    expect(startMonth.value).toBe('04')
    expect(startYear.value).toBe('2024')
    expect(endDay.value).toBe('17')
    expect(endMonth.value).toBe('05')
    expect(endYear.value).toBe('2024')

    expect(getDatePickerRoot().classList).not.toContain(
      'dnb-date-picker--open'
    )
  })

  it('footers reset button text is set by prop resetButtonText', () => {
    const resetButtonText = 'custom reset button text'

    render(
      <DatePicker
        open
        noAnimation
        showResetButton
        resetButtonText={resetButtonText}
      />
    )

    const resetElem = document.querySelector('button[data-testid="reset"]')
    expect(resetElem).toBeInTheDocument()
    expect(resetElem.textContent).toMatch(resetButtonText)
  })

  it('footer is rendered when showResetButton is provided', () => {
    render(<DatePicker open noAnimation showResetButton />)

    const datePickerFooter = document.querySelector(
      '.dnb-date-picker__footer'
    )
    expect(datePickerFooter).toBeInTheDocument()
  })

  it('footer is rendered when showCancelButton is provided', () => {
    render(<DatePicker open noAnimation showCancelButton />)

    const datePickerFooter = document.querySelector(
      '.dnb-date-picker__footer'
    )
    expect(datePickerFooter).toBeInTheDocument()
  })

  it('footer is rendered when showSubmitButton is provided', () => {
    render(<DatePicker open noAnimation showSubmitButton />)

    const datePickerFooter = document.querySelector(
      '.dnb-date-picker__footer'
    )
    expect(datePickerFooter).toBeInTheDocument()
  })

  it('footer is rendered when range is provided', () => {
    render(<DatePicker open noAnimation range />)

    const datePickerFooter = document.querySelector(
      '.dnb-date-picker__footer'
    )
    expect(datePickerFooter).toBeInTheDocument()
  })

  it('footer is not rendered', () => {
    render(
      <DatePicker
        open
        noAnimation
        showResetButton={false}
        showCancelButton={false}
        showSubmitButton={false}
        range={false}
        endDate={null}
      />
    )

    const datePickerFooter = document.querySelector(
      '.dnb-date-picker__footer'
    )
    expect(datePickerFooter).not.toBeInTheDocument()
  })

  it('has a working month correction', async () => {
    render(<DatePicker showInput />)

    const [dayElem, monthElem, yearElem] = Array.from(
      getDatePickerInputs()
    )

    // change the date
    const day = '01'
    const month = '01' // will have to make a correction internally
    const year = '2020'

    await userEvent.click(dayElem)
    await userEvent.keyboard(day)
    await userEvent.keyboard(month)
    await userEvent.keyboard(year)

    // then check the new input value
    expect(dayElem).toHaveValue(day)
    expect(monthElem).toHaveValue(month)
    expect(yearElem).toHaveValue(year)
  })

  it('has a working min and max date limitation', async () => {
    const onType = vi.fn()
    const onChange = vi.fn()

    const { rerender } = render(
      <DatePicker
        {...defaultProps}
        minDate="2019-01-02"
        maxDate="2019-02-04"
        startDate="2019-01-02T00:00:00.000Z"
        onChange={onChange}
        onType={onType}
      />
    )
    const startElem = document.querySelectorAll(
      '.dnb-date-picker__input--day'
    )[0]
    const endElem = document.querySelectorAll(
      '.dnb-date-picker__input--day'
    )[1]

    // by default we have the start day
    expect(startElem).toHaveValue('02')

    // change to invalid date (day 01 is before minDate 02)
    await userEvent.click(startElem)
    await userEvent.keyboard('01')
    expect(startElem).toHaveValue('01')
    expect(onChange).toHaveBeenLastCalledWith(
      expect.objectContaining({ isValidStartDate: false })
    )
    expect(onType).toHaveBeenLastCalledWith(
      expect.objectContaining({ isValidStartDate: false })
    )

    // change to valid date (day 03 is within range)
    await userEvent.click(startElem)
    await userEvent.keyboard('03')
    expect(startElem).toHaveValue('03')
    expect(onChange).toHaveBeenLastCalledWith(
      expect.objectContaining({ isValidStartDate: true })
    )
    expect(onType).toHaveBeenLastCalledWith(
      expect.objectContaining({ isValidStartDate: true })
    )

    // change end date to invalid (day 05 is after maxDate 04)
    await userEvent.click(endElem)
    await userEvent.keyboard('05')
    expect(endElem).toHaveValue('05')
    expect(onChange).toHaveBeenLastCalledWith(
      expect.objectContaining({
        endDate: '2019-02-05',
        isValidEndDate: false,
      })
    )
    expect(onType).toHaveBeenLastCalledWith(
      expect.objectContaining({ isValidEndDate: false })
    )

    fireEvent.click(getDatePickerTriggerButton())

    const invalidDayElem = document.querySelectorAll(
      '.dnb-date-picker__day button'
    )[1]
    expect(invalidDayElem.getAttribute('aria-label')).toBe(
      'tirsdag 1. januar 2019'
    )
    expect(invalidDayElem).toBeInTheDocument()
    expect(invalidDayElem).toHaveAttribute('disabled')
    expect(
      document.querySelectorAll('.dnb-date-picker__day button')[2]
    ).not.toHaveAttribute('disabled')

    // range mode doesn't set date/isValid on the top-level
    const lastRangeCall =
      onChange.mock.calls[onChange.mock.calls.length - 1][0]
    expect(lastRangeCall.date).toBe(undefined)
    expect(lastRangeCall.isValid).toBe(undefined)

    // Close the calendar before rerendering to non-range mode
    fireEvent.click(getDatePickerTriggerButton())

    rerender(
      <DatePicker
        {...defaultProps}
        minDate="2019-01-02"
        maxDate="2019-02-04"
        startDate="2019-01-02T00:00:00.000Z"
        onChange={onChange}
        onType={onType}
        range={false}
        endDate={null}
      />
    )

    // change the date to an invalid date (day 01 is before minDate 02)
    const nonRangeDayElem = document.querySelector(
      '.dnb-date-picker__input--day'
    ) as HTMLInputElement
    onChange.mockClear()
    await typeInField(nonRangeDayElem, '01')
    await waitFor(() => expect(nonRangeDayElem).toHaveValue('01'))

    const nonRangeInvalidCall =
      onChange.mock.calls[onChange.mock.calls.length - 1][0]
    expect(nonRangeInvalidCall.isValidStartDate).toBe(undefined)
    expect(nonRangeInvalidCall.isValidEndDate).toBe(undefined)
    expect(nonRangeInvalidCall.isValid).toBe(false)

    // change to valid date (day 03 is within range)
    await typeInField(nonRangeDayElem, '03')
    await waitFor(() => expect(nonRangeDayElem).toHaveValue('03'))
    expect(onChange).toHaveBeenLastCalledWith(
      expect.objectContaining({
        date: '2019-01-03',
        isValid: true,
      })
    )
  })

  it('has valid onType and onChange event calls', async () => {
    const onType = vi.fn()
    const onChange = vi.fn()

    render(
      <DatePicker
        id="date-picker-id"
        noAnimation={true}
        range={true}
        showInput={true}
        onType={onType}
        onChange={onChange}
      />
    )

    const startDayElem = document.querySelectorAll(
      '.dnb-date-picker__input--day'
    )[0]
    const startMonthElem = document.querySelectorAll(
      '.dnb-date-picker__input--month'
    )[0]
    const startYearElem = document.querySelectorAll(
      '.dnb-date-picker__input--year'
    )[0]

    const endDayElem = document.querySelectorAll(
      '.dnb-date-picker__input--day'
    )[1]
    const endMonthElem = document.querySelectorAll(
      '.dnb-date-picker__input--month'
    )[1]
    const endYearElem = document.querySelectorAll(
      '.dnb-date-picker__input--year'
    )[1]

    const testInteraction = async ({
      dayElem,
      monthElem,
      yearElem,
      type,
    }: {
      dayElem: Element
      monthElem: Element
      yearElem: Element
      type: 'start' | 'end'
    }) => {
      const validKey = `isValid${type === 'start' ? 'Start' : 'End'}Date`
      const dateKey = `${type}Date`

      // by default we have the placeholder
      expect(dayElem).toHaveValue('dd')

      // change the day
      await typeInField(dayElem, '03')
      expect(dayElem).toHaveValue('03')
      expect(onType).toHaveBeenLastCalledWith(
        expect.objectContaining({ [dateKey]: 'yyyy-mm-03' })
      )

      // change the month
      await typeInField(monthElem, '01')
      expect(monthElem).toHaveValue('01')
      expect(onType).toHaveBeenLastCalledWith(
        expect.objectContaining({
          [validKey]: false,
          [dateKey]: 'yyyy-01-03',
        })
      )

      // change the year halfway — date is still incomplete
      await typeInField(yearElem, '202')
      expect(yearElem).toHaveValue('202å')

      // complete the year
      const changeCountBeforeFull = onChange.mock.calls.length
      await typeInField(yearElem, '2020')
      expect(yearElem).toHaveValue('2020')

      // onChange should fire now that the date is fully valid
      await waitFor(() => {
        expect(onChange.mock.calls.length).toBeGreaterThan(
          changeCountBeforeFull
        )
      })
      expect(onChange).toHaveBeenLastCalledWith(
        expect.objectContaining({
          [dateKey]: '2020-01-03',
          [validKey]: true,
        })
      )
    }

    await testInteraction({
      type: 'start',
      dayElem: startDayElem,
      monthElem: startMonthElem,
      yearElem: startYearElem,
    })

    await testInteraction({
      type: 'end',
      dayElem: endDayElem,
      monthElem: endMonthElem,
      yearElem: endYearElem,
    })
  })

  it('has correct css classes on range selection', () => {
    render(
      <DatePicker id="date-picker-id" noAnimation range open showInput />
    )

    const FirstCalendar = document.querySelectorAll(
      '.dnb-date-picker__calendar'
    )[0]
    const SecondCalendar = document.querySelectorAll(
      '.dnb-date-picker__calendar'
    )[1]
    const firstMonthDays = FirstCalendar.querySelectorAll(
      'td.dnb-date-picker__day--selectable:not(.dnb-date-picker__day--outside-month)'
    )
    const secondMonthDays = SecondCalendar.querySelectorAll(
      'td.dnb-date-picker__day--selectable:not(.dnb-date-picker__day--outside-month)'
    )
    const firstDayElem = firstMonthDays[0]
    const lastDayElem = secondMonthDays[secondMonthDays.length - 1]

    // 1. Get ready. No selection made

    expect(
      FirstCalendar.querySelector('.dnb-date-picker__day--preview')
    ).not.toBeInTheDocument()
    expect(
      FirstCalendar.querySelector(
        '.dnb-date-picker__day--within-selection'
      )
    ).not.toBeInTheDocument()
    expect(firstDayElem.classList).not.toContain(
      'dnb-date-picker__day--start-date'
    )
    expect(firstDayElem.classList).not.toContain(
      'dnb-date-picker__day--end-date'
    )

    // 2. Click on start date

    fireEvent.click(firstDayElem.querySelector('button'))

    // 3. Should be marked with start and end date

    expect(firstDayElem.classList).toContain(
      'dnb-date-picker__day--start-date'
    )
    expect(firstDayElem.classList).toContain(
      'dnb-date-picker__day--end-date'
    )

    // 4. But still no "selection"

    expect(
      FirstCalendar.querySelector('.dnb-date-picker__day--preview')
    ).not.toBeInTheDocument()
    expect(
      FirstCalendar.querySelector(
        '.dnb-date-picker__day--within-selection'
      )
    ).not.toBeInTheDocument()

    // 5. Hover on last day

    fireEvent.mouseOver(lastDayElem.querySelector('button'))

    // 6. We should have all TDs in between, marked as "preview"
    // - and we should have marked it as the end-date

    expect(lastDayElem.classList).toContain(
      'dnb-date-picker__day--end-date'
    )
    expect(firstMonthDays[1].classList).toContain(
      'dnb-date-picker__day--preview'
    )
    expect(
      secondMonthDays[secondMonthDays.length - 2].classList
    ).toContain('dnb-date-picker__day--preview')

    // 7. simulate mouse leave the calendar

    fireEvent.mouseLeave(FirstCalendar.querySelectorAll('table')[0])

    // 8. remove the selection when mouse leaves the calendar

    expect(lastDayElem.classList).not.toContain(
      'dnb-date-picker__day--end-date'
    )
    expect(firstMonthDays[1].classList).not.toContain(
      'dnb-date-picker__day--preview'
    )
    expect(
      secondMonthDays[secondMonthDays.length - 2].classList
    ).not.toContain('dnb-date-picker__day--preview')

    // 9. Now, click on the last day as well

    fireEvent.click(lastDayElem.querySelector('button'))

    // 10. We should have all TDs in between, marked as "within-selection"

    expect(firstMonthDays[1].classList).toContain(
      'dnb-date-picker__day--within-selection'
    )
    expect(
      secondMonthDays[secondMonthDays.length - 2].classList
    ).toContain('dnb-date-picker__day--within-selection')
  })

  describe('restarting a range on the previous start date', () => {
    const getDay = (date: string) =>
      document.querySelector(`td[data-date="${date}"]`)
    const getPreviewDates = () =>
      Array.from(
        document.querySelectorAll('td.dnb-date-picker__day--preview')
      ).map((td) => td.getAttribute('data-date'))

    // A tap emits mouseover before click, without hovering the days in between
    const tapDay = (date: string) => {
      const button = getDay(date).querySelector('button')
      fireEvent.mouseOver(button)
      fireEvent.click(button)
    }

    it('shows only the new start date after a pointer restart', () => {
      const onChange = vi.fn()
      render(
        <DatePicker
          inline
          range
          startDate="2019-05-05"
          endDate="2019-06-05"
          onChange={onChange}
        />
      )

      tapDay('2019-05-10')
      tapDay('2019-05-20')
      tapDay('2019-05-10')

      expect(onChange).toHaveBeenLastCalledWith(
        expect.objectContaining({
          startDate: '2019-05-10',
          endDate: null,
        })
      )
      expect(getDay('2019-05-20')).not.toHaveClass(
        'dnb-date-picker__day--end-date'
      )
      expect(getPreviewDates()).toEqual(['2019-05-10'])

      // A genuine hover still previews the range
      fireEvent.mouseOver(getDay('2019-05-15').querySelector('button'))
      expect(getPreviewDates()).toEqual([
        '2019-05-10',
        '2019-05-11',
        '2019-05-12',
        '2019-05-13',
        '2019-05-14',
        '2019-05-15',
      ])

      tapDay('2019-05-25')

      expect(onChange).toHaveBeenLastCalledWith(
        expect.objectContaining({
          startDate: '2019-05-10',
          endDate: '2019-05-25',
        })
      )
    })

    it('shows only the new start date after a keyboard restart', async () => {
      const onChange = vi.fn()
      render(
        <DatePicker
          inline
          range
          startDate="2019-05-10"
          endDate="2019-05-12"
          onChange={onChange}
        />
      )

      const button = getDay('2019-05-12').querySelector('button')
      act(() => {
        button.focus()
      })
      await userEvent.keyboard('{ArrowLeft}{ArrowLeft}{Enter}')

      expect(onChange).toHaveBeenLastCalledWith(
        expect.objectContaining({
          startDate: '2019-05-10',
          endDate: null,
        })
      )
      expect(getDay('2019-05-11')).not.toHaveClass(
        'dnb-date-picker__day--end-date'
      )
      expect(getPreviewDates()).toEqual(['2019-05-10'])
    })
  })

  it('resets date correctly between interactions', async () => {
    let outerState
    const onChange = vi.fn(({ date }) => (outerState = date))
    const { rerender } = render(
      <DatePicker onChange={onChange} showInput date="2019-02-01" />
    )

    async function changeState() {
      const elem = getSegmentedFields()[0]
      expect(elem).toHaveValue('01')

      // 1. change the date with event
      await userEvent.click(elem)
      await userEvent.keyboard('16')
      // Simulate prop update, like a state update would do
      rerender(
        <DatePicker onChange={onChange} showInput date={outerState} />
      )

      expect(
        (
          document.querySelectorAll(
            '.dnb-input__input'
          )[0] as HTMLInputElement
        ).value
      ).toBe('16')

      // 2. change the date by prop
      rerender(
        <DatePicker onChange={onChange} showInput date="2019-02-01" />
      )

      expect(
        (
          document.querySelectorAll(
            '.dnb-input__input'
          )[0] as HTMLInputElement
        ).value
      ).toBe('01')
    }

    await changeState()
    expect(onChange).toHaveBeenCalledTimes(2)

    await changeState()
    expect(onChange).toHaveBeenCalledTimes(4)
  })

  it('should reset on setting value to null', () => {
    const { rerender } = render(
      <DatePicker
        showInput
        range
        startDate={defaultProps.startDate}
        endDate={defaultProps.endDate}
      />
    )

    rerender(
      <DatePicker
        showInput
        range
        startDate={null}
        endDate={defaultProps.endDate}
      />
    )
    expect(
      (
        document.querySelectorAll(
          '.dnb-input__input'
        )[0] as HTMLInputElement
      ).value
    ).toBe('dd')
    expect(
      (
        document.querySelectorAll(
          '.dnb-input__input'
        )[3] as HTMLInputElement
      ).value
    ).toBe('15')

    rerender(
      <DatePicker showInput range startDate={null} endDate={null} />
    )
    expect(
      (
        document.querySelectorAll(
          '.dnb-input__input'
        )[5] as HTMLInputElement
      ).value
    ).toBe('åååå')
  })

  it('should clear internal date when null is passed', async () => {
    const onChange = vi.fn()

    const { rerender } = render(
      <DatePicker onChange={onChange} showInput />
    )

    const dayInput = document.querySelector('.dnb-date-picker__input--day')
    const monthInput = document.querySelector(
      '.dnb-date-picker__input--month'
    )
    const yearInput = document.querySelector(
      '.dnb-date-picker__input--year'
    )

    // Typing a valid end date
    await userEvent.click(dayInput)
    await userEvent.keyboard('29112025')

    expect(dayInput).toHaveValue('29')
    expect(monthInput).toHaveValue('11')
    expect(yearInput).toHaveValue('2025')

    expect(onChange).toHaveBeenCalledTimes(1)
    expect(onChange).toHaveBeenLastCalledWith(
      expect.objectContaining({
        date: '2025-11-29',
      })
    )

    rerender(<DatePicker onChange={onChange} showInput date={null} />)

    expect(dayInput).toHaveValue('dd')
    expect(monthInput).toHaveValue('mm')
    expect(yearInput).toHaveValue('åååå')

    // Typing a valid end date
    await userEvent.click(dayInput)
    await userEvent.keyboard('29')

    expect(dayInput).toHaveValue('29')
    expect(monthInput).toHaveValue('mm')
    expect(yearInput).toHaveValue('åååå')

    expect(onChange).toHaveBeenCalledTimes(1)
  })

  it('should clear the date when the date props change to an empty string', () => {
    const { rerender } = render(
      <>
        <DatePicker showInput date="2025-04-08" />
        <DatePicker
          showInput
          range
          startDate="2025-04-08"
          endDate="2025-04-10"
        />
      </>
    )

    rerender(
      <>
        <DatePicker showInput date="" />
        <DatePicker showInput range startDate="" endDate="" />
      </>
    )

    expect(getDatePickerInputs().map(({ value }) => value)).toEqual([
      ...['dd', 'mm', 'åååå'],
      ...['dd', 'mm', 'åååå', 'dd', 'mm', 'åååå'],
    ])
  })

  it('should keep the date when the date props change to undefined', () => {
    const { rerender } = render(
      <>
        <DatePicker showInput date="2025-04-08" />
        <DatePicker
          showInput
          range
          startDate="2025-04-08"
          endDate="2025-04-10"
        />
      </>
    )

    rerender(
      <>
        <DatePicker showInput date={undefined} />
        <DatePicker
          showInput
          range
          startDate={undefined}
          endDate={undefined}
        />
      </>
    )

    expect(getDatePickerInputs().map(({ value }) => value)).toEqual([
      ...['08', '04', '2025'],
      ...['08', '04', '2025', '10', '04', '2025'],
    ])
  })

  it('has a reacting end date input with valid value', async () => {
    const { rerender } = render(
      <DatePicker
        showInput
        range
        startDate={defaultProps.startDate}
        endDate={defaultProps.endDate}
      />
    )
    const elem = document.querySelectorAll(
      '.dnb-date-picker__input--day'
    )[1]

    // by default we have the start day
    expect(elem).toHaveValue('15')

    // listen to changes
    let changedStartDate = null
    rerender(
      <DatePicker
        showInput
        range
        startDate={null}
        endDate={defaultProps.endDate}
        onChange={({ endDate }) => {
          changedStartDate = endDate
        }}
      />
    )

    expect(getDatePickerInputs()[0].value).toBe('dd')

    // change the date
    const value = '16'
    await userEvent.click(elem)
    await userEvent.keyboard(value)

    // then check the new input value
    expect(elem).toHaveValue(value)

    // and the event fired value
    expect(changedStartDate).toBe(`2019-02-${value}`)

    // test prop change to make sure getDerivedStateFromProps works
    rerender(
      <DatePicker
        showInput
        range
        startDate={null}
        endDate="2019-02-17"
        onChange={({ endDate }) => {
          changedStartDate = endDate
        }}
      />
    )
    expect(elem).toHaveValue('17')

    // reset the value
    await userEvent.click(elem)
    await userEvent.keyboard('15')

    rerender(
      <DatePicker
        showInput
        range
        startDate={defaultProps.startDate}
        endDate="2019-02-17"
        onChange={({ endDate }) => {
          changedStartDate = endDate
        }}
      />
    )
  })

  it('should return all additional attributes the event return', () => {
    const myEvent = vi.fn()
    const params = { 'data-attr': 'value' }
    render(<DatePicker onOpen={myEvent} {...params} />)
    fireEvent.click(getDatePickerTriggerButton())
    expect(myEvent.mock.calls.length).toBe(1)
    expect(myEvent.mock.calls[0][0].attributes).toMatchObject(params)
  })

  it('is displaying correct month', async () => {
    render(
      <DatePicker
        showInput
        range
        startDate={defaultProps.startDate}
        endDate={defaultProps.endDate}
      />
    )

    fireEvent.click(getDatePickerTriggerButton())

    const elem = document.querySelectorAll(
      '.dnb-date-picker__input--day'
    )[1] as HTMLInputElement
    await userEvent.click(elem)
    await userEvent.keyboard('15')

    expect(
      document.querySelectorAll('.dnb-date-picker__header__title')[0]
        .textContent
    ).toBe('januar 2019')

    expect(
      document.querySelector(
        'td.dnb-date-picker__day--start-date .dnb-button__text'
      ).textContent
    ).toBe('1')

    await waitFor(() => {
      expect(
        document.querySelector(
          'td.dnb-date-picker__day--end-date .dnb-button__text'
        ).textContent
      ).toBe('15')
    })

    // from now on, check the second calendar
    fireEvent.click(
      document
        .querySelectorAll('.dnb-date-picker__calendar')[1]
        .querySelector('button.dnb-date-picker__next')
    )

    expect(
      document.querySelectorAll('.dnb-date-picker__header__title')[1]
        .textContent
    ).toBe('mars 2019')
  })

  it('should have a aria-describedby on first focus', () => {
    const label = 'Input Label'
    render(
      <DatePicker
        id="custom-id"
        label={label}
        showInput
        range
        startDate={defaultProps.startDate}
        endDate={defaultProps.endDate}
      />
    )

    const legendElem = document.querySelector('fieldset > legend')
    expect(legendElem.textContent).toBe(label)
    expect(legendElem.classList).toContain('dnb-sr-only')
  })

  it('should select first caret position on first focus', async () => {
    render(
      <DatePicker
        id="custom-id"
        label="Input Label"
        range
        startDate={defaultProps.startDate}
      />
    )

    const inputElement = document.querySelector(
      '.dnb-input__input'
    ) as HTMLInputElement

    fireEvent.mouseDown(inputElement)
    expect(document.activeElement).toBe(inputElement)
    expect(inputElement.selectionStart).toBe(0)
    expect(inputElement.selectionEnd).toBe(2)

    await userEvent.click(inputElement)

    expect(inputElement.selectionStart).toBe(0)
    expect(inputElement.selectionEnd).toBe(2)

    await userEvent.keyboard('A')

    expect(inputElement.selectionStart).toBe(0)
    expect(inputElement.selectionEnd).toBe(2)

    fireEvent.mouseUp(inputElement)

    expect(inputElement.selectionStart).toBe(0)
    expect(inputElement.selectionEnd).toBe(2)

    // Blur first so re-clicking triggers a new onFocus
    await userEvent.click(document.body)
    await userEvent.click(inputElement)

    expect(inputElement.selectionStart).toBe(0)
    expect(inputElement.selectionEnd).toBe(2)
  })

  it('should focus on date picker on opening', async () => {
    render(
      <DatePicker
        id="custom-id"
        label="Input Label"
        showInput
        range
        startDate={defaultProps.startDate}
        endDate={defaultProps.endDate}
      />
    )

    const element = getDatePickerRoot()
    const buttonElement = document.querySelector(
      'button.dnb-input__submit-button__button'
    )

    fireEvent.click(buttonElement)

    expect(element.classList).toContain('dnb-date-picker--open')

    await waitFor(() => {
      const selectedDayButton = document.querySelector(
        'td[aria-selected="true"] button'
      )
      expect(document.activeElement).toBe(selectedDayButton)
    })
  })

  it('should focus on selected start day when opening with a date set', async () => {
    render(
      <DatePicker
        id="custom-id"
        label="Input Label"
        showInput
        startDate="2019-01-15"
        noAnimation
      />
    )

    const buttonElement = document.querySelector(
      'button.dnb-input__submit-button__button'
    )

    fireEvent.click(buttonElement)

    await waitFor(() => {
      const selectedDayButton = document.querySelector(
        'td[aria-selected="true"] button'
      )
      expect(document.activeElement).toBe(selectedDayButton)
    })
  })

  it('should focus on selected start day in range mode when opening with dates set', async () => {
    render(
      <DatePicker
        id="custom-id"
        label="Input Label"
        showInput
        range
        startDate="2019-01-15"
        endDate="2019-02-15"
        noAnimation
      />
    )

    const buttonElement = document.querySelector(
      'button.dnb-input__submit-button__button'
    )

    fireEvent.click(buttonElement)

    await waitFor(() => {
      const selectedDayButton = document.querySelector(
        'td[aria-selected="true"] button'
      )
      expect(document.activeElement).toBe(selectedDayButton)
    })
  })

  it('should focus on table when opening without a date set', async () => {
    render(
      <DatePicker
        id="custom-id"
        label="Input Label"
        showInput
        noAnimation
      />
    )

    const buttonElement = document.querySelector(
      'button.dnb-input__submit-button__button'
    )

    fireEvent.click(buttonElement)

    const tableElement = document.querySelector('table')

    await waitFor(() => {
      expect(document.activeElement).toBe(tableElement)
    })
  })

  it('should not set focus when disableAutofocus is set', () => {
    render(
      <DatePicker
        id="custom-id"
        label="Input Label"
        showInput
        disableAutofocus
        startDate={defaultProps.startDate}
      />
    )

    const element = getDatePickerRoot()
    const buttonElement = document.querySelector(
      'button.dnb-input__submit-button__button'
    )

    expect(document.activeElement).toBe(document.body)

    fireEvent.click(buttonElement)

    expect(document.activeElement).toBe(document.body)
    expect(element.classList).toContain('dnb-date-picker--open')
  })

  it('should react on keydown events', async () => {
    render(
      <DatePicker
        showInput
        range
        startDate={defaultProps.startDate}
        endDate={defaultProps.endDate}
        id="unique-id"
      />
    )

    const [dayElem, monthElem] =
      getDatePickerInputs() as Array<HTMLInputElement>

    // and simulate a right keydown
    await userEvent.click(dayElem)
    await userEvent.keyboard('{ArrowRight}')

    // and check the class of that element
    await waitFor(() => {
      expect(document.activeElement.classList).toContain(
        'dnb-date-picker__input--month'
      )
    })

    // and simulate a left keydown
    await userEvent.click(monthElem)
    await userEvent.keyboard('{ArrowLeft}')

    // and check the class of that element
    await waitFor(() => {
      expect(document.activeElement.classList).toContain(
        'dnb-date-picker__input--day'
      )
    })
  })

  it('should display correct start and end month on opening the date picker', async () => {
    render(
      <DatePicker startMonth="2024-01-01" endMonth="2024-12-31" range />
    )

    await userEvent.click(screen.getByLabelText('Åpne datovelger'))

    const [startMonth, endMonth] = Array.from(
      document.querySelectorAll('.dnb-date-picker__header__title')
    )

    expect(startMonth).toHaveTextContent('januar 2024')
    expect(endMonth).toHaveTextContent('desember 2024')
  })

  it('should display month based on input value when opening picker', async () => {
    render(<DatePicker showInput />)

    const dayInput = document.querySelector('.dnb-date-picker__input--day')

    await userEvent.click(dayInput)
    await userEvent.keyboard('10022001')
    await userEvent.click(getDatePickerTriggerButton())

    const startMonth = document.querySelector(
      '.dnb-date-picker__header__title'
    )
    const selectedMonth = document.querySelector('[aria-current="date"]')

    expect(startMonth).toHaveTextContent('februar 2001')
    expect(selectedMonth).toHaveAttribute(
      'aria-label',
      'lørdag 10. februar 2001'
    )
  })

  it('should display correct months in calendar view based on input value when opening the picker in range mode', async () => {
    render(
      <DatePicker startMonth="2024-01-01" endMonth="2024-12-31" range />
    )

    const [startDayInput, endDayInput] = Array.from(
      document.querySelectorAll('.dnb-date-picker__input--day')
    ) as HTMLInputElement[]

    await userEvent.click(startDayInput)
    await userEvent.keyboard('01032001')
    await userEvent.click(endDayInput)
    await userEvent.keyboard('06042003')
    await userEvent.click(getDatePickerTriggerButton())

    const [startMonth, endMonth] = Array.from(
      document.querySelectorAll('.dnb-date-picker__header__title')
    )

    const [selectedStartMonth, selectedEndMonth] = Array.from(
      document.querySelectorAll('[aria-current="date"]')
    )

    expect(startMonth).toHaveTextContent('mars 2001')
    expect(endMonth).toHaveTextContent('april 2003')
    expect(selectedStartMonth).toHaveAttribute(
      'aria-label',
      'torsdag 1. mars 2001'
    )
    expect(selectedEndMonth).toHaveAttribute(
      'aria-label',
      'søndag 6. april 2003'
    )
  })

  describe('size', () => {
    it('has correct small size', () => {
      render(<DatePicker {...defaultProps} size="small" />)
      expect(
        document.querySelector('.dnb-date-picker--small')
      ).toBeInTheDocument()
    })
    it('has correct medium size', () => {
      render(<DatePicker {...defaultProps} size="medium" />)
      expect(
        document.querySelector('.dnb-date-picker--medium')
      ).toBeInTheDocument()
    })
    it('has correct large size', () => {
      render(<DatePicker {...defaultProps} size="large" />)
      expect(
        document.querySelector('.dnb-date-picker--large')
      ).toBeInTheDocument()
    })

    it('should apply size classes to wrapped Input component when size is small', () => {
      render(<DatePicker {...defaultProps} showInput size="small" />)

      const inputWrapper = document.querySelector('.dnb-input')
      expect(inputWrapper).toHaveClass('dnb-input--small')
      expect(inputWrapper).not.toHaveClass('dnb-input--medium')
      expect(inputWrapper).not.toHaveClass('dnb-input--large')
    })

    it('should apply size classes to wrapped Input component when size is medium', () => {
      render(<DatePicker {...defaultProps} showInput size="medium" />)

      const inputWrapper = document.querySelector('.dnb-input')
      expect(inputWrapper).toHaveClass('dnb-input--medium')
      expect(inputWrapper).not.toHaveClass('dnb-input--small')
      expect(inputWrapper).not.toHaveClass('dnb-input--large')
    })

    it('should apply size classes to wrapped Input component when size is large', () => {
      render(<DatePicker {...defaultProps} showInput size="large" />)

      const inputWrapper = document.querySelector('.dnb-input')
      expect(inputWrapper).toHaveClass('dnb-input--large')
      expect(inputWrapper).not.toHaveClass('dnb-input--small')
      expect(inputWrapper).not.toHaveClass('dnb-input--medium')
    })
  })

  it('should display the correct date in calendar when date prop changes', async () => {
    const { rerender } = render(<DatePicker date="2023-01-01" showInput />)

    function getDateElements() {
      const title: HTMLLabelElement = document.querySelector(
        '.dnb-date-picker__header__title'
      )
      const button: HTMLButtonElement = document.querySelector(
        'button[aria-current="date"]'
      )

      return [title, button] as const
    }

    const inputButton = document.querySelector(
      '.dnb-input__submit-button__button'
    )

    await userEvent.click(inputButton)

    const [firstTitle, firstDateButton] = getDateElements()

    expect(firstTitle.title).toBe('Valgt måned januar 2023')
    expect(firstTitle).toHaveTextContent('januar 2023')

    expect(firstDateButton.getAttribute('aria-label')).toBe(
      'søndag 1. januar 2023'
    )
    expect(firstDateButton.children[2]).toHaveTextContent('1')

    rerender(<DatePicker date="2024-05-17" showInput />)

    await userEvent.click(inputButton)

    const [secondTitle, secondDateButton] = getDateElements()

    expect(secondTitle.title).toBe('Valgt måned mai 2024')
    expect(secondTitle).toHaveTextContent('mai 2024')

    expect(secondDateButton.getAttribute('aria-label')).toBe(
      'fredag 17. mai 2024'
    )
    expect(secondDateButton.children[2]).toHaveTextContent('17')

    rerender(<DatePicker date="2035-12-24" showInput />)

    await userEvent.click(inputButton)

    const [thirdTitle, thirdDateButton] = getDateElements()

    expect(thirdTitle.title).toBe('Valgt måned desember 2035')
    expect(thirdTitle).toHaveTextContent('desember 2035')

    expect(thirdDateButton.getAttribute('aria-label')).toBe(
      'mandag 24. desember 2035'
    )
    expect(thirdDateButton.children[2]).toHaveTextContent('24')
  })

  it('renders correct placeholder when setting locale', () => {
    const props: DatePickerAllProps = {}

    render(
      <Provider locale="en-GB">
        <DatePicker {...props} showInput={true} />
      </Provider>
    )

    const [dayElem, monthElem, yearElem] = getDatePickerInputs()

    const delimiters = document.querySelectorAll(
      '.dnb-segmented-field__delimiter'
    )

    expect(dayElem).toHaveValue('dd')
    expect(monthElem).toHaveValue('mm')
    expect(yearElem).toHaveValue('yyyy')
    // Should have 2 delimiters (between day-month and month-year)
    expect(delimiters.length).toBe(2)
    delimiters.forEach((delimiter) => {
      expect(delimiter.textContent).toBe('/')
    })
  })

  it('should use dot delimiter for Norwegian locale (nb-NO)', () => {
    render(
      <Provider locale="nb-NO">
        <DatePicker showInput />
      </Provider>
    )

    const delimiters = document.querySelectorAll(
      '.dnb-segmented-field__delimiter'
    )

    // Norwegian locale uses dots in maskPlaceholder (dd.mm.åååå)
    // Should have 2 delimiters (between day-month and month-year)
    expect(delimiters.length).toBe(2)
    delimiters.forEach((delimiter) => {
      expect(delimiter.textContent).toBe('.')
    })
  })

  it('should use slash delimiter for English locale (en-GB)', () => {
    render(
      <Provider locale="en-GB">
        <DatePicker showInput />
      </Provider>
    )

    const delimiters = document.querySelectorAll(
      '.dnb-segmented-field__delimiter'
    )

    // English locale uses slashes in maskPlaceholder (dd/mm/yyyy)
    // Should have 2 delimiters (between day-month and month-year)
    expect(delimiters.length).toBe(2)
    delimiters.forEach((delimiter) => {
      expect(delimiter.textContent).toBe('/')
    })
  })

  it('should use month-day-year order for US English locale (en-US)', () => {
    render(
      <Provider locale="en-US">
        <DatePicker showInput />
      </Provider>
    )

    const [first, second, third] = getDatePickerInputs()

    expect(first).toHaveClass('dnb-date-picker__input--month')
    expect(second).toHaveClass('dnb-date-picker__input--day')
    expect(third).toHaveClass('dnb-date-picker__input--year')

    expect(first).toHaveValue('mm')
    expect(second).toHaveValue('dd')
    expect(third).toHaveValue('yyyy')
  })

  it('should extract delimiter from custom maskPlaceholder', () => {
    render(
      <DatePicker
        showInput
        maskPlaceholder="dd-mm-yyyy"
        maskOrder="dd/mm/yyyy"
      />
    )

    const delimiters = document.querySelectorAll(
      '.dnb-segmented-field__delimiter'
    )

    // Should use delimiter from maskPlaceholder (dash), not maskOrder (slash)
    // Should have 2 delimiters (between day-month and month-year)
    expect(delimiters.length).toBe(2)
    delimiters.forEach((delimiter) => {
      expect(delimiter.textContent).toBe('-')
    })
  })

  it('renders should support `sv-SE` locale', () => {
    render(
      <Provider locale="sv-SE" translations={svSE}>
        <DatePicker
          showCancelButton
          showResetButton
          showSubmitButton
          showInput
          open
        />
      </Provider>
    )

    const dayLabels = Array.from(
      document.querySelectorAll('.dnb-date-picker__labels__day')
    )

    expect(dayLabels.at(0)).toHaveAttribute('aria-label', 'måndag')
    expect(dayLabels.at(1)).toHaveAttribute('aria-label', 'tisdag')
    expect(dayLabels.at(2)).toHaveAttribute('aria-label', 'onsdag')
    expect(dayLabels.at(3)).toHaveAttribute('aria-label', 'torsdag')
    expect(dayLabels.at(4)).toHaveAttribute('aria-label', 'fredag')
    expect(dayLabels.at(5)).toHaveAttribute('aria-label', 'lördag')
    expect(dayLabels.at(6)).toHaveAttribute('aria-label', 'söndag')

    expect(
      document.querySelector('[data-testid="cancel"]  .dnb-button__text')
        .textContent
    ).toBe('Stäng')

    expect(
      document.querySelector('[data-testid="reset"]  .dnb-button__text')
        .textContent
    ).toBe('Återställ')

    expect(
      document.querySelector('[data-testid="submit"]  .dnb-button__text')
        .textContent
    ).toBe('Okej')
  })

  it('renders should support `da-DK` locale', () => {
    render(
      <Provider locale="da-DK" translations={daDK}>
        <DatePicker
          showCancelButton
          showResetButton
          showSubmitButton
          showInput
          open
        />
      </Provider>
    )

    const dayLabels = Array.from(
      document.querySelectorAll('.dnb-date-picker__labels__day')
    )

    expect(dayLabels.at(0)).toHaveAttribute('aria-label', 'mandag')
    expect(dayLabels.at(1)).toHaveAttribute('aria-label', 'tirsdag')
    expect(dayLabels.at(2)).toHaveAttribute('aria-label', 'onsdag')
    expect(dayLabels.at(3)).toHaveAttribute('aria-label', 'torsdag')
    expect(dayLabels.at(4)).toHaveAttribute('aria-label', 'fredag')
    expect(dayLabels.at(5)).toHaveAttribute('aria-label', 'lørdag')
    expect(dayLabels.at(6)).toHaveAttribute('aria-label', 'søndag')

    expect(
      document.querySelector('[data-testid="cancel"]  .dnb-button__text')
        .textContent
    ).toBe('Annuller')

    expect(
      document.querySelector('[data-testid="reset"]  .dnb-button__text')
        .textContent
    ).toBe('Gendan')

    expect(
      document.querySelector('[data-testid="submit"]  .dnb-button__text')
        .textContent
    ).toBe('Ok')
  })

  it('should fire blur event when input loses focus with existing date', async () => {
    const onBlur = vi.fn()
    render(<DatePicker showInput onBlur={onBlur} date="2024-01-05" />)

    const [firstInput, secondInput]: Array<HTMLInputElement> = Array.from(
      document.querySelectorAll('.dnb-input__input')
    )

    await userEvent.click(firstInput)

    expect(onBlur).toHaveBeenCalledTimes(0)
    expect(document.activeElement).toBe(firstInput)

    await userEvent.click(document.body)

    expect(document.activeElement).not.toBe(firstInput)
    // Wait for deferred blur handler (requestAnimationFrame/setTimeout)
    await waitFor(() => {
      expect(onBlur).toHaveBeenCalledTimes(1)
    })
    expect(onBlur).toHaveBeenLastCalledWith(
      expect.objectContaining({
        date: '2024-01-05',
      })
    )

    await userEvent.click(secondInput)

    expect(onBlur).toHaveBeenCalledTimes(1)
    expect(document.activeElement).toBe(secondInput)

    await userEvent.click(document.body)

    expect(document.activeElement).not.toBe(secondInput)
    // Wait for deferred blur handler (requestAnimationFrame/setTimeout)
    await waitFor(() => {
      expect(onBlur).toHaveBeenCalledTimes(2)
    })
    expect(onBlur).toHaveBeenLastCalledWith(
      expect.objectContaining({ date: '2024-01-05' })
    )
  })

  it('should fire blur event with `date`', async () => {
    const onBlur = vi.fn()
    render(<DatePicker showInput onBlur={onBlur} />)

    const dayInput = document.querySelector('.dnb-date-picker__input--day')
    const yearInput = document.querySelector(
      '.dnb-date-picker__input--year'
    ) as HTMLInputElement

    // Type day
    await userEvent.click(dayInput)
    await userEvent.keyboard('12')
    // Blur doesn't fire during typing, only when focus leaves
    expect(onBlur).toHaveBeenCalledTimes(0)

    // Type month
    await userEvent.keyboard('11')
    expect(onBlur).toHaveBeenCalledTimes(0)

    // Type year
    await userEvent.keyboard('202')
    await userEvent.click(document.body)
    await waitFor(() => {
      expect(onBlur).toHaveBeenCalledTimes(1)
    })
    expect(onBlur).toHaveBeenLastCalledWith(
      expect.objectContaining({
        date: null,
      })
    )

    await userEvent.click(yearInput)
    yearInput.setSelectionRange(0, 0)
    await userEvent.keyboard('2025')
    await userEvent.click(document.body)
    await waitFor(() => {
      expect(onBlur).toHaveBeenCalledTimes(2)
    })
    expect(onBlur).toHaveBeenLastCalledWith(
      expect.objectContaining({
        date: '2025-11-12',
      })
    )

    // Remove part of year to make date partial again
    await userEvent.click(yearInput)
    await userEvent.keyboard('{ArrowRight>4}{Backspace}')
    await userEvent.click(document.body)
    await waitFor(() => {
      expect(onBlur).toHaveBeenCalledTimes(3)
    })
    expect(onBlur).toHaveBeenLastCalledWith(
      expect.objectContaining({
        date: null,
      })
    )
  })

  it('should fire focus event with `date`', async () => {
    const onFocus = vi.fn()
    render(<DatePicker showInput onFocus={onFocus} />)

    const dayInput = document.querySelector('.dnb-date-picker__input--day')
    const monthInput = document.querySelector(
      '.dnb-date-picker__input--month'
    )
    const yearInput = document.querySelector(
      '.dnb-date-picker__input--year'
    ) as HTMLInputElement

    // Focus day
    await userEvent.click(dayInput)
    expect(onFocus).toHaveBeenCalledTimes(1)
    expect(onFocus).toHaveBeenLastCalledWith(
      expect.objectContaining({
        date: null,
        isValid: false,
      })
    )

    // Type day
    await userEvent.keyboard('12')
    expect(onFocus).toHaveBeenCalledTimes(1)

    // Type month
    await userEvent.keyboard('11')
    expect(onFocus).toHaveBeenCalledTimes(1)

    // Type year
    await userEvent.keyboard('202')
    expect(onFocus).toHaveBeenCalledTimes(1)

    // Focus month
    await userEvent.click(monthInput)
    expect(onFocus).toHaveBeenCalledTimes(1)

    // Focus year
    await userEvent.click(yearInput)
    expect(onFocus).toHaveBeenCalledTimes(1)
    expect(onFocus).toHaveBeenLastCalledWith(
      expect.objectContaining({
        date: null,
        isValid: false,
      })
    )

    // Complete year – select-all is active after click, so type full value
    await userEvent.keyboard('2025')
    expect(onFocus).toHaveBeenCalledTimes(1)

    await userEvent.click(document.body)

    // Focus day again
    await userEvent.click(dayInput)
    expect(onFocus).toHaveBeenCalledTimes(2)
    expect(onFocus).toHaveBeenLastCalledWith(
      expect.objectContaining({
        date: '2025-11-12',
        isValid: true,
      })
    )
  })

  it('should fire focus event with `startDate` and `endDate`', async () => {
    const onFocus = vi.fn()
    render(<DatePicker showInput range onFocus={onFocus} />)

    const startDayInput = document.querySelector(
      '.dnb-date-picker__input--day'
    )
    const startMonthInput = document.querySelector(
      '.dnb-date-picker__input--month'
    )
    const [startYearInput, endYearInput] = Array.from(
      document.querySelectorAll('.dnb-date-picker__input--year')
    ) as Array<HTMLInputElement>
    const endDayInput = Array.from(
      document.querySelectorAll('.dnb-date-picker__input--day')
    )[1]

    // Focus start day
    await userEvent.click(startDayInput)
    expect(onFocus).toHaveBeenCalledTimes(1)
    expect(onFocus).toHaveBeenLastCalledWith(
      expect.objectContaining({
        startDate: null,
        endDate: null,
        isValidStartDate: false,
        isValidEndDate: false,
      })
    )

    // Type day
    await userEvent.keyboard('12')
    expect(onFocus).toHaveBeenCalledTimes(1)

    // Type month
    await userEvent.keyboard('12')
    expect(onFocus).toHaveBeenCalledTimes(1)

    // Type year - completing the start date moves focus to the end field
    await userEvent.keyboard('1212')
    expect(onFocus).toHaveBeenCalledTimes(2)
    expect(onFocus).toHaveBeenLastCalledWith(
      expect.objectContaining({
        startDate: '1212-12-12',
        endDate: null,
        isValidStartDate: true,
        isValidEndDate: false,
      })
    )

    // Returning to the first segmented field triggers a new focus event
    await userEvent.click(startMonthInput)
    expect(onFocus).toHaveBeenCalledTimes(3)

    // Focus end day - clicking the other segmented field triggers focus
    await userEvent.click(endDayInput)
    expect(onFocus).toHaveBeenCalledTimes(4)
    expect(onFocus).toHaveBeenLastCalledWith(
      expect.objectContaining({
        startDate: '1212-12-12',
        endDate: null,
        isValidStartDate: true,
        isValidEndDate: false,
      })
    )

    // Type day
    await userEvent.keyboard('12')
    expect(onFocus).toHaveBeenCalledTimes(4)

    // Type month
    await userEvent.keyboard('12')
    expect(onFocus).toHaveBeenCalledTimes(4)

    // Type year - focus stays within the end segmented field
    await userEvent.keyboard('1212')
    expect(onFocus).toHaveBeenCalledTimes(4)

    // Focus end year - still within the same segmented field
    await userEvent.click(endYearInput)
    expect(onFocus).toHaveBeenCalledTimes(4)

    // Remove part of end year
    await userEvent.keyboard('{ArrowRight>4}{Backspace}')
    expect(onFocus).toHaveBeenCalledTimes(4)

    // Focus start year - returning to the first segmented field triggers focus
    await userEvent.click(startYearInput)
    expect(onFocus).toHaveBeenCalledTimes(5)
    expect(onFocus).toHaveBeenLastCalledWith(
      expect.objectContaining({
        startDate: '1212-12-12',
        endDate: null,
        isValidStartDate: true,
        isValidEndDate: false,
      })
    )

    // Remove part of start year without leaving the segmented field
    await userEvent.keyboard('{ArrowRight>4}{Backspace>6}')
    expect(onFocus).toHaveBeenCalledTimes(7)

    await userEvent.click(document.body)

    // Focus start day again
    await userEvent.click(startDayInput)
    expect(onFocus).toHaveBeenCalledTimes(8)
    expect(onFocus).toHaveBeenLastCalledWith(
      expect.objectContaining({
        startDate: null,
        endDate: null,
        isValidStartDate: false,
        isValidEndDate: false,
      })
    )
  })

  it('should fire blur event with `startDate` and `endDate`', async () => {
    const onBlur = vi.fn()
    render(<DatePicker showInput range onBlur={onBlur} />)

    const startDayInput = document.querySelector(
      '.dnb-date-picker__input--day'
    )
    const [startYearInput, endYearInput] = Array.from(
      document.querySelectorAll('.dnb-date-picker__input--year')
    ) as HTMLInputElement[]

    // Type day
    await userEvent.click(startDayInput)
    await userEvent.keyboard('12')
    // Blur doesn't fire during typing, only when focus leaves
    expect(onBlur).toHaveBeenCalledTimes(0)

    // Type month
    await userEvent.keyboard('12')
    expect(onBlur).toHaveBeenCalledTimes(0)

    // Type year - auto-advance moves focus to end day field, triggering blur on start group
    await userEvent.keyboard('1212')
    await waitFor(() => {
      expect(onBlur).toHaveBeenCalledTimes(1)
    })

    const endDayInput = document.querySelectorAll(
      '.dnb-date-picker__input--day'
    )[1] as HTMLInputElement

    // Focus is already in the end day field from auto-advance, so no additional blur
    await userEvent.click(endDayInput)
    expect(onBlur).toHaveBeenLastCalledWith(
      expect.objectContaining({
        startDate: '1212-12-12',
        endDate: null,
        isValidStartDate: true,
        isValidEndDate: false,
      })
    )

    // Type the end date in the end field
    await userEvent.keyboard('12121212')
    // Clicking body triggers blur
    await userEvent.click(document.body)
    await waitFor(() => {
      expect(onBlur).toHaveBeenCalledTimes(2)
    })
    expect(onBlur).toHaveBeenLastCalledWith(
      expect.objectContaining({
        startDate: '1212-12-12',
        endDate: '1212-12-12',
        isValidStartDate: true,
        isValidEndDate: true,
      })
    )

    // Remove the whole end group
    await userEvent.click(endYearInput)
    fireEvent.keyDown(endYearInput, {
      key: 'a',
      ctrlKey: true,
    })
    fireEvent.keyDown(endYearInput, {
      key: 'Backspace',
    })
    await userEvent.click(document.body)
    await waitFor(() => {
      expect(onBlur).toHaveBeenCalledTimes(3)
    })
    expect(onBlur).toHaveBeenLastCalledWith(
      expect.objectContaining({
        startDate: '1212-12-12',
        endDate: null,
        isValidStartDate: true,
        isValidEndDate: false,
      })
    )

    // Remove part of start year
    await userEvent.click(startYearInput)
    await userEvent.keyboard('{Backspace}')
    // Clicking body triggers blur
    await userEvent.click(document.body)
    await waitFor(() => {
      expect(onBlur).toHaveBeenCalledTimes(4)
    })
    expect(onBlur).toHaveBeenLastCalledWith(
      expect.objectContaining({
        startDate: null,
        endDate: null,
        isValidStartDate: false,
        isValidEndDate: false,
      })
    )
  })

  it("should have today's date enabled in calendar if minDate is today", async () => {
    const minDate = new Date()

    render(<DatePicker minDate={minDate} />)

    const button = document.querySelector(
      '.dnb-input__submit-element > button'
    )

    await userEvent.click(button)

    const todayButton = document.querySelector(
      '.dnb-date-picker__day--today > button'
    )

    expect(todayButton).not.toBeDisabled()
  })

  it('should describe the button of today for screen readers', async () => {
    render(<DatePicker noAnimation />)

    await userEvent.click(getDatePickerTriggerButton())

    const todayButton = document.querySelector(
      '.dnb-date-picker__day--today > button'
    )
    const otherButton = document.querySelector(
      '.dnb-date-picker__day:not(.dnb-date-picker__day--today) > button'
    )

    expect(todayButton).toHaveAccessibleDescription('I dag')
    expect(todayButton.getAttribute('aria-label')).not.toContain('I dag')
    expect(otherButton).not.toHaveAttribute('aria-describedby')
  })

  it('should describe the buttons within the selected range for screen readers', async () => {
    render(
      <DatePicker
        noAnimation
        range
        startDate="2025-04-08"
        endDate="2025-04-10"
      />
    )

    await userEvent.click(getDatePickerTriggerButton())

    const [leftTable] = Array.from(
      document.querySelectorAll('.dnb-date-picker__calendar table')
    )
    const getButton = (date: string) =>
      leftTable.querySelector(`td[data-date="${date}"] button`)

    expect(getButton('2025-04-09')).toHaveAccessibleDescription(
      'Innenfor valgt datoperiode'
    )
    expect(getButton('2025-04-09')).toHaveAttribute(
      'aria-label',
      'onsdag 9. april 2025'
    )
    expect(getButton('2025-04-08')).not.toHaveAttribute('aria-describedby')
    expect(getButton('2025-04-10')).not.toHaveAttribute('aria-describedby')
    expect(getButton('2025-04-11')).not.toHaveAttribute('aria-describedby')
  })

  it('should update calendar when changing minDate', async () => {
    // Use a day in the middle of a month, so tomorrow is in the same month
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date('2026-10-22T12:00:00'))

    const DatePickerComponent = () => {
      const today = new Date()
      const [minDate, setMinDate] = useState(today)

      const tomorrow = new Date()
      tomorrow.setDate(tomorrow.getDate() + 1)
      return (
        <>
          <Button
            onClick={() => {
              setMinDate(tomorrow)
            }}
          >
            Click me
          </Button>
          <DatePicker minDate={minDate} />
        </>
      )
    }

    try {
      render(<DatePickerComponent />)

      const button = document.querySelector(
        '.dnb-input__submit-element > button'
      )

      await userEvent.click(button)

      const todayButton = document.querySelector(
        '.dnb-date-picker__day--today > button'
      )

      expect(todayButton).not.toBeDisabled()

      await userEvent.click(screen.getByText('Click me'))

      expect(todayButton).toBeDisabled()
    } finally {
      vi.useRealTimers()
    }
  })

  it.each<[string, Partial<DatePickerAllProps>, string]>([
    ['minDate', { minDate: '2026-10-10' }, '2026-10-05'],
    ['maxDate', { maxDate: '2026-10-20' }, '2026-10-25'],
  ])(
    'should remove %s when it is set to undefined after mount',
    async (_, limit, dateOutsideLimit) => {
      const { rerender } = render(
        <DatePicker noAnimation date="2026-10-15" {...limit} />
      )

      rerender(<DatePicker noAnimation date="2026-10-15" />)
      await userEvent.click(getDatePickerTriggerButton())

      expect(
        document.querySelector(
          `td[data-date="${dateOutsideLimit}"] button`
        )
      ).not.toBeDisabled()
    }
  )

  it('should not fit the range months to a removed maxDate', async () => {
    const { rerender } = render(
      <DatePicker
        noAnimation
        range
        startDate="2025-01-10"
        endDate="2025-01-20"
        maxDate="2025-06-30"
      />
    )

    rerender(
      <DatePicker
        noAnimation
        range
        startDate="2025-06-10"
        endDate="2025-06-20"
      />
    )
    await userEvent.click(getDatePickerTriggerButton())

    const titles = Array.from(
      document.querySelectorAll('.dnb-date-picker__header__title')
    ).map((element) => element.textContent)

    expect(titles).toEqual(['juni 2025', 'juli 2025'])
  })

  it('should tab to next element after closing date picker', async () => {
    render(
      <>
        <DatePicker
          noAnimation={true}
          showInput
          date={new Date('2025-02-12')}
        />
        <Input id="my-input" />
      </>
    )

    const focusTrigger = async () => {
      const trigger = getDatePickerTriggerButton()
      for (let i = 0; i < 10 && document.activeElement !== trigger; i++) {
        await userEvent.tab()
      }
      await waitFor(() => {
        expect(trigger).toHaveFocus()
      })
    }

    await focusTrigger()

    // Open date picker by clicking the trigger
    await userEvent.click(getDatePickerTriggerButton())

    // Wait for date picker to open
    await waitFor(() => {
      expect(
        document.querySelector('.dnb-date-picker--open')
      ).toBeInTheDocument()
    })

    // Close by pressing Escape
    await userEvent.keyboard('{Escape}')
    await waitFor(() => {
      expect(
        document.querySelector('.dnb-date-picker--open')
      ).not.toBeInTheDocument()
    })
    await waitFor(() => {
      expect(getDatePickerTriggerButton()).toHaveFocus()
    })

    await userEvent.tab()
    await waitFor(() => {
      expect(document.querySelector('#my-input')).toHaveFocus()
    })
  })

  it.each([
    [
      'picking a day',
      async () => {
        await userEvent.click(
          document.querySelector('td[data-date="2025-04-25"] button')
        )
      },
    ],
    [
      'pressing Enter on a day',
      async () => {
        act(() => {
          document
            .querySelector<HTMLButtonElement>(
              'td[data-date="2025-04-25"] button'
            )
            .focus()
        })
        await userEvent.keyboard('{Enter}')
      },
    ],
    [
      'clicking a shortcut',
      async () => {
        await userEvent.click(
          document.querySelector('.dnb-date-picker__addon .dnb-button')
        )
      },
    ],
  ])(
    'should move focus to the calendar button when the calendar closes after %s',
    async (_, closeCalendar) => {
      render(
        <DatePicker
          showInput
          date="2025-04-01"
          shortcuts={[
            { title: 'Set date', closeOnSelect: true, date: '2025-04-25' },
          ]}
        />
      )

      await userEvent.click(getDatePickerTriggerButton())
      await closeCalendar()

      await waitFor(() =>
        expect(
          document.querySelector('.dnb-date-picker__calendar')
        ).not.toBeInTheDocument()
      )
      expect(getDatePickerTriggerButton()).toHaveFocus()
      expect(getDatePickerInputs()[0]).toHaveValue('25')
    }
  )

  it('should leave focus where the user clicks while the calendar closes', async () => {
    render(<DatePicker showInput date="2025-04-01" />)

    await userEvent.click(getDatePickerTriggerButton())
    await userEvent.click(
      document.querySelector('td[data-date="2025-04-25"] button')
    )
    await waitFor(() => expect(getDatePickerTriggerButton()).toHaveFocus())

    await userEvent.click(document.body)

    await waitFor(() =>
      expect(
        document.querySelector('.dnb-date-picker__calendar')
      ).not.toBeInTheDocument()
    )
    expect(document.body).toHaveFocus()
  })

  it('should keep focus that moved elsewhere while the calendar closes after picking a day', async () => {
    render(<DatePicker showInput date="2025-04-01" />)

    await userEvent.click(getDatePickerTriggerButton())
    await userEvent.click(
      document.querySelector('td[data-date="2025-04-25"] button')
    )

    const [day] = getDatePickerInputs()
    act(() => {
      day.focus()
    })

    await waitFor(() =>
      expect(
        document.querySelector('.dnb-date-picker__calendar')
      ).not.toBeInTheDocument()
    )
    expect(day).toHaveFocus()
  })

  it('should trigger `onChange` with `invalidDate` when input is fully filled out with an invalid date', async () => {
    const onChange = vi.fn()
    render(<DatePicker onChange={onChange} showInput />)

    const dayInput = document.querySelector(
      '.dnb-date-picker__input--day'
    ) as HTMLInputElement

    await userEvent.click(dayInput)
    await userEvent.keyboard('39191111')
    await waitFor(() => expect(onChange).toHaveBeenCalledTimes(1))
    expect(onChange).toHaveBeenCalledWith(
      expect.objectContaining({ invalidDate: '1111-19-39' })
    )

    // Typing a valid date
    await userEvent.click(dayInput)
    await userEvent.keyboard('{Backspace>8}20112025')
    await waitFor(() => expect(onChange).toHaveBeenCalledTimes(4))
    expect(onChange).toHaveBeenCalledWith(
      expect.objectContaining({ invalidDate: null })
    )
  })

  it('should trigger `onChange` with `invalidStartDate` and `invalidEndDate` when input is fully filled out with an invalid dates in `range` mode', async () => {
    const onChange = vi.fn()
    render(<DatePicker onChange={onChange} range showInput />)

    const [startDayInput, endDayInput] = Array.from(
      document.querySelectorAll('.dnb-date-picker__input--day')
    ) as HTMLInputElement[]

    // Fill out startDay
    await userEvent.click(startDayInput)
    await userEvent.keyboard('99999999')
    await waitFor(() => expect(onChange).toHaveBeenCalledTimes(1))
    expect(onChange).toHaveBeenCalledWith(
      expect.objectContaining({ invalidStartDate: '9999-99-99' })
    )

    // Fill out endDay
    await userEvent.click(endDayInput)
    await userEvent.keyboard('88888888')
    await waitFor(() => expect(onChange).toHaveBeenCalledTimes(2))
    expect(onChange).toHaveBeenCalledWith(
      expect.objectContaining({
        invalidStartDate: '9999-99-99',
        invalidEndDate: '8888-88-88',
        startDate: null,
        endDate: null,
      })
    )

    // Typing a valid start date
    await userEvent.click(startDayInput)
    await userEvent.keyboard('20112025')
    expect(onChange).toHaveBeenCalledTimes(5)
    expect(onChange).toHaveBeenCalledWith(
      expect.objectContaining({
        invalidStartDate: null,
        invalidEndDate: '8888-88-88',
        startDate: '2025-11-20',
        endDate: null,
      })
    )

    // Typing a valid end date
    await userEvent.click(endDayInput)
    await userEvent.keyboard('29112025')
    expect(onChange).toHaveBeenCalledTimes(8)
    expect(onChange).toHaveBeenCalledWith(
      expect.objectContaining({
        invalidStartDate: null,
        invalidEndDate: null,
        startDate: '2025-11-20',
        endDate: '2025-11-29',
      })
    )
  })

  it('should select the whole input on click', async () => {
    render(<DatePicker showInput={true} />)

    const input = document.querySelector(
      '.dnb-date-picker__input--day'
    ) as HTMLInputElement

    expect(input.selectionStart).toBe(input.value.length)
    expect(input.selectionEnd).toBe(input.value.length)

    await userEvent.click(input)

    expect(input.selectionStart).toBe(0)
    expect(input.selectionEnd).toBe(2)
  })

  it('should select whole input on click when existing value is given', async () => {
    render(<DatePicker showInput={true} date="2023-10-01" />)

    const input = document.querySelector(
      '.dnb-date-picker__input--day'
    ) as HTMLInputElement

    expect(input.selectionStart).toBe(input.value.length)
    expect(input.selectionEnd).toBe(input.value.length)

    await userEvent.click(input)

    expect(input.selectionStart).toBe(0)
    expect(input.selectionEnd).toBe(2)
  })

  it('should select all date segments with keyboard select-all', async () => {
    render(<DatePicker showInput={true} date="2025-11-12" />)

    const [day, month, year] = Array.from(
      document.querySelectorAll('.dnb-date-picker__input')
    ) as HTMLInputElement[]

    await userEvent.click(year)

    fireEvent.keyDown(year, {
      key: 'a',
      ctrlKey: true,
    })

    expect(day.selectionStart).toBe(0)
    expect(day.selectionEnd).toBe(day.value.length)
    expect(month.selectionStart).toBe(0)
    expect(month.selectionEnd).toBe(month.value.length)
    expect(year.selectionStart).toBe(0)
    expect(year.selectionEnd).toBe(year.value.length)
  })

  it('should only select the active range date with keyboard select-all', async () => {
    render(
      <DatePicker
        showInput={true}
        range
        startDate="2025-11-12"
        endDate="2025-12-24"
      />
    )

    const [startDay, startMonth, startYear, endDay, endMonth, endYear] =
      Array.from(
        document.querySelectorAll('.dnb-date-picker__input')
      ) as HTMLInputElement[]

    await userEvent.click(startYear)

    fireEvent.keyDown(startYear, {
      key: 'a',
      ctrlKey: true,
    })

    expect(startDay.selectionStart).toBe(0)
    expect(startDay.selectionEnd).toBe(startDay.value.length)
    expect(startMonth.selectionStart).toBe(0)
    expect(startMonth.selectionEnd).toBe(startMonth.value.length)
    expect(startYear.selectionStart).toBe(0)
    expect(startYear.selectionEnd).toBe(startYear.value.length)

    expect(endDay.selectionStart).toBe(endDay.value.length)
    expect(endDay.selectionEnd).toBe(endDay.value.length)
    expect(endMonth.selectionStart).toBe(endMonth.value.length)
    expect(endMonth.selectionEnd).toBe(endMonth.value.length)
    expect(endYear.selectionStart).toBe(endYear.value.length)
    expect(endYear.selectionEnd).toBe(endYear.value.length)
  })

  it('should clear all date segments when pressing backspace after select-all', async () => {
    render(<DatePicker showInput={true} date="2025-11-12" />)

    const [day, month, year] = Array.from(
      document.querySelectorAll('.dnb-date-picker__input')
    ) as HTMLInputElement[]

    await userEvent.click(year)

    fireEvent.keyDown(year, {
      key: 'a',
      ctrlKey: true,
    })

    fireEvent.keyDown(year, {
      key: 'Backspace',
    })

    expect(day.value).toBe('dd')
    expect(month.value).toBe('mm')
    expect(year.value).toBe('åååå')
    expect(document.activeElement).toBe(day)
    expect(day.selectionStart).toBe(0)
    expect(day.selectionEnd).toBe(0)
  })

  it('should not emit the stale date after clearing with select-all', async () => {
    const onChange = vi.fn()

    render(
      <DatePicker showInput={true} date="2025-11-12" onChange={onChange} />
    )

    const [day, month, year] = Array.from(
      document.querySelectorAll('.dnb-date-picker__input')
    ) as HTMLInputElement[]

    await userEvent.click(year)

    fireEvent.keyDown(year, {
      key: 'a',
      ctrlKey: true,
    })

    onChange.mockClear()

    fireEvent.keyDown(year, {
      key: 'Backspace',
    })

    await waitFor(() => {
      expect(day).toHaveValue('dd')
      expect(month).toHaveValue('mm')
      expect(year).toHaveValue('åååå')
      expect(onChange).toHaveBeenCalled()
    })

    const values = onChange.mock.calls.map((call) => call[0].date)
    expect(values).not.toContain('2025-11-12')
    expect(values[0]).toBeNull()
  })

  it('should not emit the stale date after deleting the year', async () => {
    const onChange = vi.fn()

    render(
      <DatePicker showInput={true} date="2025-11-12" onChange={onChange} />
    )

    const [, , year] = Array.from(
      document.querySelectorAll('.dnb-date-picker__input')
    ) as HTMLInputElement[]

    await userEvent.click(year)
    onChange.mockClear()

    await userEvent.keyboard('{Backspace>4}')

    await waitFor(() => {
      expect(year).toHaveValue('åååå')
      expect(onChange).toHaveBeenCalled()
    })

    const values = onChange.mock.calls.map((call) => call[0].date)
    expect(values).not.toContain('2025-11-12')
    expect(values[0]).toBeNull()
  })

  it('should not emit the stale date on onType after deleting the year', async () => {
    const onType = vi.fn()

    render(
      <DatePicker showInput={true} date="2025-11-12" onType={onType} />
    )

    const [, , year] = Array.from(
      document.querySelectorAll('.dnb-date-picker__input')
    ) as HTMLInputElement[]

    await userEvent.click(year)
    onType.mockClear()

    await userEvent.keyboard('{Backspace>4}')

    await waitFor(() => {
      expect(year).toHaveValue('åååå')
      expect(onType).toHaveBeenCalled()
    })

    const values = onType.mock.calls.map((call) => call[0].date)
    expect(values).not.toContain('2025-11-12')
  })

  it('should restart typing from day after select-all', async () => {
    render(<DatePicker showInput={true} date="2025-11-12" />)

    const [day, month, year] = Array.from(
      document.querySelectorAll('.dnb-date-picker__input')
    ) as HTMLInputElement[]

    await userEvent.click(year)

    fireEvent.keyDown(year, {
      key: 'a',
      ctrlKey: true,
    })

    await userEvent.keyboard('3')

    expect(document.activeElement).toBe(day)
    expect(day.value).toBe('3d')
    expect(day.selectionStart).toBe(1)
    expect(day.selectionEnd).toBe(1)
    expect(month.value).toBe('mm')
    expect(year.value).toBe('åååå')
  })

  it('should not prevent browser refresh shortcut while a date segment is focused', async () => {
    render(<DatePicker showInput={true} date="2025-11-12" />)

    const [, , year] = Array.from(
      document.querySelectorAll('.dnb-date-picker__input')
    ) as HTMLInputElement[]

    await userEvent.click(year)

    const event = new KeyboardEvent('keydown', {
      key: 'r',
      ctrlKey: true,
      bubbles: true,
      cancelable: true,
    })

    year.dispatchEvent(event)

    expect(event.defaultPrevented).toBe(false)
    expect(year.value).toBe('2025')
  })

  it('should use inputMode="numeric" on all inputs', async () => {
    render(<DatePicker range={true} showInput={true} />)

    const inputs = Array.from(
      document.querySelectorAll('.dnb-date-picker__input')
    ) as Array<HTMLInputElement>

    expect(inputs.every((input) => input.inputMode === 'numeric')).toBe(
      true
    )
  })

  it('should support spacing props', () => {
    render(<DatePicker top="2rem" showInput />)

    const element = getDatePickerRoot()

    expect(element).toHaveClass(
      'dnb-date-picker dnb-form-component dnb-date-picker--vertical dnb-date-picker--hidden dnb-date-picker--show-input dnb-space__top--large',
      { exact: true }
    )
  })

  it('should align popover to right when stretch prop is true', async () => {
    let capturedAlignOnTarget: string | undefined

    const PopoverModule = await import('../../popover/Popover')

    vi.spyOn(PopoverModule, 'default').mockImplementation((props) => {
      capturedAlignOnTarget = props.alignOnTarget
      // Return a simple div to avoid infinite loops
      return (
        <div className="dnb-popover--active" data-testid="popover-mock" />
      )
    })

    render(<DatePicker stretch showInput date="2023-01-16" />)

    const trigger = getDatePickerTriggerButton()
    await userEvent.click(trigger)

    await waitFor(() => {
      const popover = document.querySelector(
        '[data-testid="popover-mock"]'
      )
      expect(popover).toBeInTheDocument()
    })

    // Verify alignOnTarget is 'right' when stretch is true
    // When the change is present: alignPicker === 'right' || stretch ? 'right' : 'left'
    // When reverted: alignPicker === 'right' ? 'right' : 'left'
    expect(capturedAlignOnTarget).toBe('right')

    vi.restoreAllMocks()
  })

  it.each([
    { showInput: true, expectedHorizontalOffset: 16 },
    { showInput: false, expectedHorizontalOffset: 12 },
  ])(
    'should align popover to left when stretch prop is false and showInput is $showInput',
    async ({ showInput, expectedHorizontalOffset }) => {
      let capturedAlignOnTarget: string | undefined
      let capturedHorizontalOffset: number | undefined

      const PopoverModule = await import('../../popover/Popover')

      vi.spyOn(PopoverModule, 'default').mockImplementation((props) => {
        capturedAlignOnTarget = props.alignOnTarget
        capturedHorizontalOffset = props.horizontalOffset
        // Return a simple div to avoid infinite loops
        return (
          <div
            className="dnb-popover--active"
            data-testid="popover-mock"
          />
        )
      })

      render(<DatePicker showInput={showInput} date="2023-01-16" />)

      const trigger = getDatePickerTriggerButton()
      await userEvent.click(trigger)

      await waitFor(() => {
        const popover = document.querySelector(
          '[data-testid="popover-mock"]'
        )
        expect(popover).toBeInTheDocument()
      })

      // Verify alignOnTarget is 'left' when stretch is false
      expect(capturedAlignOnTarget).toBe('left')
      expect(capturedHorizontalOffset).toBe(expectedHorizontalOffset)

      vi.restoreAllMocks()
    }
  )

  it('should inherit formElement vertical label', () => {
    render(
      <Provider formElement={{ labelDirection: 'vertical' }}>
        <DatePicker label="Label" showInput />
      </Provider>
    )

    const element = getDatePickerRoot()
    const attributes = Array.from(element.attributes).map(
      (attr) => attr.name
    )

    expect(attributes).toEqual(['class', 'lang'])
    expect(element).toHaveClass(
      'dnb-date-picker dnb-form-component dnb-date-picker--vertical dnb-date-picker--hidden dnb-date-picker--show-input',
      { exact: true }
    )
  })

  it('should display a month ahead in right picker when range is linked', async () => {
    render(
      <DatePicker startDate="2024-10-10" endDate="2024-11-21" range link />
    )

    const [startDay, startMonth, startYear, endDay, endMonth, endYear] =
      Array.from(
        document.querySelectorAll('.dnb-date-picker__input')
      ) as Array<HTMLInputElement>

    expect(startDay.value).toBe('10')
    expect(startMonth.value).toBe('10')
    expect(startYear.value).toBe('2024')
    expect(endDay.value).toBe('21')
    expect(endMonth.value).toBe('11')
    expect(endYear.value).toBe('2024')

    await userEvent.click(getDatePickerTriggerButton())

    const [leftPicker, rightPicker] = Array.from(
      document.querySelectorAll('.dnb-date-picker__calendar')
    )

    expect(
      leftPicker.querySelector('.dnb-date-picker__header__title')
    ).toHaveTextContent('oktober 2024')
    expect(
      rightPicker.querySelector('.dnb-date-picker__header__title')
    ).toHaveTextContent('november 2024')

    await userEvent.click(
      screen.getByLabelText('torsdag 14. november 2024')
    )

    expect(startDay.value).toBe('14')
    expect(startMonth.value).toBe('11')
    expect(startYear.value).toBe('2024')
    expect(endDay.value).toBe('dd')
    expect(endMonth.value).toBe('mm')
    expect(endYear.value).toBe('åååå')

    expect(
      leftPicker.querySelector('.dnb-date-picker__header__title')
    ).toHaveTextContent('oktober 2024')
    expect(
      rightPicker.querySelector('.dnb-date-picker__header__title')
    ).toHaveTextContent('november 2024')

    await userEvent.click(screen.getByLabelText('onsdag 2. oktober 2024'))

    expect(startDay.value).toBe('02')
    expect(startMonth.value).toBe('10')
    expect(startYear.value).toBe('2024')
    expect(endDay.value).toBe('14')
    expect(endMonth.value).toBe('11')
    expect(endYear.value).toBe('2024')

    expect(
      leftPicker.querySelector('.dnb-date-picker__header__title')
    ).toHaveTextContent('oktober 2024')
    expect(
      rightPicker.querySelector('.dnb-date-picker__header__title')
    ).toHaveTextContent('november 2024')
  })

  it('should use correct dates based on props updated through useLayoutEffect', async () => {
    const Component = () => {
      const [date, setDate] = useState(new Date('2025-04-12'))
      const [minDate, setMinDate] = useState(new Date('2025-04-10'))
      const [maxDate, setMaxDate] = useState(new Date('2025-04-20'))

      useLayoutEffect(() => {
        setDate(new Date('2025-04-15'))
        setMinDate(new Date('2025-04-05'))
        setMaxDate(new Date('2025-04-25'))
      }, [])

      return <DatePicker date={date} minDate={minDate} maxDate={maxDate} />
    }

    render(<Component />)

    await userEvent.click(getDatePickerTriggerButton())

    // Check date
    expect(
      screen.getByLabelText('lørdag 12. april 2025')
    ).not.toHaveAttribute('aria-current', 'date')
    expect(
      screen.getByLabelText('tirsdag 15. april 2025')
    ).toHaveAttribute('aria-current', 'date')

    // Check minDate
    expect(
      screen.getByLabelText('onsdag 9. april 2025')
    ).not.toBeDisabled()
    expect(screen.getByLabelText('fredag 4. april 2025')).toBeDisabled()

    // Check maxDate
    expect(
      screen.getByLabelText('mandag 21. april 2025')
    ).not.toBeDisabled()
    expect(screen.getByLabelText('lørdag 26. april 2025')).toBeDisabled()
  })

  it('should use correct dates based on props updated through useLayoutEffect in StrictMode', async () => {
    const Component = () => {
      const [date, setDate] = useState(new Date('2025-04-12'))
      const [minDate, setMinDate] = useState(new Date('2025-04-10'))
      const [maxDate, setMaxDate] = useState(new Date('2025-04-20'))

      useLayoutEffect(() => {
        setDate(new Date('2025-04-15'))
        setMinDate(new Date('2025-04-05'))
        setMaxDate(new Date('2025-04-25'))
      }, [])

      return <DatePicker date={date} minDate={minDate} maxDate={maxDate} />
    }

    render(
      <StrictMode>
        <Component />
      </StrictMode>
    )

    await userEvent.click(getDatePickerTriggerButton())

    // Check date
    expect(
      screen.getByLabelText('lørdag 12. april 2025')
    ).not.toHaveAttribute('aria-current', 'date')
    expect(
      screen.getByLabelText('tirsdag 15. april 2025')
    ).toHaveAttribute('aria-current', 'date')

    // Check minDate
    expect(
      screen.getByLabelText('onsdag 9. april 2025')
    ).not.toBeDisabled()
    expect(screen.getByLabelText('fredag 4. april 2025')).toBeDisabled()

    // Check maxDate
    expect(
      screen.getByLabelText('mandag 21. april 2025')
    ).not.toBeDisabled()
    expect(screen.getByLabelText('lørdag 26. april 2025')).toBeDisabled()
  })

  it('should show the months of range dates set after mount', async () => {
    const { rerender } = render(
      <DatePicker
        noAnimation
        range
        startDate="2025-01-10"
        endDate="2025-01-20"
      />
    )

    rerender(
      <DatePicker
        noAnimation
        range
        startDate="2025-06-10"
        endDate="2025-08-05"
      />
    )
    await userEvent.click(getDatePickerTriggerButton())

    const titles = Array.from(
      document.querySelectorAll('.dnb-date-picker__header__title')
    ).map((element) => element.textContent)

    expect(titles).toEqual(['juni 2025', 'august 2025'])
    await waitFor(() =>
      expect(document.activeElement.closest('td')).toHaveAttribute(
        'data-date',
        '2025-06-10'
      )
    )
  })

  it('should keep startMonth when range dates are set after mount', async () => {
    const { rerender } = render(
      <DatePicker
        noAnimation
        range
        startMonth="2025-01-01"
        startDate="2025-01-10"
        endDate="2025-01-20"
      />
    )

    rerender(
      <DatePicker
        noAnimation
        range
        startMonth="2025-01-01"
        startDate="2025-06-10"
        endDate="2025-06-20"
      />
    )
    await userEvent.click(getDatePickerTriggerButton())

    const titles = Array.from(
      document.querySelectorAll('.dnb-date-picker__header__title')
    ).map((element) => element.textContent)

    expect(titles).toEqual(['januar 2025', 'februar 2025'])
  })

  it('should keep the picked end date when another date prop changes', async () => {
    const props = {
      noAnimation: true,
      range: true,
      showInput: true,
      startDate: '2025-04-08',
    }

    const { rerender } = render(
      <DatePicker {...props} endDate="2025-04-10" minDate="2025-04-01" />
    )

    await userEvent.click(getDatePickerTriggerButton())
    await userEvent.click(
      document.querySelector('td[data-date="2025-04-14"] button')
    )
    await userEvent.click(
      document.querySelector('td[data-date="2025-04-18"] button')
    )

    rerender(
      <DatePicker {...props} endDate="2025-04-10" minDate="2025-04-02" />
    )

    expect(getDatePickerInputs().map(({ value }) => value)).toEqual([
      '14',
      '04',
      '2025',
      '18',
      '04',
      '2025',
    ])

    rerender(
      <DatePicker {...props} endDate="2025-04-25" minDate="2025-04-02" />
    )

    expect(getDatePickerInputs().map(({ value }) => value)).toEqual([
      '14',
      '04',
      '2025',
      '25',
      '04',
      '2025',
    ])
  })

  it('should keep the picked dates when the date props are new Date objects and another date prop changes', async () => {
    const renderPicker = (minDate: string) => (
      <DatePicker
        noAnimation
        range
        showInput
        startDate={new Date('2025-04-08T00:00:00')}
        endDate={new Date('2025-04-10T00:00:00')}
        minDate={minDate}
      />
    )

    const { rerender } = render(renderPicker('2025-04-01'))

    await userEvent.click(getDatePickerTriggerButton())
    await userEvent.click(
      document.querySelector('td[data-date="2025-04-14"] button')
    )
    await userEvent.click(
      document.querySelector('td[data-date="2025-04-18"] button')
    )

    rerender(renderPicker('2025-04-02'))

    expect(getDatePickerInputs().map(({ value }) => value)).toEqual([
      '14',
      '04',
      '2025',
      '18',
      '04',
      '2025',
    ])
  })

  it('should keep the picked date when the date prop is a new Date object and another date prop changes', async () => {
    const renderPicker = (minDate: string) => (
      <DatePicker
        noAnimation
        showInput
        date={new Date('2025-04-08T00:00:00')}
        minDate={minDate}
      />
    )

    const { rerender } = render(renderPicker('2025-04-01'))

    await userEvent.click(getDatePickerTriggerButton())
    await userEvent.click(
      document.querySelector('td[data-date="2025-04-14"] button')
    )

    rerender(renderPicker('2025-04-02'))

    expect(getDatePickerInputs().map(({ value }) => value)).toEqual([
      '14',
      '04',
      '2025',
    ])
  })

  it('should not select invalid dates when navigating the calendar using the arrow keys', async () => {
    render(
      <DatePicker
        date="2025-04-25"
        showInput
        onDaysRender={(days) => {
          return days.map((dayObject) => {
            if (isWeekend(dayObject.date)) {
              dayObject.isInactive = true
              dayObject.className = 'dnb-date-picker__day--weekend' // custom css
            }

            return dayObject
          })
        }}
      />
    )

    await userEvent.click(getDatePickerTriggerButton())

    const [day, month, year] = Array.from(
      document.querySelectorAll('.dnb-date-picker__input')
    ) as Array<HTMLInputElement>

    // Arrow keys move focus without changing the selected date
    await userEvent.keyboard('{ArrowRight}')

    // Focus should be on Monday April 28 (skipping weekend)
    expect(document.activeElement).toBe(
      screen.getByLabelText('mandag 28. april 2025')
    )

    // The selected date should NOT change yet
    expect(screen.getByLabelText('fredag 25. april 2025')).toHaveAttribute(
      'aria-current',
      'date'
    )
    expect(day.value).toBe('25')
    expect(month.value).toBe('04')
    expect(year.value).toBe('2025')

    // Weekend days are still rendered
    expect(
      screen.getByLabelText('lørdag 26. april 2025')
    ).toBeInTheDocument()
    expect(
      screen.getByLabelText('søndag 27. april 2025')
    ).toBeInTheDocument()

    // Navigate back with ArrowLeft (from focused April 28)
    await userEvent.keyboard('{ArrowLeft}')

    // Focus should skip weekends and land back on Friday April 25
    expect(document.activeElement).toBe(
      screen.getByLabelText('fredag 25. april 2025')
    )

    // The selected date should still be April 25
    expect(screen.getByLabelText('fredag 25. april 2025')).toHaveAttribute(
      'aria-current',
      'date'
    )

    expect(day.value).toBe('25')
    expect(month.value).toBe('04')
    expect(year.value).toBe('2025')

    expect(
      screen.getByLabelText('lørdag 26. april 2025')
    ).toBeInTheDocument()
    expect(
      screen.getByLabelText('søndag 27. april 2025')
    ).toBeInTheDocument()
  })

  it.each<[string, Partial<DatePickerAllProps>, string, string]>([
    [
      'ArrowRight on maxDate',
      { date: '2025-04-28', maxDate: '2025-04-30' },
      '2025-04-30',
      '{ArrowRight}',
    ],
    [
      'ArrowLeft on minDate',
      { date: '2025-04-03', minDate: '2025-04-01' },
      '2025-04-01',
      '{ArrowLeft}',
    ],
    [
      'ArrowRight before days that onDaysRender disables without end',
      {
        date: '2025-04-28',
        onDaysRender: (days) =>
          days.map((day) =>
            day.date > new Date('2025-04-30T00:00:00')
              ? { ...day, isDisabled: true }
              : day
          ),
      },
      '2025-04-30',
      '{ArrowRight}',
    ],
  ])(
    'should keep the focus with onDaysRender when pressing %s',
    async (_, props, focusedDate, key) => {
      const onError = vi.fn((event: ErrorEvent) => event.preventDefault())
      window.addEventListener('error', onError)

      render(
        <DatePicker noAnimation onDaysRender={(days) => days} {...props} />
      )

      await userEvent.click(getDatePickerTriggerButton())
      act(() => {
        document
          .querySelector<HTMLButtonElement>(
            `td[data-date="${focusedDate}"] button`
          )
          .focus()
      })
      await userEvent.keyboard(key)

      window.removeEventListener('error', onError)

      expect(onError).not.toHaveBeenCalled()
      expect(document.activeElement.closest('td')).toHaveAttribute(
        'data-date',
        focusedDate
      )
    }
  )

  it('should not render months after maxDate when pressing ArrowRight on maxDate', async () => {
    const onDaysRender = vi.fn((days) => days)

    render(
      <DatePicker
        noAnimation
        date="2025-04-28"
        maxDate="2025-04-30"
        onDaysRender={onDaysRender}
      />
    )

    await userEvent.click(getDatePickerTriggerButton())
    act(() => {
      document
        .querySelector<HTMLButtonElement>(
          'td[data-date="2025-04-30"] button'
        )
        .focus()
    })
    onDaysRender.mockClear()
    await userEvent.keyboard('{ArrowRight}')

    // The April calendar shows days up to 11 May, so a June day means a later month was rendered
    const renderedDays = onDaysRender.mock.calls.flatMap(([days]) => days)
    expect(
      renderedDays.some(
        ({ date }) => date > new Date('2025-05-31T00:00:00')
      )
    ).toBe(false)
  })

  it('should enable navigation by year in the calendar when `yearNavigation` is set to `true`', async () => {
    const onChange = vi.fn()

    render(
      <DatePicker
        date="2025-04-16"
        yearNavigation
        showInput
        onChange={onChange}
      />
    )

    await userEvent.click(getDatePickerTriggerButton())

    const [monthTitle, yearTitle] = Array.from(
      document.querySelectorAll('.dnb-date-picker__header__title')
    )

    const [prevMonthButton, prevYearButton] = Array.from(
      document.querySelectorAll('.dnb-date-picker__prev')
    )
    const [nextMonthButton, nextYearButton] = Array.from(
      document.querySelectorAll('.dnb-date-picker__next')
    )

    const [day, month, year] = Array.from(
      document.querySelectorAll('.dnb-date-picker__input')
    ) as Array<HTMLInputElement>

    expect(prevMonthButton).toHaveAttribute(
      'aria-label',
      'Forrige måned mars'
    )
    expect(nextMonthButton).toHaveAttribute(
      'aria-label',
      'Neste måned mai'
    )
    expect(prevYearButton).toHaveAttribute('aria-label', 'Forrige år 2024')
    expect(nextYearButton).toHaveAttribute('aria-label', 'Neste år 2026')

    await userEvent.click(prevYearButton)
    // Verify year
    expect(yearTitle).toHaveTextContent('2024')
    expect(yearTitle).toHaveAttribute('title', 'Valgt år 2024')
    expect(prevYearButton).toHaveAttribute('aria-label', 'Forrige år 2023')
    expect(nextYearButton).toHaveAttribute('aria-label', 'Neste år 2025')

    // Verify month
    expect(prevMonthButton).toHaveAttribute(
      'aria-label',
      'Forrige måned mars'
    )
    expect(nextMonthButton).toHaveAttribute(
      'aria-label',
      'Neste måned mai'
    )
    expect(monthTitle).toHaveTextContent('april')
    expect(monthTitle).toHaveAttribute('title', 'Valgt måned april')

    await userEvent.click(nextYearButton)
    await userEvent.click(nextYearButton)

    // Verify year
    expect(yearTitle).toHaveTextContent('2026')
    expect(yearTitle).toHaveAttribute('title', 'Valgt år 2026')
    expect(prevYearButton).toHaveAttribute('aria-label', 'Forrige år 2025')
    expect(nextYearButton).toHaveAttribute('aria-label', 'Neste år 2027')

    // Verify month
    expect(prevMonthButton).toHaveAttribute(
      'aria-label',
      'Forrige måned mars'
    )
    expect(nextMonthButton).toHaveAttribute(
      'aria-label',
      'Neste måned mai'
    )
    expect(monthTitle).toHaveTextContent('april')
    expect(monthTitle).toHaveAttribute('title', 'Valgt måned april')

    // Pick a new date
    await userEvent.click(screen.getByLabelText('onsdag 1. april 2026'))
    expect(onChange).toHaveBeenCalledTimes(1)
    expect(onChange).toHaveBeenCalledWith(
      expect.objectContaining({
        date: '2026-04-01',
      })
    )
    expect(day).toHaveValue('01')
    expect(month).toHaveValue('04')
    expect(year).toHaveValue('2026')
    expect(screen.getByLabelText('onsdag 1. april 2026')).toHaveAttribute(
      'aria-current',
      'date'
    )
  })

  it('should enable navigation by year in the calendar when `yearNavigation` is set to `true` and in range mode', async () => {
    const onChange = vi.fn()

    render(
      <DatePicker
        startDate="2025-04-16"
        endDate="2026-05-17"
        onChange={onChange}
        yearNavigation
        showInput
        range
      />
    )

    await userEvent.click(getDatePickerTriggerButton())

    const [
      leftMonthTitle,
      leftYearTitle,
      rightMonthTitle,
      rightYearTitle,
    ] = Array.from(
      document.querySelectorAll('.dnb-date-picker__header__title')
    )

    const [
      leftPrevMonthButton,
      leftPrevYearButton,
      rightPrevMonthButton,
      rightPrevYearButton,
    ] = Array.from(document.querySelectorAll('.dnb-date-picker__prev'))

    const [
      leftNextMonthButton,
      leftNextYearButton,
      rightNextMonthButton,
      rightNextYearButton,
    ] = Array.from(document.querySelectorAll('.dnb-date-picker__next'))

    const [startDay, startMonth, startYear, endDay, endMonth, endYear] =
      Array.from(
        document.querySelectorAll('.dnb-date-picker__input')
      ) as Array<HTMLInputElement>

    // Verify initial label values
    // Left
    expect(leftPrevMonthButton).toHaveAttribute(
      'aria-label',
      'Forrige måned mars'
    )
    expect(leftNextMonthButton).toHaveAttribute(
      'aria-label',
      'Neste måned mai'
    )
    expect(leftPrevYearButton).toHaveAttribute(
      'aria-label',
      'Forrige år 2024'
    )
    expect(leftNextYearButton).toHaveAttribute(
      'aria-label',
      'Neste år 2026'
    )

    // Right
    expect(rightPrevMonthButton).toHaveAttribute(
      'aria-label',
      'Forrige måned april'
    )
    expect(rightNextMonthButton).toHaveAttribute(
      'aria-label',
      'Neste måned juni'
    )
    expect(rightPrevYearButton).toHaveAttribute(
      'aria-label',
      'Forrige år 2025'
    )
    expect(rightNextYearButton).toHaveAttribute(
      'aria-label',
      'Neste år 2027'
    )

    await userEvent.click(leftPrevYearButton)
    await userEvent.click(rightPrevYearButton)

    // Verify years
    // Left
    expect(leftYearTitle).toHaveTextContent('2024')
    expect(leftYearTitle).toHaveAttribute('title', 'Valgt år 2024')
    expect(leftPrevYearButton).toHaveAttribute(
      'aria-label',
      'Forrige år 2023'
    )
    expect(leftNextYearButton).toHaveAttribute(
      'aria-label',
      'Neste år 2025'
    )

    // Right
    expect(rightYearTitle).toHaveTextContent('2025')
    expect(rightYearTitle).toHaveAttribute('title', 'Valgt år 2025')
    expect(rightPrevYearButton).toHaveAttribute(
      'aria-label',
      'Forrige år 2024'
    )
    expect(rightNextYearButton).toHaveAttribute(
      'aria-label',
      'Neste år 2026'
    )

    // Verify months
    // Left
    expect(leftPrevMonthButton).toHaveAttribute(
      'aria-label',
      'Forrige måned mars'
    )
    expect(leftNextMonthButton).toHaveAttribute(
      'aria-label',
      'Neste måned mai'
    )
    expect(leftMonthTitle).toHaveTextContent('april')
    expect(leftMonthTitle).toHaveAttribute('title', 'Valgt måned april')

    // Right
    expect(rightMonthTitle).toHaveTextContent('mai')
    expect(rightMonthTitle).toHaveAttribute('title', 'Valgt måned mai')
    expect(rightPrevMonthButton).toHaveAttribute(
      'aria-label',
      'Forrige måned april'
    )
    expect(rightNextMonthButton).toHaveAttribute(
      'aria-label',
      'Neste måned juni'
    )

    await userEvent.click(rightNextYearButton)
    await userEvent.click(rightNextYearButton)
    await userEvent.click(leftNextYearButton)
    await userEvent.click(leftNextYearButton)

    // Verify years
    // Left
    expect(leftYearTitle).toHaveTextContent('2026')
    expect(leftYearTitle).toHaveAttribute('title', 'Valgt år 2026')
    expect(leftPrevYearButton).toHaveAttribute(
      'aria-label',
      'Forrige år 2025'
    )
    expect(leftNextYearButton).toHaveAttribute(
      'aria-label',
      'Neste år 2027'
    )

    // Right
    expect(rightYearTitle).toHaveTextContent('2027')
    expect(rightYearTitle).toHaveAttribute('title', 'Valgt år 2027')
    expect(rightPrevYearButton).toHaveAttribute(
      'aria-label',
      'Forrige år 2026'
    )
    expect(rightNextYearButton).toHaveAttribute(
      'aria-label',
      'Neste år 2028'
    )

    // Verify months
    // Left
    expect(leftPrevMonthButton).toHaveAttribute(
      'aria-label',
      'Forrige måned mars'
    )
    expect(leftNextMonthButton).toHaveAttribute(
      'aria-label',
      'Neste måned mai'
    )
    expect(leftMonthTitle).toHaveTextContent('april')
    expect(leftMonthTitle).toHaveAttribute('title', 'Valgt måned april')

    // Right
    expect(rightMonthTitle).toHaveTextContent('mai')
    expect(rightMonthTitle).toHaveAttribute('title', 'Valgt måned mai')
    expect(rightPrevMonthButton).toHaveAttribute(
      'aria-label',
      'Forrige måned april'
    )
    expect(rightNextMonthButton).toHaveAttribute(
      'aria-label',
      'Neste måned juni'
    )

    // Pick new dates
    await userEvent.click(screen.getByLabelText('onsdag 1. april 2026'))
    await userEvent.click(screen.getByLabelText('lørdag 1. mai 2027'))

    expect(onChange).toHaveBeenCalledTimes(2)
    expect(onChange).toHaveBeenCalledWith(
      expect.objectContaining({
        startDate: '2026-04-01',
        endDate: '2027-05-01',
      })
    )
    // Start date
    expect(startDay).toHaveValue('01')
    expect(startMonth).toHaveValue('04')
    expect(startYear).toHaveValue('2026')
    expect(screen.getByLabelText('onsdag 1. april 2026')).toHaveAttribute(
      'aria-current',
      'date'
    )

    // End date
    expect(endDay).toHaveValue('01')
    expect(endMonth).toHaveValue('05')
    expect(endYear).toHaveValue('2027')
    expect(screen.getByLabelText('lørdag 1. mai 2027')).toHaveAttribute(
      'aria-current',
      'date'
    )
  })

  it('should respect `minDate` and `maxDate` when `yearNavigation` is set to `true`', async () => {
    render(
      <DatePicker
        date="2025-04-16"
        minDate="2024-04-01"
        maxDate="2026-04-30"
        yearNavigation
      />
    )

    await userEvent.click(getDatePickerTriggerButton())

    const [, yearTitle] = Array.from(
      document.querySelectorAll('.dnb-date-picker__header__title')
    )

    const [prevMonthButton, prevYearButton] = Array.from(
      document.querySelectorAll('.dnb-date-picker__prev')
    )
    const [nextMonthButton, nextYearButton] = Array.from(
      document.querySelectorAll('.dnb-date-picker__next')
    )

    expect(yearTitle).toHaveTextContent('2025')
    expect(yearTitle).toHaveAttribute('title', 'Valgt år 2025')

    await userEvent.click(prevYearButton)
    // Verify year
    expect(yearTitle).toHaveTextContent('2024')
    expect(yearTitle).toHaveAttribute('title', 'Valgt år 2024')
    expect(prevYearButton).toHaveClass('disabled')
    expect(prevMonthButton).toHaveClass('disabled')

    await userEvent.click(nextYearButton)
    await userEvent.click(nextYearButton)

    // Verify year
    expect(yearTitle).toHaveTextContent('2026')
    expect(yearTitle).toHaveAttribute('title', 'Valgt år 2026')
    expect(nextYearButton).toHaveClass('disabled')
    expect(nextMonthButton).toHaveClass('disabled')
  })

  it('should allow for right aligned label', () => {
    const { rerender } = render(
      <DatePicker label="label" labelAlignment="right" />
    )

    const datePicker = getDatePickerRoot()

    expect(datePicker).toHaveClass(
      'dnb-date-picker__input--label-alignment-right'
    )

    rerender(<DatePicker label="label" labelAlignment="left" />)

    expect(datePicker).not.toHaveClass(
      'dnb-date-picker__input--label-alignment-right'
    )
  })

  it('should be able to only show the month in calendar', async () => {
    render(<DatePicker onlyMonth />)

    await userEvent.click(screen.getByLabelText('Åpne datovelger'))

    const calendar = document.querySelector('.dnb-date-picker__calendar')

    expect(
      calendar.querySelector('.dnb-date-picker__header--only-month-label')
    ).toBeInTheDocument()

    expect(
      calendar.querySelector('.dnb-date-picker__labels')
    ).not.toBeInTheDocument()
  })

  it('should render the grid of each calendar from its own firstDay and onlyMonth', () => {
    const getDates = (calendar: Element) => {
      const dates = Array.from(
        calendar.querySelectorAll('td[data-date]')
      ).map((td) => td.getAttribute('data-date'))
      return [dates[0], dates[dates.length - 1], dates.length]
    }

    // 1 November 2026 is a Sunday
    render(
      <>
        <DatePicker inline date="2026-11-10" firstDay="sunday" />
        <DatePicker inline date="2026-11-10" />
        <DatePicker inline date="2026-11-10" onlyMonth />
        <DatePicker inline date="2026-11-10" />
      </>
    )

    const [sunday, monday, onlyMonth, mondayAfterOnlyMonth] = Array.from(
      document.querySelectorAll('.dnb-date-picker__calendar')
    )

    expect(getDates(sunday)).toEqual(['2026-11-01', '2026-12-12', 42])
    expect(getDates(monday)).toEqual(['2026-10-26', '2026-12-06', 42])
    expect(getDates(onlyMonth)).toEqual(['2026-11-01', '2026-11-30', 30])
    expect(getDates(mondayAfterOnlyMonth)).toEqual([
      '2026-10-26',
      '2026-12-06',
      42,
    ])
  })

  it('should hide month label when onlyMonth is "without-label"', async () => {
    render(<DatePicker onlyMonth="without-label" />)

    await userEvent.click(screen.getByLabelText('Åpne datovelger'))

    const header = document.querySelector(
      '.dnb-date-picker__header--only-month-label'
    )

    expect(header).not.toBeInTheDocument()
  })

  it('should show month label when onlyMonth is true', async () => {
    render(<DatePicker onlyMonth />)

    await userEvent.click(screen.getByLabelText('Åpne datovelger'))

    const header = document.querySelector(
      '.dnb-date-picker__header--only-month-label'
    )

    expect(header).toBeInTheDocument()
  })

  it('should hide adjacent month dates while preserving grid cells', () => {
    render(<DatePicker inline month="2024-10-01" hideAdjacentMonthDates />)

    const calendar = document.querySelector('.dnb-date-picker__calendar')
    const previousMonthCell = calendar.querySelector(
      'td[data-date="2024-09-30"]'
    )
    const nextMonthCell = calendar.querySelector(
      'td[data-date="2024-11-01"]'
    )

    expect(calendar.querySelectorAll('[role="gridcell"]')).toHaveLength(42)
    expect(previousMonthCell.querySelector('button')).not.toBeVisible()
    expect(nextMonthCell.querySelector('button')).not.toBeVisible()
    expect(
      calendar.querySelector('td[data-date="2024-10-01"] button')
    ).toBeVisible()
  })
})

// for the unit calc tests
describe('DatePicker calc', () => {
  // for the unit calc tests
  const testDate = new Date(2000, 0) // use an arbitrary date
  const nOfMonths = 12 * 4 // test methods for this many months
  const daysOfWeek = [
    'sunday',
    'monday',
    'tuesday',
    'wednesday',
    'thursday',
    'friday',
  ]

  describe('toRange', () => {
    const startDate = new Date()
    const endDate = addDays(new Date(), 2)
    it('returns a date range object', () => {
      expect(toRange(startDate, endDate)).toEqual({ startDate, endDate })
    })
    it('automatically swaps start and end date if needed', () => {
      expect(toRange(endDate, startDate)).toEqual({ startDate, endDate })
    })
  })

  describe('dayOffset', () => {
    it('returns the correct offset', () => {
      for (let i = 0; i < daysOfWeek.length - 1; i++) {
        expect(dayOffset(daysOfWeek[i])).toBe(i)
      }
    })
  })

  describe('getWeek', () => {
    it('returns an array of length 7', () => {
      expect(getWeek()).toHaveLength(7)
    })
  })

  describe('getMonth', () => {
    it('returns an array with length of days in a given month', () => {
      for (let i = 0; i < nOfMonths; i++) {
        const date = addMonths(testDate, i)
        expect(getMonth(date)).toHaveLength(getDaysInMonth(date))
      }
    })

    it('skips x days from the start and limits to a set maximum number of days', () => {
      for (let i = 0; i < nOfMonths; i++) {
        const date = addMonths(testDate, i)
        const daysInMonth = getDaysInMonth(date)
        const skip = i % daysInMonth
        const limit = (i % 30) + 1
        expect(getMonth(date, skip)).toHaveLength(daysInMonth - skip)
        expect(getMonth(date, 0, limit)).toHaveLength(limit)
        expect(getMonth(date, skip, limit)).toHaveLength(
          Math.min(limit, daysInMonth - skip)
        )
      }
    })
  })

  describe('makeDayObject', () => {
    const date = new Date('2020-02-20')

    const startDate = new Date('2020-02-01')
    const endDate = new Date('2020-03-31')
    const hoverDate = null
    const minDate = date
    const maxDate = new Date('2020-04-20')
    const month = date

    const result = makeDayObject(date, {
      startDate,
      endDate,
      hoverDate,
      minDate,
      maxDate,
      month,
    })

    it('has given properties', () => {
      expect(result).toStrictEqual({
        date,
        isToday: false,
        isLastMonth: false,
        isNextMonth: false,
        isStartDate: false,
        isEndDate: false,
        isWithinSelection: true,
        isPreview: false,
        isDisabled: false,
        isSelectable: true,
        isInactive: false,
      })
    })

    it.each([
      ['previous', '2020-01-31', 'isLastMonth'],
      ['next', '2020-03-01', 'isNextMonth'],
    ])(
      'identifies a date from the %s month',
      (_, adjacentDate, expectedFlag) => {
        const result = makeDayObject(new Date(adjacentDate), {
          startDate,
          endDate,
          hoverDate,
          minDate: new Date('2020-01-01'),
          maxDate,
          month,
        })

        expect(result).toEqual(
          expect.objectContaining({
            [expectedFlag]: true,
            isSelectable: true,
            isInactive: false,
          })
        )
      }
    )
  })

  describe('getCalendar', () => {
    it('always returns an array of length 42', () => {
      for (let i = 0; i < nOfMonths; i++) {
        const date = addMonths(testDate, i)
        const dayOffset = i % 7
        expect(getCalendar(date)).toHaveLength(42)
        expect(getCalendar(date, dayOffset)).toHaveLength(42)
      }
    })
  })

  describe('isDisabledCalc', () => {
    it('should correctly determine `date` is before `minDate`', async () => {
      const date = new Date('2025-02-12')
      const onChange = vi.fn()

      render(
        <DatePicker
          date={date}
          minDate={date}
          onChange={onChange}
          shortcuts={[
            {
              title: 'Correct',
              startDate: new Date('2025-02-12'),
              endDate: new Date('2025-02-28'),
            },
            {
              title: 'Wrong',
              startDate: new Date('2025-02-11'),
              endDate: new Date('2025-02-28'),
            },
          ]}
          range
        />
      )

      await userEvent.click(getDatePickerTriggerButton())
      await userEvent.click(screen.getByText('Correct'))

      expect(onChange).toHaveBeenCalledTimes(1)
      expect(onChange).toHaveBeenCalledWith(
        expect.objectContaining({ isValidStartDate: true })
      )

      await userEvent.click(screen.getByText('Wrong'))

      expect(onChange).toHaveBeenCalledTimes(2)
      expect(onChange).toHaveBeenCalledWith(
        expect.objectContaining({ isValidStartDate: false })
      )
    })

    it('should correctly determine `date` is after `maxDate`', async () => {
      const date = new Date('2025-02-12')
      const onChange = vi.fn()

      render(
        <DatePicker
          date={date}
          maxDate={date}
          onChange={onChange}
          shortcuts={[
            {
              title: 'Correct',
              startDate: new Date('2025-02-01'),
              endDate: new Date('2025-02-12'),
            },
            {
              title: 'Wrong',
              startDate: new Date('2025-02-01'),
              endDate: new Date('2025-02-13'),
            },
          ]}
          range
        />
      )

      await userEvent.click(getDatePickerTriggerButton())
      await userEvent.click(screen.getByText('Correct'))

      expect(onChange).toHaveBeenCalledTimes(1)
      expect(onChange).toHaveBeenCalledWith(
        expect.objectContaining({ isValidEndDate: true })
      )

      await userEvent.click(screen.getByText('Wrong'))

      expect(onChange).toHaveBeenCalledTimes(2)
      expect(onChange).toHaveBeenCalledWith(
        expect.objectContaining({ isValidEndDate: false })
      )
    })
  })
})

describe('DatePicker scss', () => {
  it('should match style dependencies css', () => {
    const css = loadScss(require.resolve('../style/deps.scss'))
    expect(css).toMatchSnapshot()
  })
})

describe('Custom text for buttons', () => {
  it('should show custom text for submit button', () => {
    render(<DatePicker submitButtonText="Yes" showSubmitButton open />)

    expect(
      document.querySelector('[data-testid="submit"]  .dnb-button__text')
        .textContent
    ).toBe('Yes')
  })

  it('should show custom text for cancel button', () => {
    render(<DatePicker cancelButtonText="No" showCancelButton open />)

    expect(
      document.querySelector('[data-testid="cancel"]  .dnb-button__text')
        .textContent
    ).toBe('No')
  })

  it('should show custom text for reset button', () => {
    render(<DatePicker resetButtonText="Maybe" showResetButton open />)

    expect(
      document.querySelector('[data-testid="reset"]  .dnb-button__text')
        .textContent
    ).toBe('Maybe')
  })

  it('should pass tabIndex to submit button and date sections', () => {
    render(<DatePicker tabIndex={-1} showInput />)

    const button = getDatePickerTriggerButton()
    const [day, month, year] = getDatePickerInputs()

    expect(button).toHaveAttribute('tabindex', '-1')
    expect(day).toHaveAttribute('tabindex', '-1')
    expect(month).toHaveAttribute('tabindex', '-1')
    expect(year).toHaveAttribute('tabindex', '-1')
  })

  it('should support tooltip for button', async () => {
    render(<DatePicker tooltip="Tooltip content" />)

    const button = getDatePickerTriggerButton()

    expect(
      document.querySelector('.dnb-tooltip--active')
    ).not.toBeInTheDocument()

    await userEvent.hover(button)

    await waitFor(() => {
      expect(
        document.querySelector('.dnb-tooltip--active')
      ).toBeInTheDocument()
    })
  })

  describe('copy & paste', () => {
    it('should copy the whole date when copied from input field', async () => {
      const { rerender } = render(
        <DatePicker showInput date="2025-04-01" />
      )

      const [day, month, year]: Array<HTMLInputElement> =
        getSegmentedFields()

      const setData = vi.fn()
      const clipboardData = { setData }

      act(() => {
        day.focus()
      })
      day.select()
      fireEvent.copy(day, {
        clipboardData,
      })
      expect(setData).toHaveBeenLastCalledWith('text/plain', '01.04.2025')

      rerender(<DatePicker showInput date="2025-04-02" />)
      act(() => {
        month.focus()
      })
      month.select()
      fireEvent.copy(month, {
        clipboardData,
      })
      expect(setData).toHaveBeenLastCalledWith('text/plain', '02.04.2025')

      rerender(<DatePicker showInput date="2025-04-03" />)
      act(() => {
        year.focus()
      })
      year.select()
      fireEvent.copy(year, {
        clipboardData,
      })
      expect(setData).toHaveBeenLastCalledWith('text/plain', '03.04.2025')
    })

    it('should copy padded date in US English locale', async () => {
      render(
        <Provider locale="en-US">
          <DatePicker showInput date="2019-04-01" />
        </Provider>
      )

      const [month]: Array<HTMLInputElement> = getDatePickerInputs()

      const setData = vi.fn()
      const clipboardData = { setData }

      act(() => {
        month.focus()
      })
      month.select()
      fireEvent.copy(month, {
        clipboardData,
      })

      expect(setData).toHaveBeenLastCalledWith('text/plain', '04/01/2019')
    })

    it('should paste the whole date as the value of the input field', async () => {
      render(<DatePicker showInput />)

      const [day, month, year]: Array<HTMLInputElement> =
        getSegmentedFields()

      let date = null

      const getData = vi.fn(() => date)
      const clipboardData = { getData }

      date = '01.04.2025'
      act(() => {
        day.focus()
      })
      day.select()
      fireEvent.paste(day, { clipboardData })
      expect(getData).toHaveBeenCalledWith('text/plain')
      expect(day).toHaveValue('01')
      expect(month).toHaveValue('04')
      expect(year).toHaveValue('2025')

      date = '02.05.2025'
      act(() => {
        month.focus()
      })
      month.select()
      fireEvent.paste(month, { clipboardData })
      expect(getData).toHaveBeenCalledWith('text/plain')
      expect(day).toHaveValue('02')
      expect(month).toHaveValue('05')
      expect(year).toHaveValue('2025')

      date = '03.05.2026'
      act(() => {
        year.focus()
      })
      year.select()
      fireEvent.paste(year, { clipboardData })
      expect(getData).toHaveBeenCalledWith('text/plain')
      expect(day).toHaveValue('03')
      expect(month).toHaveValue('05')
      expect(year).toHaveValue('2026')
    })

    it('should paste the whole date in US English order', async () => {
      const log = vi.fn()
      const mock = vi.spyOn(console, 'log').mockImplementation(log)

      render(
        <Provider locale="en-US">
          <DatePicker showInput />
        </Provider>
      )

      const [month, day, year]: Array<HTMLInputElement> =
        getDatePickerInputs()

      const getData = vi.fn(() => '04/01/2019')
      const clipboardData = { getData }

      act(() => {
        month.focus()
      })
      month.select()
      fireEvent.paste(month, { clipboardData })

      expect(getData).toHaveBeenCalledWith('text/plain')
      expect(month).toHaveValue('04')
      expect(day).toHaveValue('01')
      expect(year).toHaveValue('2019')
      expect(log).not.toHaveBeenCalledWith(
        expect.any(String),
        'convertStringToDate got invalid date:',
        '04/01/2019'
      )

      mock.mockRestore()
    })

    it('should call onChange when a whole date is pasted', async () => {
      const onChange = vi.fn()

      render(<DatePicker showInput onChange={onChange} />)

      const [day]: Array<HTMLInputElement> = getSegmentedFields()

      const getData = vi.fn(() => '01.04.2025')
      const clipboardData = { getData }

      act(() => {
        day.focus()
      })
      day.select()
      fireEvent.paste(day, { clipboardData })

      expect(onChange).toHaveBeenCalledTimes(1)
      expect(onChange.mock.calls[0][0]).toMatchObject({
        date: '2025-04-01',
        isValid: true,
      })
    })

    it('should call onChange when a whole date is pasted into the end date of a range', async () => {
      const onChange = vi.fn()

      render(
        <DatePicker
          showInput
          range
          startDate="2025-03-01"
          endDate="2025-03-10"
          onChange={onChange}
        />
      )

      const endDay = getSegmentedFields()[3]

      const getData = vi.fn(() => '20.04.2025')
      const clipboardData = { getData }

      act(() => {
        endDay.focus()
      })
      endDay.select()
      fireEvent.paste(endDay, { clipboardData })

      expect(onChange).toHaveBeenCalledTimes(1)
      expect(onChange.mock.calls[0][0]).toMatchObject({
        startDate: '2025-03-01',
        endDate: '2025-04-20',
        isValidStartDate: true,
        isValidEndDate: true,
      })
    })

    it.each([
      ['end', 0, '04.03.2028', 3, '06.03.2028', { endDate: '2028-03-06' }],
      [
        'start',
        3,
        '06.03.2028',
        0,
        '04.03.2028',
        { startDate: '2028-03-04' },
      ],
    ])(
      'should call onChange once when a whole date is pasted into the %s date after focus moved from the other date',
      async (_mode, fromIndex, firstPaste, toIndex, pasted, expected) => {
        const onChange = vi.fn()

        render(<DatePicker showInput range onChange={onChange} />)

        const fields = getSegmentedFields()

        act(() => {
          fields[fromIndex].focus()
        })
        fireEvent.paste(fields[fromIndex], {
          clipboardData: { getData: vi.fn(() => firstPaste) },
        })
        expect(onChange).toHaveBeenCalledTimes(1)
        onChange.mockClear()

        act(() => {
          fields[toIndex].focus()
        })
        await act(async () => {
          await new Promise((resolve) => requestAnimationFrame(resolve))
        })

        const getData = vi.fn(() => pasted)
        fireEvent.paste(fields[toIndex], { clipboardData: { getData } })

        expect(onChange).toHaveBeenCalledTimes(1)
        expect(onChange.mock.calls[0][0]).toMatchObject({
          ...expected,
          invalidStartDate: null,
          invalidEndDate: null,
        })
      }
    )

    it('should paste a partial date (day and month only) into the input fields', async () => {
      render(<DatePicker showInput />)

      const [day, month, year]: Array<HTMLInputElement> =
        getSegmentedFields()

      const getData = vi.fn(() => '12.31')
      const clipboardData = { getData }

      act(() => {
        day.focus()
      })
      day.select()
      fireEvent.paste(day, { clipboardData })

      expect(day).toHaveValue('12')
      expect(month).toHaveValue('31')
      expect(year).toHaveValue('åååå')
    })

    it('should preserve the existing year when pasting a partial date', async () => {
      const log = vi.fn()
      const mock = vi.spyOn(console, 'log').mockImplementation(log)

      render(<DatePicker showInput date="2026-06-15" />)

      const [day, month, year]: Array<HTMLInputElement> =
        getSegmentedFields()

      const getData = vi.fn(() => '20.11')
      const clipboardData = { getData }

      act(() => {
        day.focus()
      })
      day.select()
      fireEvent.paste(day, { clipboardData })

      expect(day).toHaveValue('20')
      expect(month).toHaveValue('11')
      expect(year).toHaveValue('2026')
      expect(log).not.toHaveBeenCalledWith(
        expect.any(String),
        'convertStringToDate got invalid date:',
        '20.11'
      )

      mock.mockRestore()
    })

    it.each([
      ['01.02.26', '26åå'],
      ['1.2.26', '26åå'],
      ['26-02-01', '01åå'],
    ])(
      'should not accept a pasted date with a two-digit year (%s)',
      (value, expectedYear) => {
        const onChange = vi.fn()

        render(<DatePicker showInput onChange={onChange} />)

        const [day, , year]: Array<HTMLInputElement> = getSegmentedFields()

        const getData = vi.fn(() => value)
        const clipboardData = { getData }

        act(() => {
          day.focus()
        })
        day.select()
        fireEvent.paste(day, { clipboardData })

        expect(year).toHaveValue(expectedYear)
        expect(onChange).not.toHaveBeenCalled()
      }
    )

    it.each([
      ['2026/03/05', '03', '05'],
      ['2026.03.05', '03', '05'],
      ['2026-03-05', '03', '05'],
      ['2026/03/25', '03', '25'],
    ])(
      'should paste a year-first date in US English order (%s)',
      (value, expectedMonth, expectedDay) => {
        const onChange = vi.fn()

        render(
          <Provider locale="en-US">
            <DatePicker showInput onChange={onChange} />
          </Provider>
        )

        const [month, day, year]: Array<HTMLInputElement> =
          getDatePickerInputs()

        const getData = vi.fn(() => value)
        const clipboardData = { getData }

        act(() => {
          month.focus()
        })
        month.select()
        fireEvent.paste(month, { clipboardData })

        expect(month).toHaveValue(expectedMonth)
        expect(day).toHaveValue(expectedDay)
        expect(year).toHaveValue('2026')
        expect(onChange).toHaveBeenCalledTimes(1)
        expect(onChange.mock.calls[0][0]).toMatchObject({
          date: `2026-${expectedMonth}-${expectedDay}`,
          isValid: true,
        })
      }
    )

    it.each([
      ['nb-NO', undefined, ['day', 'month', 'year']],
      ['en-GB', undefined, ['day', 'month', 'year']],
      ['sv-SE', svSE, ['year', 'month', 'day']],
      ['da-DK', daDK, ['day', 'month', 'year']],
    ])(
      'should paste day-first and year-first dates in %s',
      (locale, translations, expectedOrder) => {
        render(
          <Provider locale={locale} translations={translations}>
            <DatePicker showInput />
          </Provider>
        )

        const fields = getDatePickerInputs()
        expect(
          fields.map(
            (field) => field.className.match(/__input--(\w+)/)?.[1]
          )
        ).toEqual(expectedOrder)

        const [firstField] = fields
        const day = document.querySelector('.dnb-date-picker__input--day')
        const month = document.querySelector(
          '.dnb-date-picker__input--month'
        )
        const year = document.querySelector(
          '.dnb-date-picker__input--year'
        )

        let value = null
        const getData = vi.fn(() => value)
        const clipboardData = { getData }

        for (const [pasted, expectedDay] of [
          ['05.03.2026', '05'],
          ['06/03/2026', '06'],
          ['07-03-2026', '07'],
          ['2026-03-25', '25'],
          ['2026/03/26', '26'],
          ['2026.03.27', '27'],
        ]) {
          value = pasted
          act(() => {
            firstField.focus()
          })
          firstField.select()
          fireEvent.paste(firstField, { clipboardData })

          expect(day).toHaveValue(expectedDay)
          expect(month).toHaveValue('03')
          expect(year).toHaveValue('2026')
        }
      }
    )

    it('should paste a day-first date when the mask is year-first', () => {
      render(<DatePicker showInput maskOrder="yyyy/mm/dd" />)

      const [year, month, day]: Array<HTMLInputElement> =
        getSegmentedFields()

      const getData = vi.fn(() => '05.03.2026')
      const clipboardData = { getData }

      act(() => {
        year.focus()
      })
      year.select()
      fireEvent.paste(year, { clipboardData })

      expect(year).toHaveValue('2026')
      expect(month).toHaveValue('03')
      expect(day).toHaveValue('05')
    })
  })
})

describe('DatePicker onKeyDown', () => {
  it('should call onKeyDown while typing in the date input', async () => {
    const onKeyDown = vi.fn()

    render(<DatePicker showInput onKeyDown={onKeyDown} />)

    await userEvent.click(getDatePickerInputs()[0])
    await userEvent.keyboard('1')

    expect(onKeyDown).toHaveBeenCalledTimes(1)
    expect(onKeyDown.mock.calls[0][0]).toMatchObject({ key: '1' })
  })

  it('should call onKeyDown for keys the date input does not use', async () => {
    const onKeyDown = vi.fn()

    render(<DatePicker showInput onKeyDown={onKeyDown} />)

    await userEvent.click(getDatePickerInputs()[0])
    await userEvent.keyboard('d')

    expect(onKeyDown).toHaveBeenCalledTimes(1)
    expect(onKeyDown.mock.calls[0][0]).toMatchObject({ key: 'd' })
  })

  it('should call onKeyDown from every date section', async () => {
    const onKeyDown = vi.fn()

    render(<DatePicker showInput onKeyDown={onKeyDown} />)

    const [day, month, year] = getDatePickerInputs()

    await userEvent.click(day)
    await userEvent.keyboard('1')
    await userEvent.click(month)
    await userEvent.keyboard('1')
    await userEvent.click(year)
    await userEvent.keyboard('1')

    expect(onKeyDown).toHaveBeenCalledTimes(3)
  })

  it('should keep typing working when onKeyDown does not prevent default', async () => {
    render(<DatePicker showInput onKeyDown={() => null} />)

    const [day, month, year] = getDatePickerInputs()

    await userEvent.click(day)
    await userEvent.keyboard('24122026')

    expect(day).toHaveValue('24')
    expect(month).toHaveValue('12')
    expect(year).toHaveValue('2026')
  })

  it('should not type the key when onKeyDown prevents default', async () => {
    render(
      <DatePicker
        showInput
        onKeyDown={(event) => {
          if (event.key === '1') {
            event.preventDefault()
          }
        }}
      />
    )

    const [day] = getDatePickerInputs()

    await userEvent.click(day)
    await userEvent.keyboard('1')

    expect(day).toHaveValue('dd')

    await userEvent.keyboard('2')

    expect(day).toHaveValue('2d')
  })

  it('should let onKeyDown set the date as a shortcut', async () => {
    const Component = () => {
      const [date, setDate] = useState<string>(null)

      return (
        <DatePicker
          showInput
          date={date}
          onChange={({ date }) => setDate(date)}
          onKeyDown={(event) => {
            if (event.key === 'd') {
              event.preventDefault()
              setDate('2026-12-24')
            }
          }}
        />
      )
    }

    render(<Component />)

    const [day, month, year] = getDatePickerInputs()

    await userEvent.click(day)
    await userEvent.keyboard('d')

    expect(day).toHaveValue('24')
    expect(month).toHaveValue('12')
    expect(year).toHaveValue('2026')
  })

  it('should not call onKeyDown for the trigger button', async () => {
    const onKeyDown = vi.fn()

    render(<DatePicker showInput onKeyDown={onKeyDown} />)

    act(() => {
      getDatePickerTriggerButton().focus()
    })
    await userEvent.keyboard('1')

    expect(onKeyDown).toHaveBeenCalledTimes(0)
  })

  it('should call onKeyUp while typing in the date input', async () => {
    const onKeyUp = vi.fn()

    render(<DatePicker showInput range onKeyUp={onKeyUp} />)

    const inputs = getDatePickerInputs()

    await userEvent.click(inputs[0])
    await userEvent.keyboard('1')
    await userEvent.click(inputs[5])
    await userEvent.keyboard('1')

    expect(onKeyUp).toHaveBeenCalledTimes(2)
    expect(onKeyUp.mock.calls[0][0]).toMatchObject({ key: '1' })
  })
})

describe('DatePicker ARIA', () => {
  it('should validate', async () => {
    const Comp = render(
      <DatePicker
        range={true}
        open={true}
        disableAutofocus={true}
        startDate="2019-05-05"
        endDate="2019-06-05"
        skipPortal
      />
    )
    expect(await axeComponent(Comp)).toHaveNoViolations()
  })

  it('should validate with input', async () => {
    const Comp = render(
      <DatePicker
        range={true}
        open={true}
        showInput={true}
        disableAutofocus={true}
        startDate="2019-05-05"
        endDate="2019-06-05"
        skipPortal
      />
    )
    expect(await axeComponent(Comp)).toHaveNoViolations()
  })

  it('should announce the month when the calendar moves to another month', async () => {
    render(<DatePicker noAnimation date="2025-04-01" yearNavigation />)

    await userEvent.click(getDatePickerTriggerButton())

    const [monthTitle, yearTitle] = Array.from(
      document.querySelectorAll('.dnb-date-picker__header__title')
    )

    expect(monthTitle).toHaveAttribute('aria-live', 'polite')
    expect(yearTitle).toHaveAttribute('aria-live', 'polite')

    await userEvent.click(document.querySelector('.dnb-date-picker__next'))

    expect(monthTitle).toHaveTextContent('mai')
    expect(yearTitle).toHaveTextContent('2025')
  })

  it('should use unique ids in the calendar when `yearNavigation` is set to `true`', () => {
    render(
      <DatePicker inline range yearNavigation startDate="2025-04-08" />
    )

    const ids = Array.from(
      document.querySelectorAll('.dnb-date-picker__calendar [id]'),
      (element) => element.id
    )

    expect(ids.length).toBeGreaterThan(0)
    expect(new Set(ids).size).toBe(ids.length)
  })

  it.each([
    ['by default', {}, 'april 2025'],
    ['with yearNavigation', { yearNavigation: true }, 'april 2025'],
    ['with hideNavigation', { hideNavigation: true }, 'april 2025'],
    ['with onlyMonth', { onlyMonth: true }, 'april'],
    [
      'with onlyMonth="without-label"',
      { onlyMonth: 'without-label' as const },
      'april',
    ],
  ])(
    'should name the calendar grid after the shown month %s',
    (_, props, name) => {
      render(<DatePicker inline date="2025-04-08" {...props} />)

      expect(
        document.querySelector('table[role="grid"]')
      ).toHaveAccessibleName(name)
    }
  )

  it('should announce selected date', async () => {
    render(<DatePicker date="2025-04-01" />)

    const openButton = document.querySelector(
      '.dnb-button'
    ) as HTMLButtonElement

    await userEvent.click(openButton)
    await userEvent.click(screen.getByLabelText('fredag 25. april 2025'))

    expect(getAnnouncementElement()).toHaveTextContent(
      'Valgt dato: fredag 25. april 2025'
    )
    expect(openButton).toHaveAttribute(
      'aria-label',
      'Valgt dato: fredag 25. april 2025, Åpne datovelger'
    )
  })

  it('should announce selected date based on locale', async () => {
    // en-GB
    const { rerender } = render(
      <Provider locale="en-GB">
        <DatePicker date="2025-04-01" />
      </Provider>
    )

    const openButton = document.querySelector(
      '.dnb-button'
    ) as HTMLButtonElement

    expect(openButton).toHaveAttribute(
      'aria-label',
      'Selected date: Tuesday, 1 April 2025, Open date picker'
    )

    await userEvent.click(openButton)
    await userEvent.click(screen.getByLabelText('Friday, 25 April 2025'))

    expect(getAnnouncementElement()).toHaveTextContent(
      'Selected date: Friday, 25 April 2025'
    )
    expect(openButton).toHaveAttribute(
      'aria-label',
      'Selected date: Friday, 25 April 2025, Open date picker'
    )

    // en-US
    rerender(
      <Provider locale="en-US">
        <DatePicker date="2025-04-01" />
      </Provider>
    )

    await userEvent.click(openButton)
    await userEvent.click(screen.getByLabelText('Monday, April 14, 2025'))

    expect(getAnnouncementElement()).toHaveTextContent(
      'Selected date: Monday, April 14, 2025'
    )
    expect(openButton).toHaveAttribute(
      'aria-label',
      'Selected date: Monday, April 14, 2025, Open date picker'
    )

    // sv-SE
    rerender(
      <Provider locale="sv-SE" translations={svSE}>
        <DatePicker date="2025-04-01" />
      </Provider>
    )

    await userEvent.click(openButton)
    await userEvent.click(screen.getByLabelText('tisdag 22 april 2025'))

    expect(getAnnouncementElement()).toHaveTextContent(
      'Valt datum: tisdag 22 april 2025'
    )
    expect(openButton).toHaveAttribute(
      'aria-label',
      'Valt datum: tisdag 22 april 2025, Öppna datumväljaren'
    )

    // da-DK
    rerender(
      <Provider locale="da-DK" translations={daDK}>
        <DatePicker date="2025-04-01" />
      </Provider>
    )

    await userEvent.click(openButton)
    await userEvent.click(
      screen.getByLabelText('fredag den 4. april 2025')
    )

    expect(getAnnouncementElement()).toHaveTextContent(
      'Valgt dato: fredag den 4. april 2025'
    )
    expect(openButton).toHaveAttribute(
      'aria-label',
      'Valgt dato: fredag den 4. april 2025, Åbn datovælger'
    )
  })

  it('should announce selected date range', async () => {
    render(
      <DatePicker
        startDate="2025-04-01"
        endDate="2025-05-31"
        range
        preventClose
      />
    )

    const openButton = getDatePickerTriggerButton()

    await userEvent.click(openButton)
    await userEvent.click(screen.getByLabelText(/onsdag 2\.? april 2025/i))
    await userEvent.click(
      screen.getByLabelText(/lørdag 19\.? april 2025/i)
    )

    expect(getAnnouncementElement()).toHaveTextContent(
      'Valgte datoer: onsdag 2.–lørdag 19. april 2025'
    )
    expect(openButton).toHaveAttribute(
      'aria-label',
      'Valgte datoer: onsdag 2.–lørdag 19. april 2025, Åpne datovelger'
    )
  })

  it('should announce selected date range based on locale', async () => {
    const { rerender } = render(
      <Provider locale="en-GB">
        <DatePicker
          startDate="2025-04-01"
          endDate="2025-05-31"
          range
          preventClose
        />
      </Provider>
    )

    const getOpenButton = () => getDatePickerTriggerButton()

    expect(getOpenButton()).toHaveAttribute(
      'aria-label',
      'Selected dates: Tuesday 1 April\u2009–\u2009Saturday 31 May 2025, Open date picker'
    )

    await userEvent.click(getOpenButton())
    await userEvent.click(screen.getByLabelText('Wednesday, 2 April 2025'))
    await userEvent.click(screen.getByLabelText('Saturday, 19 April 2025'))

    expect(getAnnouncementElement()).toHaveTextContent(
      'Selected dates: Wednesday 2 April – Saturday 19 April 2025'
    )
    expect(getOpenButton()).toHaveAttribute(
      'aria-label',
      'Selected dates: Wednesday 2 April – Saturday 19 April 2025, Open date picker'
    )

    rerender(
      <Provider locale="en-US">
        <DatePicker
          startDate="2025-04-01"
          endDate="2025-05-31"
          range
          preventClose
        />
      </Provider>
    )

    await userEvent.click(getOpenButton())
    await userEvent.click(
      screen.getByLabelText('Wednesday, April 2, 2025')
    )
    await userEvent.click(
      screen.getByLabelText('Saturday, April 19, 2025')
    )

    expect(getAnnouncementElement()).toHaveTextContent(
      'Selected dates: Wednesday, April 2 – Saturday, April 19, 2025'
    )
    expect(getOpenButton()).toHaveAttribute(
      'aria-label',
      'Selected dates: Wednesday, April 2 – Saturday, April 19, 2025, Open date picker'
    )

    rerender(
      <Provider locale="sv-SE" translations={svSE}>
        <DatePicker
          startDate="2025-04-01"
          endDate="2025-05-31"
          range
          preventClose
        />
      </Provider>
    )

    await userEvent.click(getOpenButton())
    await userEvent.click(screen.getByLabelText(/onsdag 2\.? april 2025/i))
    await userEvent.click(
      screen.getByLabelText(/lördag 19\.? april 2025/i)
    )

    expect(getAnnouncementElement()).toHaveTextContent(
      'Valda datum: onsdag 02 april–lördag 19 april 2025'
    )
    expect(getOpenButton()).toHaveAttribute(
      'aria-label',
      'Valda datum: onsdag 02 april–lördag 19 april 2025, Öppna datumväljaren'
    )

    rerender(
      <Provider locale="da-DK" translations={daDK}>
        <DatePicker
          startDate="2025-04-01"
          endDate="2025-05-31"
          range
          preventClose
        />
      </Provider>
    )

    await userEvent.click(getOpenButton())
    await userEvent.click(
      screen.getByLabelText('fredag den 4. april 2025')
    )
    await userEvent.click(
      screen.getByLabelText('lørdag den 19. april 2025')
    )

    expect(getAnnouncementElement()).toHaveTextContent(
      'Valgte datoer: fredag 4.–lørdag 19. april 2025'
    )
    expect(getOpenButton()).toHaveAttribute(
      'aria-label',
      'Valgte datoer: fredag 4.–lørdag 19. april 2025, Åbn datovælger'
    )
  })

  describe('label of the open-picker button', () => {
    const getDayButton = (date: string) =>
      document.querySelector(
        `td[data-date="${date}"]:not(.dnb-date-picker__day--outside-month) button`
      )

    it('should include a date from props', () => {
      render(<DatePicker date="2025-04-01" />)

      expect(getDatePickerTriggerButton()).toHaveAttribute(
        'aria-label',
        'Valgt dato: tirsdag 1. april 2025, Åpne datovelger'
      )
    })

    it('should follow a typed date without announcing it', async () => {
      render(<DatePicker showInput date="2025-04-01" />)

      const openButton = getDatePickerTriggerButton()

      await userEvent.click(openButton)
      await userEvent.click(getDayButton('2025-04-25'))

      expect(openButton).toHaveAttribute(
        'aria-label',
        'Valgt dato: fredag 25. april 2025, Åpne datovelger'
      )
      expect(getAnnouncementElement()).toHaveTextContent(
        'Valgt dato: fredag 25. april 2025'
      )

      await typeInField(getDatePickerInputs()[0], '20')

      expect(openButton).toHaveAttribute(
        'aria-label',
        'Valgt dato: søndag 20. april 2025, Åpne datovelger'
      )
      expect(getAnnouncementElement()).toBeEmptyDOMElement()
    })

    it('should follow Cancel and Reset', async () => {
      render(
        <DatePicker
          showInput
          showCancelButton
          showResetButton
          date="2025-04-01"
        />
      )

      const openButton = getDatePickerTriggerButton()

      await userEvent.click(openButton)
      await userEvent.click(getDayButton('2025-04-25'))

      expect(openButton).toHaveAttribute(
        'aria-label',
        'Valgt dato: fredag 25. april 2025, Åpne datovelger'
      )

      await userEvent.click(
        document.querySelector('button[data-testid="cancel"]')
      )

      expect(openButton).toHaveAttribute(
        'aria-label',
        'Valgt dato: tirsdag 1. april 2025, Åpne datovelger'
      )
      expect(getAnnouncementElement()).toBeEmptyDOMElement()

      await userEvent.click(openButton)
      await userEvent.click(getDayButton('2025-04-25'))
      await userEvent.click(
        document.querySelector('button[data-testid="reset"]')
      )

      // Reset goes back to the date from props
      expect(openButton).toHaveAttribute(
        'aria-label',
        'Valgt dato: tirsdag 1. april 2025, Åpne datovelger'
      )
    })

    it('should follow typed dates in range mode', async () => {
      render(
        <DatePicker
          range
          showInput
          startDate="2025-04-01"
          endDate="2025-04-10"
        />
      )

      const openButton = getDatePickerTriggerButton()

      expect(openButton).toHaveAttribute(
        'aria-label',
        'Valgte datoer: tirsdag 1.–torsdag 10. april 2025, Åpne datovelger'
      )

      await typeInField(getDatePickerInputs()[3], '20')

      expect(openButton).toHaveAttribute(
        'aria-label',
        'Valgte datoer: tirsdag 1.–søndag 20. april 2025, Åpne datovelger'
      )
    })
  })

  describe('inline', () => {
    it('renders calendar inline without button or input when inline is true', () => {
      render(<DatePicker inline />)

      // Should not render input or button
      expect(
        document.querySelector('button.dnb-input__submit-button__button')
      ).not.toBeInTheDocument()
      expect(document.querySelector('input')).not.toBeInTheDocument()

      // Should render calendar directly
      const calendar = document.querySelector(
        '.dnb-date-picker__container'
      )
      expect(calendar).toBeInTheDocument()
      expect(calendar).toHaveClass('dnb-date-picker__container--open')

      // Should have inline class
      expect(getDatePickerRoot()).toHaveClass('dnb-date-picker--inline')
    })

    it('calendar is always visible when inline is true', () => {
      render(<DatePicker inline />)

      const calendar = document.querySelector(
        '.dnb-date-picker__container'
      )
      expect(calendar).toBeInTheDocument()
      expect(calendar).not.toHaveClass(
        'dnb-date-picker__container--hidden'
      )
      expect(calendar).toHaveClass('dnb-date-picker__container--open')
    })

    it('does not render Popover when inline is true', () => {
      render(<DatePicker inline />)

      // Popover should not be rendered
      expect(
        document.querySelector('.dnb-popover')
      ).not.toBeInTheDocument()

      // Calendar should be directly in the DOM
      const calendar = document.querySelector(
        '.dnb-date-picker__container'
      )
      expect(calendar).toBeInTheDocument()
      expect(calendar?.parentElement).not.toHaveClass('dnb-popover')
    })

    it('works with range prop when inline is true', () => {
      render(<DatePicker inline range />)

      const calendar = document.querySelector(
        '.dnb-date-picker__container'
      )
      expect(calendar).toBeInTheDocument()

      // Should render range calendar
      const calendars = document.querySelectorAll(
        '.dnb-date-picker__calendar'
      )
      expect(calendars.length).toBeGreaterThan(0)
    })

    it('does not show buttons by default in range mode when inline is true', () => {
      render(<DatePicker inline range />)

      // Buttons should not be shown by default
      expect(
        document.querySelector('[data-testid="submit"]')
      ).not.toBeInTheDocument()
      expect(
        document.querySelector('[data-testid="cancel"]')
      ).not.toBeInTheDocument()
      expect(
        document.querySelector('[data-testid="reset"]')
      ).not.toBeInTheDocument()
    })

    it('shows buttons when explicitly requested in inline range mode', () => {
      render(
        <DatePicker
          inline
          range
          showSubmitButton
          showCancelButton
          showResetButton
        />
      )

      // Buttons should be shown when explicitly requested
      expect(
        document.querySelector('[data-testid="submit"]')
      ).toBeInTheDocument()
      expect(
        document.querySelector('[data-testid="cancel"]')
      ).toBeInTheDocument()
      expect(
        document.querySelector('[data-testid="reset"]')
      ).toBeInTheDocument()
    })

    describe('skeleton', () => {
      const selectByKeyboard = (table: HTMLTableElement) => {
        fireEvent.keyDown(table, { code: 'ArrowRight' })
        fireEvent.keyDown(table, { code: 'ArrowRight' })
        fireEvent.keyDown(table, { code: 'Enter' })
      }

      const getSelectedDay = () =>
        document
          .querySelector('td[aria-selected="true"]')
          .getAttribute('data-date')

      it('prevents date selection in the calendar when skeleton is inherited from context', () => {
        const onChange = vi.fn()
        render(
          <Provider skeleton>
            <DatePicker
              inline
              date="2024-10-05"
              showResetButton
              onChange={onChange}
            />
          </Provider>
        )

        const table = document.querySelector('table')
        expect(table).toHaveAttribute('tabindex', '-1')

        selectByKeyboard(table)

        expect(onChange).not.toHaveBeenCalled()
        expect(getSelectedDay()).toBe('2024-10-05')
      })

      it('prevents date selection in the calendar when skeleton is set', () => {
        const onChange = vi.fn()
        const onReset = vi.fn()
        render(
          <DatePicker
            inline
            date="2024-10-05"
            showResetButton
            skeleton
            onChange={onChange}
            onReset={onReset}
          />
        )

        const table = document.querySelector('table')
        expect(table).toHaveAttribute('tabindex', '-1')

        selectByKeyboard(table)

        const dayButton = document.querySelector(
          'td[data-date="2024-10-07"] button'
        )
        const navButton = document.querySelector('.dnb-date-picker__next')
        const resetButton = document.querySelector('[data-testid="reset"]')

        expect(dayButton).toBeDisabled()
        expect(navButton).toBeDisabled()
        expect(resetButton).toBeDisabled()

        fireEvent.click(dayButton)
        fireEvent.click(resetButton)

        expect(onChange).not.toHaveBeenCalled()
        expect(onReset).not.toHaveBeenCalled()
        expect(getSelectedDay()).toBe('2024-10-05')
      })

      it('allows date selection when skeleton is false and context skeleton is true', () => {
        const onChange = vi.fn()
        render(
          <Provider skeleton>
            <DatePicker
              inline
              date="2024-10-05"
              skeleton={false}
              onChange={onChange}
            />
          </Provider>
        )

        const table = document.querySelector('table')
        expect(table).toHaveAttribute('tabindex', '0')
        expect(
          document.querySelector('td[data-date="2024-10-07"] button')
        ).not.toBeDisabled()

        selectByKeyboard(table)

        expect(onChange).toHaveBeenCalledTimes(1)
        expect(getSelectedDay()).toBe('2024-10-07')
      })
    })

    it('toggles popover open/close when submit button is clicked', async () => {
      const onSubmit = vi.fn()
      render(<DatePicker showSubmitButton onSubmit={onSubmit} open />)

      // Popover should be open initially
      expect(
        document.querySelector('.dnb-date-picker__container--open')
      ).toBeInTheDocument()

      const submitButton = document.querySelector(
        '[data-testid="submit"]'
      ) as HTMLButtonElement
      expect(submitButton).toBeInTheDocument()

      // First click: should close the popover and call onSubmit
      fireEvent.click(submitButton)
      await waitFor(() => {
        expect(
          document.querySelector('.dnb-date-picker__container--open')
        ).not.toBeInTheDocument()
      })
      expect(onSubmit).toHaveBeenCalledTimes(1)

      expect(onSubmit).toHaveBeenCalledTimes(1)
    })

    it('opens popover when submit button is clicked and popover is closed', async () => {
      const onSubmit = vi.fn()
      render(<DatePicker showSubmitButton onSubmit={onSubmit} />)

      // Initially popover should be closed
      expect(
        document.querySelector('.dnb-date-picker__container--open')
      ).not.toBeInTheDocument()

      // Open popover by clicking the input button first
      const inputButton = document.querySelector(
        'button.dnb-input__submit-button__button, button.dnb-button'
      ) as HTMLButtonElement
      expect(inputButton).toBeInTheDocument()

      fireEvent.click(inputButton)
      await waitFor(() => {
        expect(
          document.querySelector('.dnb-date-picker__container--open')
        ).toBeInTheDocument()
      })

      // Now click the submit button in the footer - should close and call onSubmit
      const submitButton = document.querySelector(
        '[data-testid="submit"]'
      ) as HTMLButtonElement
      expect(submitButton).toBeInTheDocument()

      fireEvent.click(submitButton)
      await waitFor(() => {
        expect(
          document.querySelector('.dnb-date-picker__container--open')
        ).not.toBeInTheDocument()
      })
      expect(onSubmit).toHaveBeenCalledTimes(1)
    })
  })

  describe('triggerProps', () => {
    it('should forward variant to the trigger button', () => {
      render(<DatePicker triggerProps={{ variant: 'tertiary' }} />)

      const button = getDatePickerTriggerButton()
      expect(button.classList).toContain('dnb-button--tertiary')
    })

    it('should forward text to the trigger button', () => {
      render(<DatePicker triggerProps={{ text: 'Pick a date' }} />)

      const button = getDatePickerTriggerButton()
      expect(button.textContent).toContain('Pick a date')
    })

    it('should forward variant and text together', () => {
      render(
        <DatePicker
          triggerProps={{ variant: 'tertiary', text: 'Choose date' }}
        />
      )

      const button = getDatePickerTriggerButton()
      expect(button.classList).toContain('dnb-button--tertiary')
      expect(button.textContent).toContain('Choose date')
    })

    it('should work with showInput', () => {
      render(
        <DatePicker
          showInput
          triggerProps={{ variant: 'tertiary', text: 'Open' }}
        />
      )

      const button = document.querySelector(
        'button.dnb-input__submit-button__button'
      ) as HTMLButtonElement
      expect(button.classList).toContain('dnb-button--tertiary')
      expect(button.textContent).toContain('Open')
    })

    it('should keep the trigger class and click when triggerProps has the same props', () => {
      render(
        <DatePicker
          showInput
          triggerProps={
            {
              className: 'custom',
              onClick: vi.fn(),
            } as Record<string, unknown>
          }
        />
      )

      const button = document.querySelector(
        'button.dnb-input__submit-button__button'
      ) as HTMLButtonElement

      expect(button.classList).toContain('dnb-button--input-button')

      fireEvent.click(button)

      expect(
        document.querySelector('.dnb-date-picker__container--open')
      ).toBeInTheDocument()
    })
  })

  describe('statusProps', () => {
    it('should keep opening the picker when statusProps has an onSubmit', () => {
      const onSubmit = vi.fn()

      render(<DatePicker statusProps={{ onSubmit }} />)

      fireEvent.click(getDatePickerTriggerButton())

      expect(onSubmit).toHaveBeenCalledTimes(1)
      expect(
        document.querySelector('.dnb-date-picker__container--open')
      ).toBeInTheDocument()
    })

    it('should apply statusProps to the status only, not to the input', () => {
      render(
        <DatePicker
          id="date"
          showInput
          status="Error message"
          statusProps={{ id: 'custom-status', className: 'custom-class' }}
        />
      )

      expect(document.querySelector('input').id).toBe('date-start')
      expect(document.querySelectorAll('#custom-status')).toHaveLength(1)
      expect(document.querySelectorAll('.custom-class')).toHaveLength(1)
      expect(
        document.querySelector('.custom-class').closest('.dnb-form-status')
      ).toBeInTheDocument()
    })
  })
})

describe('DatePicker attributes', () => {
  it('should set data attributes once, on the root element', () => {
    render(<DatePicker showInput data-testid="my-date" />)

    const elements = document.querySelectorAll('[data-testid="my-date"]')

    expect(elements).toHaveLength(1)
    expect(elements[0]).toHaveClass('dnb-date-picker')
  })

  it('should set data attributes once when range is used', () => {
    render(<DatePicker showInput range data-testid="my-range" />)

    expect(
      document.querySelectorAll('[data-testid="my-range"]')
    ).toHaveLength(1)
  })

  it('should keep the labels of the date sections when aria-label is given', () => {
    render(<DatePicker showInput aria-label="Birthday" />)

    const [day, month, year] = getDatePickerInputs()
    const { DatePicker: translation } = nbNO['nb-NO']

    expect(day).toHaveAttribute('aria-label', translation.day)
    expect(month).toHaveAttribute('aria-label', translation.month)
    expect(year).toHaveAttribute('aria-label', translation.year)
    expect(
      document.querySelector('.dnb-date-picker__fieldset')
    ).toHaveAttribute('aria-label', 'Birthday')
  })

  it('should still set other aria attributes on every date section', () => {
    render(<DatePicker showInput aria-required="true" />)

    for (const section of getDatePickerInputs()) {
      expect(section).toHaveAttribute('aria-required', 'true')
    }
  })

  it('should validate with aria-label and data attributes', async () => {
    const result = render(
      <DatePicker showInput aria-label="Birthday" data-testid="my-date" />
    )

    expect(await axeComponent(result)).toHaveNoViolations()
  })
})

describe('DatePicker skeleton', () => {
  it('lets skeleton={false} override a skeleton Provider', () => {
    render(
      <Provider skeleton>
        <DatePicker skeleton={false} showInput />
      </Provider>
    )

    expect(document.querySelector('.dnb-skeleton')).toBeNull()
  })

  it('inherits the skeleton from the Provider', () => {
    render(
      <Provider skeleton>
        <DatePicker showInput />
      </Provider>
    )

    expect(
      document.querySelector('.dnb-input__submit-button__button')
    ).toHaveClass('dnb-skeleton')
  })
})

describe('DatePicker keyboard selection west of UTC', () => {
  // Fake America/Los_Angeles (UTC-8). A yyyy-MM-dd string read as UTC
  // midnight is the previous day there.
  const offset = -8 * 60 * 60 * 1000
  const units = [
    'FullYear',
    'Month',
    'Date',
    'Hours',
    'Minutes',
    'Seconds',
    'Milliseconds',
  ] as const
  const spies: Array<{ mockRestore: () => void }> = []

  beforeEach(() => {
    const toLocal = (date: Date) => new Date(date.getTime() + offset)

    for (const unit of [...units, 'Day'] as const) {
      spies.push(
        vi
          .spyOn(Date.prototype, `get${unit}`)
          .mockImplementation(function (this: Date) {
            return toLocal(this)[`getUTC${unit}`]()
          })
      )
    }

    for (const unit of units) {
      spies.push(
        vi
          .spyOn(Date.prototype, `set${unit}`)
          .mockImplementation(function (
            this: Date,
            ...args: Array<number>
          ) {
            const local = toLocal(this)
            ;(local[`setUTC${unit}`] as (...a: number[]) => number)(
              ...args
            )
            return this.setTime(local.getTime() - offset)
          })
      )
    }

    spies.push(
      vi
        .spyOn(Date.prototype, 'getTimezoneOffset')
        .mockReturnValue(-offset / 60000)
    )
  })

  afterEach(() => {
    spies.splice(0).forEach((spy) => spy.mockRestore())
  })

  it('selects the focused day with Enter', async () => {
    const onChange = vi.fn()

    render(<DatePicker date="2028-03-10" showInput onChange={onChange} />)

    await userEvent.click(
      document.querySelector('.dnb-input__submit-button__button')
    )
    const day = document.querySelector(
      'td[data-date="2028-03-10"] button'
    ) as HTMLButtonElement
    act(() => {
      day.focus()
    })
    await userEvent.keyboard('{Enter}')

    expect(onChange).toHaveBeenLastCalledWith(
      expect.objectContaining({ date: '2028-03-10' })
    )
  })

  it('moves one day per ArrowRight before Enter', async () => {
    const onChange = vi.fn()

    render(<DatePicker date="2028-03-10" showInput onChange={onChange} />)

    await userEvent.click(
      document.querySelector('.dnb-input__submit-button__button')
    )
    const day = document.querySelector(
      'td[data-date="2028-03-10"] button'
    ) as HTMLButtonElement
    act(() => {
      day.focus()
    })
    await userEvent.keyboard('{ArrowRight}{ArrowRight}{Enter}')

    expect(onChange).toHaveBeenLastCalledWith(
      expect.objectContaining({ date: '2028-03-12' })
    )
  })

  it('moves one week per ArrowDown before Enter', async () => {
    const onChange = vi.fn()

    render(<DatePicker date="2028-03-10" showInput onChange={onChange} />)

    await userEvent.click(
      document.querySelector('.dnb-input__submit-button__button')
    )
    const day = document.querySelector(
      'td[data-date="2028-03-10"] button'
    ) as HTMLButtonElement
    act(() => {
      day.focus()
    })
    await userEvent.keyboard('{ArrowDown}{Enter}')

    expect(onChange).toHaveBeenLastCalledWith(
      expect.objectContaining({ date: '2028-03-17' })
    )
  })
})
