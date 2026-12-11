import { useState } from 'react'
import {
  act,
  render,
  waitFor,
  screen,
  fireEvent,
} from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import {
  axeComponent,
  spyOnEufemiaWarn,
} from '../../../../../core/test-utils/testSetup'
import {
  DataContext,
  Field,
  FieldBlock,
  Form,
  makeAjvInstance,
  Wizard,
} from '../../..'
import nbNO from '../../../constants/locales/nb-NO'
import enGB from '../../../constants/locales/en-GB'
import { globalConfig as zodGlobalConfig } from 'zod/v4/core'
import type { DateFormatOptions } from '../../../../../components/date-format/DateFormatUtils'
import { formatDate } from '../../../../../components/date-format/DateFormatUtils'

const nb = nbNO['nb-NO']
const en = enGB['en-GB']

const options: Record<'no' | 'en', DateFormatOptions> = {
  no: {
    locale: 'nb-NO',
    options: { dateStyle: 'long' },
  },
  en: {
    locale: 'en-GB',
    options: { dateStyle: 'long' },
  },
}

const nbYearPlaceholder = 'åååå'

describe('Field.Date', () => {
  it('should render without props', () => {
    render(<Field.Date />)
    expect(screen.getByLabelText('Dato')).toBeInTheDocument()
  })

  it('should forward tooltip to DatePicker', async () => {
    render(<Field.Date tooltip="My tooltip" />)

    const button = document.querySelector(
      '.dnb-date-picker .dnb-input__submit-button__button'
    )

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

  it('should support size', () => {
    render(<Field.Date size="large" />)

    const fieldStringElement: HTMLInputElement = document.querySelector(
      '.dnb-forms-field-string'
    )
    expect(fieldStringElement.classList).toContain(
      'dnb-forms-field-block--label-height-large'
    )

    const datePickerElement: HTMLInputElement =
      document.querySelector('.dnb-date-picker')
    expect(datePickerElement.classList).toContain('dnb-date-picker--large')

    const inputElement: HTMLInputElement =
      document.querySelector('.dnb-input')
    expect(inputElement.classList).toContain('dnb-input--large')
  })

  it('should show required warning', async () => {
    render(<Field.Date value="2023-12-07" required />)

    const datePicker = document.querySelector('.dnb-date-picker')
    const dayInput = datePicker.querySelector(
      '.dnb-date-picker__input--day'
    )
    const yearInput = datePicker.querySelector(
      '.dnb-date-picker__input--year'
    )

    expect(datePicker.classList).not.toContain(
      'dnb-date-picker__status--error'
    )
    expect(
      datePicker.querySelector('.dnb-form-status__text')
    ).not.toBeInTheDocument()

    expect(
      document.querySelector('.dnb-form-status')
    ).not.toBeInTheDocument()

    await userEvent.click(yearInput)
    await userEvent.keyboard('{Backspace>4}')
    await userEvent.click(document.body)

    await waitFor(() => {
      expect(
        document.querySelector('.dnb-form-status')
      ).toBeInTheDocument()
      expect(
        document.querySelector('.dnb-form-status__text')
      ).toHaveTextContent(nb.Date.errorRequired)
    })

    await userEvent.click(dayInput)
    await userEvent.keyboard('07122023')

    await waitFor(() => {
      expect(
        document.querySelector('.dnb-form-status')
      ).not.toBeInTheDocument()
    })

    await userEvent.click(yearInput)
    await userEvent.keyboard('{Backspace>16}')
    await userEvent.click(document.body)

    await waitFor(() => {
      expect(
        document.querySelector('.dnb-form-status')
      ).toBeInTheDocument()
      expect(
        document.querySelector('.dnb-form-status__text')
      ).toHaveTextContent(nb.Date.errorRequired)
    })
  })

  it('should show required warning in range mode', async () => {
    render(<Field.Date value="2023-12-07|2023-12-14" range required />)

    const datePicker = document.querySelector('.dnb-date-picker')
    const startDayInput = datePicker.querySelector(
      '.dnb-date-picker__input--day'
    )
    const endDateYear = datePicker.querySelectorAll(
      '.dnb-date-picker__input--year'
    )[1]

    expect(datePicker.classList).not.toContain(
      'dnb-date-picker__status--error'
    )
    expect(
      datePicker.querySelector('.dnb-form-status__text')
    ).not.toBeInTheDocument()

    expect(
      document.querySelector('.dnb-form-status')
    ).not.toBeInTheDocument()

    await userEvent.click(endDateYear)
    await userEvent.keyboard('{Backspace>16}')
    await userEvent.click(document.body)

    await waitFor(() => {
      expect(
        document.querySelector('.dnb-form-status')
      ).toBeInTheDocument()
      expect(
        document.querySelector('.dnb-form-status__text')
      ).toHaveTextContent(nb.Date.errorRequiredRange)
    })

    await userEvent.click(startDayInput)
    await userEvent.keyboard('0102202304052026')
    await userEvent.click(document.body)

    await waitFor(() => {
      expect(
        document.querySelector('.dnb-form-status')
      ).not.toBeInTheDocument()
    })
  })

  it('should show required warning in range mode when value is not set', async () => {
    render(<Field.Date range required validateInitially />)

    expect(document.querySelector('.dnb-form-status')).toBeInTheDocument()
    expect(
      document.querySelector('.dnb-form-status__text')
    ).toHaveTextContent(nb.Date.errorRequiredRange)
  })

  it('should show required warning in range mode when start date is not set', async () => {
    render(
      <Field.Date
        value="null|2023-12-14"
        range
        required
        validateInitially
      />
    )

    expect(document.querySelector('.dnb-form-status')).toBeInTheDocument()
    expect(
      document.querySelector('.dnb-form-status__text')
    ).toHaveTextContent(nb.Date.errorRequiredRange)
  })

  it('should show required warning in range mode when end date is not set', async () => {
    render(
      <Field.Date
        value="2023-12-14|null"
        range
        required
        validateInitially
      />
    )

    expect(document.querySelector('.dnb-form-status')).toBeInTheDocument()
    expect(
      document.querySelector('.dnb-form-status__text')
    ).toHaveTextContent(nb.Date.errorRequiredRange)
  })

  it('should forward rangeSingleCalendar to DatePicker', async () => {
    render(
      <Field.Date
        range
        rangeSingleCalendar
        value="2024-09-01|2024-09-30"
      />
    )

    const button = document.querySelector(
      '.dnb-date-picker .dnb-input__submit-button__button'
    )
    await userEvent.click(button)

    const tables = document.querySelectorAll(
      '.dnb-date-picker__calendar table'
    )
    expect(tables).toHaveLength(1)
  })

  it('should support date range', () => {
    const { rerender } = render(
      <Field.Date range value="2024-09-01|2024-09-30" />
    )

    const fields = Array.from(
      document.querySelectorAll('.dnb-date-picker__input')
    )

    expect(fields).toHaveLength(6)

    const [startDay, startMonth, startYear, endDay, endMonth, endYear] =
      fields

    // Start date
    expect(startDay).toHaveValue('01')
    expect(startMonth).toHaveValue('09')
    expect(startYear).toHaveValue('2024')

    // End date
    expect(endDay).toHaveValue('30')
    expect(endMonth).toHaveValue('09')
    expect(endYear).toHaveValue('2024')

    // Should handle undefined or null end date
    rerender(<Field.Date range value="2024-09-01|undefined" />)

    // Start date
    expect(startDay).toHaveValue('01')
    expect(startMonth).toHaveValue('09')
    expect(startYear).toHaveValue('2024')

    // End date
    expect(endDay).toHaveValue('dd')
    expect(endMonth).toHaveValue('mm')
    expect(endYear).toHaveValue('åååå')

    // Should handle undefined or null start and end dates
    rerender(<Field.Date range value="null|undefined" />)

    // Start date
    expect(startDay).toHaveValue('dd')
    expect(startMonth).toHaveValue('mm')
    expect(startYear).toHaveValue('åååå')

    // End date
    expect(endDay).toHaveValue('dd')
    expect(endMonth).toHaveValue('mm')
    expect(endYear).toHaveValue('åååå')

    // Should handle undefined or null start date
    rerender(<Field.Date range value="null|2024-04-01" />)

    // Start date
    expect(startDay).toHaveValue('dd')
    expect(startMonth).toHaveValue('mm')
    expect(startYear).toHaveValue('åååå')

    // End date
    expect(endDay).toHaveValue('01')
    expect(endMonth).toHaveValue('04')
    expect(endYear).toHaveValue('2024')
  })

  describe('calendar months of a range value', () => {
    const getTitles = () =>
      Array.from(
        document.querySelectorAll('.dnb-date-picker__header__title')
      ).map((element) => element.textContent)
    const openPicker = () =>
      userEvent.click(
        document.querySelector('button.dnb-input__submit-button__button')
      )

    it('should show the months of a value set after mount', async () => {
      const { rerender } = render(<Field.Date range />)

      rerender(<Field.Date range value="2025-03-10|2025-03-20" />)
      await openPicker()

      expect(getTitles()).toEqual(['mars 2025', 'april 2025'])
    })

    it('should show the months of form data set after mount', async () => {
      render(
        <Form.Handler id="range-months">
          <Field.Date path="/period" range />
        </Form.Handler>
      )

      act(() => {
        Form.setData('range-months', { period: '2025-03-10|2025-03-20' })
      })
      await openPicker()

      expect(getTitles()).toEqual(['mars 2025', 'april 2025'])
    })

    it('should not move the calendars when picking dates', async () => {
      render(<Field.Date range value="2025-04-08|2025-04-10" />)

      await openPicker()
      expect(getTitles()).toEqual(['april 2025', 'mai 2025'])

      const [, rightTable] = Array.from(
        document.querySelectorAll('.dnb-date-picker__calendar table')
      )

      await userEvent.click(
        rightTable.querySelector('td[data-date="2025-05-05"] button')
      )
      expect(getTitles()).toEqual(['april 2025', 'mai 2025'])

      await userEvent.click(
        rightTable.querySelector('td[data-date="2025-05-20"] button')
      )
      expect(getTitles()).toEqual(['april 2025', 'mai 2025'])
    })
  })

  it('should support keyboard interactions in range mode when id includes start or end', async () => {
    const onChange = vi.fn()

    render(
      <Field.Date
        id="id-end-start-something"
        value="2025-01-01|2025-01-31"
        onChange={onChange}
        range
      />
    )

    const [startMonth, endMonth] = Array.from(
      document.querySelectorAll('.dnb-date-picker__input--month')
    ) as Array<HTMLInputElement>

    await userEvent.click(startMonth)
    await userEvent.keyboard('{Backspace}122024')
    await userEvent.click(endMonth)
    await userEvent.keyboard('{Backspace>2}2802')
    await userEvent.click(document.body)

    await waitFor(() => {
      expect(onChange).toHaveBeenCalled()
    })
    const calls = onChange.mock.calls.map((call) => call[0])
    expect(calls).toContain('2024-12-01|2025-01-31')
    expect(calls).toContain('2024-12-01|2025-02-28')
  })

  it('should not call onChange again with the old value after clearing via select-all', async () => {
    const onChange = vi.fn()

    render(<Field.Date value="2025-11-12" onChange={onChange} />)

    const [day, month, year] = Array.from(
      document.querySelectorAll('.dnb-date-picker__input')
    ) as Array<HTMLInputElement>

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
      expect(year).toHaveValue(nbYearPlaceholder)
      expect(onChange).toHaveBeenCalled()
    })

    expect(onChange.mock.calls[0][0]).toBeUndefined()

    const values = onChange.mock.calls.map((call) => call[0])
    expect(values).not.toContain('2025-11-12')
  })

  it('should not call onChange again with the old value after deleting only the year', async () => {
    const onChange = vi.fn()

    render(<Field.Date value="2025-11-12" onChange={onChange} />)

    const [, , year] = Array.from(
      document.querySelectorAll('.dnb-date-picker__input')
    ) as Array<HTMLInputElement>

    await userEvent.click(year)
    onChange.mockClear()

    await userEvent.keyboard('{Backspace>4}')

    await waitFor(() => {
      expect(year).toHaveValue(nbYearPlaceholder)
      expect(onChange).toHaveBeenCalled()
    })

    expect(onChange.mock.calls[0][0]).toBeUndefined()

    const values = onChange.mock.calls.map((call) => call[0])
    expect(values).not.toContain('2025-11-12')
  })

  describe('validation', () => {
    it('shows the translated pattern error when no Zod locale is configured', () => {
      const { localeError } = zodGlobalConfig
      zodGlobalConfig.localeError = undefined

      try {
        render(
          <Field.Date
            value="2025-01-01"
            pattern="^2024"
            validateInitially
          />
        )

        expect(
          document.querySelector('.dnb-form-status--error')
        ).toHaveTextContent(nb.Date.errorRequired)
      } finally {
        zodGlobalConfig.localeError = localeError
      }
    })

    it('should display error on first form submit', async () => {
      render(
        <Form.Handler>
          <Field.Date minDate="2025-01-01" required />
        </Form.Handler>
      )

      await waitFor(() => {
        expect(
          document.querySelector('.dnb-form-status--error')
        ).not.toBeInTheDocument()
      })

      fireEvent.submit(document.querySelector('form'))

      await waitFor(() => {
        expect(
          document.querySelector('.dnb-form-status--error')
        ).toBeInTheDocument()
      })

      expect(
        document.querySelector('.dnb-form-status--error')
      ).toHaveTextContent(nb.Date.errorRequired)
    })

    it('should display date limit error messages based on locale', async () => {
      const minDate = '2025-01-01'
      const maxDate = '2025-01-31'

      render(
        <Form.Handler locale="en-GB">
          <Field.Date
            value={minDate}
            minDate={minDate}
            maxDate={maxDate}
          />
        </Form.Handler>
      )

      const day = document.querySelector('.dnb-date-picker__input--day')

      await userEvent.click(day)
      await userEvent.keyboard('{Backspace>2}31122024')
      await userEvent.click(document.body)

      await waitFor(() => {
        expect(
          document.querySelector('.dnb-form-status--error')
        ).toBeInTheDocument()
        expect(
          document.querySelector('.dnb-form-status--error')
        ).toHaveTextContent(
          en.Date.errorMinDate.replace(
            /\{date\}/,
            formatDate(minDate, options.en)
          )
        )
      })

      await userEvent.click(day)
      await userEvent.keyboard('{Backspace>2}01022025')
      await userEvent.click(document.body)

      await waitFor(() => {
        expect(
          document.querySelector('.dnb-form-status--error')
        ).toHaveTextContent(
          en.Date.errorMaxDate.replace(
            /\{date\}/,
            formatDate(maxDate, options.en)
          )
        )
      })
    })

    it('should display date limit error messages based on locale when in `range` mode', async () => {
      const minDate = '2025-01-01'
      const maxDate = '2025-01-31'

      const getMessages = () =>
        Array.from(
          document.querySelectorAll('.dnb-form-status .dnb-li')
        ) as Array<HTMLLIElement>

      render(
        <Form.Handler locale="en-GB">
          <Field.Date
            value={`${minDate}|${maxDate}`}
            minDate={minDate}
            maxDate={maxDate}
            range
          />
        </Form.Handler>
      )

      const [startDay, endDay] = Array.from(
        document.querySelectorAll('.dnb-date-picker__input--day')
      ) as Array<HTMLInputElement>

      await userEvent.click(startDay)
      await userEvent.keyboard('{Backspace}31122024')
      await userEvent.click(endDay)
      await userEvent.keyboard('{Backspace}01022025')
      await userEvent.click(document.body)

      await waitFor(() => {
        expect(
          document.querySelector('.dnb-form-status--error')
        ).toBeInTheDocument()
        expect(
          document.querySelector('.dnb-form-status--error')
        ).toHaveTextContent(en.Field.errorSummary)
      })

      await waitFor(() => {
        expect(getMessages().at(0)).toHaveTextContent(
          en.Date.errorStartDateMinDate.replace(
            /\{date\}/,
            formatDate(minDate, options.en)
          )
        )
        expect(getMessages().at(1)).toHaveTextContent(
          en.Date.errorEndDateMaxDate.replace(
            /\{date\}/,
            formatDate(maxDate, options.en)
          )
        )
      })

      await userEvent.click(startDay)
      await userEvent.keyboard('{Backspace}01022025')
      await userEvent.click(document.body)

      await waitFor(() => {
        expect(getMessages().at(0)).toHaveTextContent(
          en.Date.errorStartDateMaxDate.replace(
            /\{date\}/,
            formatDate(maxDate, options.en)
          )
        )
        expect(getMessages().at(1)).toHaveTextContent(
          en.Date.errorEndDateMaxDate.replace(
            /\{date\}/,
            formatDate(maxDate, options.en)
          )
        )
      })

      await userEvent.click(endDay)
      await userEvent.keyboard('{Backspace}31122024')
      await userEvent.click(document.body)

      await waitFor(() => {
        expect(getMessages().at(0)).toHaveTextContent(
          en.Date.errorStartDateMaxDate.replace(
            /\{date\}/,
            formatDate(maxDate, options.en)
          )
        )
        expect(getMessages().at(1)).toHaveTextContent(
          en.Date.errorEndDateMinDate.replace(
            /\{date\}/,
            formatDate(minDate, options.en)
          )
        )
      })

      await userEvent.click(startDay)
      await userEvent.keyboard('{Backspace}31122024')
      await userEvent.click(document.body)

      await waitFor(() => {
        expect(getMessages().at(0)).toHaveTextContent(
          en.Date.errorStartDateMinDate.replace(
            /\{date\}/,
            formatDate(minDate, options.en)
          )
        )
        expect(getMessages().at(1)).toHaveTextContent(
          en.Date.errorEndDateMinDate.replace(
            /\{date\}/,
            formatDate(minDate, options.en)
          )
        )
      })
    })

    it('should not display error if a valid value is cleared/removed', async () => {
      render(<Field.Date value="2023-01-16" />)

      const [day, month, year]: Array<HTMLInputElement> = Array.from(
        document.querySelectorAll('.dnb-date-picker__input')
      )

      expect(day).toHaveValue('16')
      expect(month).toHaveValue('01')
      expect(year).toHaveValue('2023')

      const yearInput = document.querySelector(
        '.dnb-date-picker__input--year'
      ) as HTMLInputElement

      await userEvent.click(yearInput)
      await userEvent.keyboard('{Backspace>16}')
      await userEvent.click(document.body)

      expect(day).toHaveValue('dd')
      expect(month).toHaveValue('mm')
      expect(year).toHaveValue(nbYearPlaceholder)

      expect(
        document.querySelector('.dnb-form-status--error')
      ).not.toBeInTheDocument()
    })

    it('should not display error if a typed valid value is cleared/removed', async () => {
      render(<Field.Date />)

      const [day, month, year]: Array<HTMLInputElement> = Array.from(
        document.querySelectorAll('.dnb-date-picker__input')
      )

      await userEvent.click(day)
      await userEvent.keyboard('16012023')
      await userEvent.click(document.body)

      await waitFor(() => {
        expect(day).toHaveValue('16')
        expect(month).toHaveValue('01')
        expect(year).toHaveValue('2023')
        expect(
          document.querySelector('.dnb-form-status--error')
        ).not.toBeInTheDocument()
      })

      await userEvent.click(year)
      await userEvent.keyboard('{Backspace>16}')
      await userEvent.click(document.body)

      await waitFor(() => {
        expect(day).toHaveValue('dd')
        expect(month).toHaveValue('mm')
        expect(year).toHaveValue(nbYearPlaceholder)
        expect(
          document.querySelector('.dnb-form-status--error')
        ).not.toBeInTheDocument()
      })
    })

    it('should display error if a valid value is cleared/removed when required', async () => {
      render(<Field.Date value="2023-01-16" required />)

      const [day, month, year]: Array<HTMLInputElement> = Array.from(
        document.querySelectorAll('.dnb-date-picker__input')
      )

      expect(day).toHaveValue('16')
      expect(month).toHaveValue('01')
      expect(year).toHaveValue('2023')

      const yearInput = document.querySelector(
        '.dnb-date-picker__input--year'
      ) as HTMLInputElement

      await userEvent.click(yearInput)
      await userEvent.keyboard('{Backspace>16}')
      await userEvent.click(document.body)

      await waitFor(() => {
        expect(day).toHaveValue('dd')
        expect(month).toHaveValue('mm')
        expect(year).toHaveValue(nbYearPlaceholder)

        expect(
          document.querySelector('.dnb-form-status--error')
        ).toBeInTheDocument()
      })
    })

    it('should display error if date is invalid', async () => {
      render(<Field.Date />)

      const dayInput = document.querySelector(
        '.dnb-date-picker__input--day'
      ) as HTMLInputElement

      await userEvent.click(dayInput)
      await userEvent.keyboard('39192025')
      await userEvent.click(document.body)

      await waitFor(() => {
        expect(
          document.querySelector('.dnb-form-status--error')
        ).toBeInTheDocument()

        expect(
          document.querySelector('.dnb-form-status__text')
        ).toHaveTextContent(nb.Date.errorInvalidDate)
      })

      await userEvent.click(dayInput)
      await userEvent.keyboard('11122025')
      await userEvent.click(document.body)

      await waitFor(() => {
        expect(
          document.querySelector('.dnb-form-status--error')
        ).not.toBeInTheDocument()
      })
    })

    it('should clear invalid date error when all values are removed', async () => {
      render(<Field.Date />)

      const [day, month, year]: Array<HTMLInputElement> = Array.from(
        document.querySelectorAll('.dnb-date-picker__input')
      )

      await userEvent.click(day)
      await userEvent.keyboard('39192025')
      await userEvent.click(document.body)

      await waitFor(() => {
        expect(
          document.querySelector('.dnb-form-status--error')
        ).toBeInTheDocument()
        expect(
          document.querySelector('.dnb-form-status__text')
        ).toHaveTextContent(nb.Date.errorInvalidDate)
      })

      await userEvent.click(year)
      await userEvent.keyboard('{Backspace>16}')
      await userEvent.click(document.body)

      await waitFor(() => {
        expect(day).toHaveValue('dd')
        expect(month).toHaveValue('mm')
        expect(year).toHaveValue(nbYearPlaceholder)
        expect(
          document.querySelector('.dnb-form-status--error')
        ).not.toBeInTheDocument()
      })
    })

    it('should display error if start date or end date is invalid', async () => {
      render(<Field.Date range />)

      const [startDay, endDay] = Array.from(
        document.querySelectorAll('.dnb-date-picker__input--day')
      ) as Array<HTMLInputElement>

      const getMessages = () =>
        Array.from(
          document.querySelectorAll('.dnb-form-status .dnb-li')
        ) as Array<HTMLLIElement>

      // Type start date
      await userEvent.click(startDay)
      await userEvent.keyboard('39192025')
      await userEvent.click(document.body)

      await waitFor(() => {
        expect(
          document.querySelector('.dnb-form-status--error')
        ).toBeInTheDocument()

        expect(
          document.querySelector('.dnb-form-status__text')
        ).toHaveTextContent(nb.Date.errorInvalidStartDate)
      })

      // Type end date
      await userEvent.click(endDay)
      await userEvent.keyboard('39192026')
      await userEvent.click(document.body)

      await waitFor(() => {
        expect(
          document.querySelector('.dnb-form-status--error')
        ).toBeInTheDocument()
        expect(getMessages().at(0)).toHaveTextContent(
          nb.Date.errorInvalidStartDate
        )
        expect(getMessages().at(1)).toHaveTextContent(
          nb.Date.errorInvalidEndDate
        )
      })

      // Type valid start date
      await userEvent.click(startDay)
      await userEvent.keyboard('11122025')
      await userEvent.click(document.body)

      await waitFor(() => {
        expect(
          document.querySelector('.dnb-form-status--error')
        ).toBeInTheDocument()
        expect(
          document.querySelector('.dnb-form-status__text')
        ).toHaveTextContent(nb.Date.errorInvalidEndDate)
      })

      // Type valid end date
      await userEvent.click(endDay)
      await userEvent.keyboard('11122026')
      await userEvent.click(document.body)

      await waitFor(() => {
        expect(
          document.querySelector('.dnb-form-status--error')
        ).not.toBeInTheDocument()
      })
    })

    it('should display error when start date is after end date in range mode', async () => {
      render(<Field.Date value="2025-01-10|2025-01-20" range />)

      const [startDay] = Array.from(
        document.querySelectorAll('.dnb-date-picker__input--day')
      ) as Array<HTMLInputElement>

      // Change start date day to 25 (after end date of Jan 20)
      await userEvent.click(startDay)
      await userEvent.keyboard('{Backspace>2}25')
      await userEvent.click(document.body)

      await waitFor(() => {
        expect(
          document.querySelector('.dnb-form-status--error')
        ).toBeInTheDocument()
      })
      expect(
        document.querySelector('.dnb-form-status__text')
      ).toHaveTextContent(
        nb.Date.errorStartDateMaxDate.replace('{date}', '20. januar 2025')
      )

      // Fix start date back to before end date
      await userEvent.click(startDay)
      await userEvent.keyboard('{Backspace>2}15')
      await userEvent.click(document.body)

      await waitFor(() => {
        expect(
          document.querySelector('.dnb-form-status--error')
        ).not.toBeInTheDocument()
      })
    })

    it('should display error when end date is changed to be before start date in range mode', async () => {
      render(<Field.Date value="2025-01-15|2025-01-20" range />)

      const [, , , endDay] = Array.from(
        document.querySelectorAll('.dnb-date-picker__input')
      ) as Array<HTMLInputElement>

      // Change end date day to 10 (before start date of Jan 15)
      await userEvent.click(endDay)
      await userEvent.keyboard('{Backspace}10012025')
      await userEvent.click(document.body)

      await waitFor(() => {
        expect(
          document.querySelector('.dnb-form-status--error')
        ).toBeInTheDocument()
      })
      expect(
        document.querySelector('.dnb-form-status__text')
      ).toHaveTextContent(
        nb.Date.errorEndDateMinDate.replace('{date}', '15. januar 2025')
      )

      // Fix end date back to after start date
      await userEvent.click(endDay)
      await userEvent.keyboard('{Backspace}20012025')
      await userEvent.click(document.body)

      await waitFor(() => {
        expect(
          document.querySelector('.dnb-form-status--error')
        ).not.toBeInTheDocument()
      })
    })

    it('should not display range order error when only start date is set', async () => {
      render(<Field.Date value="2025-01-15|null" range />)

      const [startDay] = Array.from(
        document.querySelectorAll('.dnb-date-picker__input--day')
      ) as Array<HTMLInputElement>

      await userEvent.click(startDay)
      await userEvent.click(document.body)

      expect(
        document.querySelector('.dnb-form-status--error')
      ).not.toBeInTheDocument()
    })

    it('should not display range order error when only end date is set', async () => {
      render(<Field.Date value="null|2025-01-20" range />)

      const [, endDay] = Array.from(
        document.querySelectorAll('.dnb-date-picker__input--day')
      ) as Array<HTMLInputElement>

      await userEvent.click(endDay)
      await userEvent.click(document.body)

      expect(
        document.querySelector('.dnb-form-status--error')
      ).not.toBeInTheDocument()
    })

    it('should show required error but not range order error when both dates are cleared in range mode', async () => {
      render(<Field.Date value="2025-01-10|2025-01-20" range required />)

      const startYear = document.querySelector(
        '.dnb-date-picker__input--year'
      ) as HTMLInputElement

      // Clear both dates
      await userEvent.type(startYear, '{Backspace>16}')
      await userEvent.click(document.body)

      await waitFor(() => {
        expect(
          document.querySelector('.dnb-form-status--error')
        ).toBeInTheDocument()
      })

      expect(
        document.querySelector('.dnb-form-status--error')
      ).toHaveTextContent(nb.Date.errorRequiredRange)
    })

    it('should display error when start date is after end date and form should contain error', async () => {
      const onSubmit = vi.fn()

      render(
        <Form.Handler onSubmit={onSubmit}>
          <Field.Date path="/date" value="2025-01-10|2025-01-20" range />
          <Form.SubmitButton />
        </Form.Handler>
      )

      const [startDay] = Array.from(
        document.querySelectorAll('.dnb-date-picker__input--day')
      ) as Array<HTMLInputElement>

      // Change start date day to 25 (after end date of Jan 20)
      await userEvent.click(startDay)
      await userEvent.keyboard('{Backspace>2}25')
      await userEvent.click(document.body)

      await waitFor(() => {
        expect(
          document.querySelector('.dnb-form-status--error')
        ).toBeInTheDocument()
      })
      expect(
        document.querySelector('.dnb-form-status__text')
      ).toHaveTextContent(
        nb.Date.errorStartDateMaxDate.replace('{date}', '20. januar 2025')
      )

      // Try to submit the form - it should not succeed due to the error
      await userEvent.click(
        document.querySelector('button[type="submit"]')
      )

      expect(onSubmit).not.toHaveBeenCalled()
    })

    it('should not display error if start date or end date is removed', async () => {
      render(<Field.Date value="2023-12-07|2023-12-14" range />)

      const datePicker = document.querySelector('.dnb-date-picker')
      const endDateYear = datePicker.querySelectorAll(
        '.dnb-date-picker__input--year'
      )[1]

      expect(datePicker.classList).not.toContain(
        'dnb-date-picker__status--error'
      )
      expect(
        datePicker.querySelector('.dnb-form-status__text')
      ).not.toBeInTheDocument()

      expect(
        document.querySelector('.dnb-form-status')
      ).not.toBeInTheDocument()

      await userEvent.type(endDateYear, '{Backspace>16}')
      await userEvent.click(document.body)

      await waitFor(() => {
        expect(datePicker.classList).not.toContain(
          'dnb-date-picker__status--error'
        )
        expect(
          datePicker.querySelector('.dnb-form-status__text')
        ).not.toBeInTheDocument()

        expect(
          document.querySelector('.dnb-form-status')
        ).not.toBeInTheDocument()
      })
    })

    it('should not display error if only the start date is cleared in range mode', async () => {
      render(<Field.Date value="2023-12-07|2023-12-14" range />)

      const startYearInput = document.querySelector(
        '.dnb-date-picker__input--year'
      )

      expect(
        document.querySelector('.dnb-form-status')
      ).not.toBeInTheDocument()

      await userEvent.type(startYearInput, '{Backspace>8}')
      await userEvent.click(document.body)

      await waitFor(() => {
        expect(
          document.querySelector('.dnb-form-status')
        ).not.toBeInTheDocument()
      })
    })

    it('should not display error if only the end date is cleared in range mode', async () => {
      render(<Field.Date value="2023-12-07|2023-12-14" range />)

      const [, , , endDay, endMonth, endYear] = Array.from(
        document.querySelectorAll('.dnb-date-picker__input')
      ) as Array<HTMLInputElement>

      expect(
        document.querySelector('.dnb-form-status')
      ).not.toBeInTheDocument()

      for (const input of [endDay, endMonth, endYear]) {
        await userEvent.clear(input)
      }
      await userEvent.click(document.body)

      await waitFor(() => {
        expect(
          document.querySelector('.dnb-form-status')
        ).not.toBeInTheDocument()
      })
    })

    it('should display invalid date error message based on locale', async () => {
      render(
        <Form.Handler locale="en-GB">
          <Field.Date />
        </Form.Handler>
      )

      const dayInput = document.querySelector(
        '.dnb-date-picker__input--day'
      ) as HTMLInputElement

      await userEvent.click(dayInput)
      await userEvent.keyboard('39192025')
      await userEvent.click(document.body)

      await waitFor(() => {
        expect(
          document.querySelector('.dnb-form-status--error')
        ).toBeInTheDocument()

        expect(
          document.querySelector('.dnb-form-status__text')
        ).toHaveTextContent(en.Date.errorInvalidDate)
      })

      await userEvent.click(dayInput)
      await userEvent.keyboard('11122025')
      await userEvent.click(document.body)

      await waitFor(() => {
        expect(
          document.querySelector('.dnb-form-status--error')
        ).not.toBeInTheDocument()
      })
    })

    it('should display invalid date error message based on locale when in `range` mode', async () => {
      render(
        <Form.Handler locale="en-GB">
          <Field.Date range />
        </Form.Handler>
      )

      const [startDay, endDay] = Array.from(
        document.querySelectorAll('.dnb-date-picker__input--day')
      ) as Array<HTMLInputElement>

      const getMessages = () =>
        Array.from(
          document.querySelectorAll('.dnb-form-status .dnb-li')
        ) as Array<HTMLLIElement>

      // Type start date
      await userEvent.click(startDay)
      await userEvent.keyboard('39192025')
      await userEvent.click(document.body)

      await waitFor(() => {
        expect(
          document.querySelector('.dnb-form-status--error')
        ).toBeInTheDocument()

        expect(
          document.querySelector('.dnb-form-status__text')
        ).toHaveTextContent(en.Date.errorInvalidStartDate)
      })

      // Type end date
      await userEvent.click(endDay)
      await userEvent.keyboard('39192026')
      await userEvent.click(document.body)

      await waitFor(() => {
        expect(
          document.querySelector('.dnb-form-status--error')
        ).toBeInTheDocument()
        expect(getMessages().at(0)).toHaveTextContent(
          en.Date.errorInvalidStartDate
        )
        expect(getMessages().at(1)).toHaveTextContent(
          en.Date.errorInvalidEndDate
        )
      })

      // Type valid start date
      await userEvent.click(startDay)
      await userEvent.keyboard('11122025')
      await userEvent.click(document.body)

      await waitFor(() => {
        expect(
          document.querySelector('.dnb-form-status--error')
        ).toBeInTheDocument()
        expect(
          document.querySelector('.dnb-form-status__text')
        ).toHaveTextContent(en.Date.errorInvalidEndDate)
      })

      // Type valid end date
      await userEvent.click(endDay)
      await userEvent.keyboard('11122026')
      await userEvent.click(document.body)

      await waitFor(() => {
        expect(
          document.querySelector('.dnb-form-status--error')
        ).not.toBeInTheDocument()
      })
    })
  })

  it('should store "displayValue" in data context', async () => {
    let dataContext = null

    render(
      <Form.Handler>
        <Field.Date
          defaultValue="2023-01-10"
          path="/myValue"
          returnFormat="yyyy-dd-MM"
        />
        <DataContext.Consumer>
          {(context) => {
            dataContext = context
            return null
          }}
        </DataContext.Consumer>
      </Form.Handler>
    )

    const day = document.querySelector(
      '.dnb-date-picker__input'
    ) as HTMLInputElement

    expect(dataContext.fieldDisplayValueRef.current).toEqual({
      '/myValue': {
        type: 'field',
        value: '01.10.2023',
      },
    })

    await userEvent.click(day)
    await userEvent.keyboard('02112024')

    await waitFor(() => {
      expect(dataContext.fieldDisplayValueRef.current).toEqual({
        '/myValue': {
          type: 'field',
          value: '02.11.2024',
        },
      })
    })
  })

  it('should store "displayValue" in en-US locale', async () => {
    let dataContext = null

    render(
      <Form.Handler locale="en-US">
        <Field.Date defaultValue="2023-10-01" path="/myValue" />
        <DataContext.Consumer>
          {(context) => {
            dataContext = context
            return null
          }}
        </DataContext.Consumer>
      </Form.Handler>
    )

    const day = document.querySelector(
      '.dnb-date-picker__input'
    ) as HTMLInputElement

    expect(dataContext.fieldDisplayValueRef.current).toEqual({
      '/myValue': {
        type: 'field',
        value: '10/1/23',
      },
    })

    await userEvent.click(day)
    await userEvent.keyboard('02112024')

    await waitFor(() => {
      expect(dataContext.fieldDisplayValueRef.current).toEqual({
        '/myValue': {
          type: 'field',
          value: '2/11/24',
        },
      })
    })
  })

  describe('month prop', () => {
    it('should display the specified month when opening the picker', async () => {
      render(<Field.Date month="2024-12-01" value="2024-01-15" />)

      await userEvent.click(
        document.querySelector('button.dnb-input__submit-button__button')
      )

      const monthTitle = document.querySelector(
        '.dnb-date-picker__header__title'
      )

      expect(monthTitle).toHaveTextContent('desember 2024')
      expect(
        screen.getByLabelText('søndag 15. desember 2024')
      ).toBeInTheDocument()
    })

    it('should display the specified month in range mode', async () => {
      render(
        <Field.Date
          month="2024-06-01"
          value="2024-01-15|2024-02-20"
          range
        />
      )

      await userEvent.click(
        document.querySelector('button.dnb-input__submit-button__button')
      )

      const [firstMonth, secondMonth] = Array.from(
        document.querySelectorAll('.dnb-date-picker__header__title')
      )

      expect(firstMonth).toHaveTextContent('juni 2024')
      expect(secondMonth).toHaveTextContent('juli 2024')
    })
  })

  describe('hideLastWeek prop', () => {
    it('should hide calendar weeks from the previous/next month', async () => {
      render(<Field.Date hideLastWeek value="2024-10-15" />)

      await userEvent.click(
        document.querySelector('button.dnb-input__submit-button__button')
      )

      const calendarWeeks = document.querySelectorAll(
        '.dnb-date-picker__calendar__week'
      )

      // Check that there are fewer weeks displayed
      expect(calendarWeeks.length).toBeLessThan(6)

      // Verify the last week is not present
      expect(
        document.querySelector('.dnb-date-picker__calendar__week--last')
      ).not.toBeInTheDocument()
    })
  })

  describe('hideAdjacentMonthDates prop', () => {
    it('should hide dates from the previous and next month', async () => {
      render(
        <Field.Date
          hideAdjacentMonthDates
          month="2024-10-01"
          value="2024-10-15"
        />
      )

      await userEvent.click(
        document.querySelector('button.dnb-input__submit-button__button')
      )

      expect(
        document.querySelector('td[data-date="2024-09-30"] button')
      ).not.toBeVisible()
      expect(
        document.querySelector('td[data-date="2024-11-01"] button')
      ).not.toBeVisible()
    })
  })

  it('should parse dates in specified format', async () => {
    render(<Field.Date value="01/10/2024" dateFormat="dd/MM/yyyy" />)

    const [startDay, startMonth, startYear]: Array<HTMLInputElement> =
      Array.from(document.querySelectorAll('.dnb-date-picker__input'))

    expect(startDay).toHaveValue('01')
    expect(startMonth).toHaveValue('10')
    expect(startYear).toHaveValue('2024')

    await userEvent.click(
      document.querySelector('button.dnb-input__submit-button__button')
    )

    expect(
      screen.getByLabelText('tirsdag 1. oktober 2024')
    ).toHaveAttribute('aria-current', 'date')
  })

  it.each([false, true])(
    'should submit a typed date in the return format (required: %s)',
    async (required) => {
      const onSubmit = vi.fn()

      render(
        <Form.Handler onSubmit={onSubmit}>
          <Field.Date
            path="/value"
            dateFormat="dd/MM/yyyy"
            returnFormat="dd/MM/yyyy"
            required={required}
          />
          <Form.SubmitButton />
        </Form.Handler>
      )

      await userEvent.click(
        document.querySelector('.dnb-date-picker__input--day')
      )
      await userEvent.keyboard('29022028')
      await userEvent.click(
        document.querySelector('button[type="submit"]')
      )

      expect(onSubmit).toHaveBeenCalledWith(
        { value: '29/02/2028' },
        expect.anything()
      )
    }
  )

  it('should keep the typed date visible when the return format differs', async () => {
    const onSubmit = vi.fn()

    render(
      <Form.Handler onSubmit={onSubmit}>
        <Field.Date
          path="/value"
          dateFormat="dd/MM/yyyy"
          returnFormat="MM/dd/yyyy"
        />
        <Form.SubmitButton />
      </Form.Handler>
    )

    const [day, month, year]: Array<HTMLInputElement> = Array.from(
      document.querySelectorAll('.dnb-date-picker__input')
    )

    await userEvent.click(day)
    await userEvent.keyboard('04032028')
    await userEvent.click(document.querySelector('button[type="submit"]'))

    expect(day).toHaveValue('04')
    expect(month).toHaveValue('03')
    expect(year).toHaveValue('2028')
    expect(onSubmit).toHaveBeenCalledWith(
      { value: '03/04/2028' },
      expect.anything()
    )
  })

  it('should submit a pasted date in the return format', async () => {
    const onSubmit = vi.fn()

    render(
      <Form.Handler onSubmit={onSubmit}>
        <Field.Date
          path="/value"
          dateFormat="dd/MM/yyyy"
          returnFormat="MM/dd/yyyy"
        />
        <Form.SubmitButton />
      </Form.Handler>
    )

    const [day]: Array<HTMLInputElement> = Array.from(
      document.querySelectorAll('.dnb-date-picker__input')
    )

    const getData = vi.fn(() => '04.03.2028')

    act(() => {
      day.focus()
    })
    fireEvent.paste(day, { clipboardData: { getData } })
    await userEvent.click(document.querySelector('button[type="submit"]'))

    expect(onSubmit).toHaveBeenCalledWith(
      { value: '03/04/2028' },
      expect.anything()
    )
  })

  it.each(['type', 'paste'])(
    'should enforce the ISO minimum for a date entered by %s',
    async (method) => {
      const onSubmit = vi.fn()
      render(
        <Form.Handler locale="en-GB" onSubmit={onSubmit}>
          <Field.Date
            path="/v"
            required
            dateFormat="dd/MM/yyyy"
            returnFormat="yyyy-dd-MM"
            minDate="2028-04-01"
          />
          <Form.SubmitButton />
        </Form.Handler>
      )

      const [day, month, year] = document.querySelectorAll(
        '.dnb-date-picker__input'
      )
      await userEvent.click(day)
      if (method === 'type') {
        await userEvent.keyboard('04032028')
      } else {
        fireEvent.paste(day, {
          clipboardData: { getData: () => '04/03/2028' },
        })
      }
      await userEvent.click(
        document.querySelector('button[type="submit"]')
      )

      expect(onSubmit).not.toHaveBeenCalled()
      expect(document.querySelector('[role="alert"]')).toHaveTextContent(
        'Chosen date cannot be before 1 April 2028.'
      )
      expect(day).toHaveValue('04')
      expect(month).toHaveValue('03')
      expect(year).toHaveValue('2028')
    }
  )

  it.each([
    ['2028-04-03', undefined, new Date(2028, 3, 3)],
    [
      '2028-04-03T00:30:00Z',
      'yyyy-dd-MM',
      new Date('2028-04-03T00:30:00Z'),
    ],
  ] as const)(
    'should keep the local calendar day for %s',
    async (value, returnFormat, localDate) => {
      const onSubmit = vi.fn()
      render(
        <Form.Handler data={{ v: value }} onSubmit={onSubmit}>
          <Field.Date
            path="/v"
            required
            returnFormat={returnFormat}
            minDate={localDate}
            maxDate={localDate}
          />
          <Form.SubmitButton />
        </Form.Handler>
      )

      const [day, month] = document.querySelectorAll(
        '.dnb-date-picker__input'
      )
      expect(day).toHaveValue(String(localDate.getDate()).padStart(2, '0'))
      expect(month).toHaveValue(
        String(localDate.getMonth() + 1).padStart(2, '0')
      )
      await userEvent.click(
        document.querySelector('button[type="submit"]')
      )
      expect(onSubmit).toHaveBeenCalledWith(
        { v: value },
        expect.anything()
      )
    }
  )

  it('should submit only valid dates in the configured window', async () => {
    const onSubmit = vi.fn()
    render(
      <Form.Handler locale="en-GB" onSubmit={onSubmit}>
        <Field.Date
          path="/v"
          required
          dateFormat="dd/MM/yyyy"
          returnFormat="yyyy-dd-MM"
          minDate="2028-04-01"
          maxDate="2028-04-05"
        />
        <Form.SubmitButton />
      </Form.Handler>
    )

    const [day, month] = document.querySelectorAll(
      '.dnb-date-picker__input'
    )
    const enterAndSubmit = async (digits: string) => {
      await userEvent.click(day)
      await userEvent.keyboard(digits)
      await userEvent.click(
        document.querySelector('button[type="submit"]')
      )
    }

    await enterAndSubmit('31042028')
    expect(document.querySelector('[role="alert"]')).toBeInTheDocument()
    expect(onSubmit).not.toHaveBeenCalled()

    await enterAndSubmit('04052028')
    expect(document.querySelector('[role="alert"]')).toHaveTextContent(
      'Chosen date cannot be after 5 April 2028.'
    )
    expect(onSubmit).not.toHaveBeenCalled()

    await enterAndSubmit('05042028')
    expect(day).toHaveValue('05')
    expect(month).toHaveValue('04')
    expect(document.querySelector('[role="alert"]')).toBeNull()
    expect(onSubmit).toHaveBeenCalledWith(
      { v: '2028-05-04' },
      expect.anything()
    )
  })

  it('should keep the typed range visible when the return format differs', async () => {
    const onSubmit = vi.fn()

    render(
      <Form.Handler onSubmit={onSubmit}>
        <Field.Date
          path="/value"
          range
          dateFormat="dd/MM/yyyy"
          returnFormat="MM/dd/yyyy"
        />
        <Form.SubmitButton />
      </Form.Handler>
    )

    const [start, end] = document.querySelectorAll(
      '.dnb-date-picker__input--day'
    )

    await userEvent.click(start)
    await userEvent.keyboard('04032028')
    await userEvent.click(end)
    await userEvent.keyboard('05042028')
    await userEvent.click(document.querySelector('button[type="submit"]'))

    const inputs = Array.from(
      document.querySelectorAll<HTMLInputElement>(
        '.dnb-date-picker__input'
      )
    ).map((input) => input.value)
    expect(inputs).toEqual(['04', '03', '2028', '05', '04', '2028'])
    expect(onSubmit).toHaveBeenCalledWith(
      { value: '03/04/2028|04/05/2028' },
      expect.anything()
    )
  })

  it.each([
    ['2028-2-9', undefined, ['09', '02', '2028']],
    ['29.02.2028', 'dd/MM/yyyy', ['29', '02', '2028']],
    ['01.09.2024', undefined, ['01', '09', '2024']],
  ])(
    'should accept %s like DatePicker shows it',
    (value, dateFormat, shown) => {
      render(
        <Field.Date
          required
          value={value}
          dateFormat={dateFormat}
          validateInitially
        />
      )

      // The picker reads the value in the common formats too,
      // so the field must not ask for a date it already shows
      const inputs = Array.from(
        document.querySelectorAll<HTMLInputElement>(
          '.dnb-date-picker__input'
        )
      ).map((input) => input.value)
      expect(inputs).toEqual(shown)
      expect(document.querySelector('[role="alert"]')).toBeNull()
    }
  )

  it('should use the display format before a common format for a stored date', async () => {
    const onSubmit = vi.fn()

    render(
      <Form.Handler data={{ value: '2028-2-9' }} onSubmit={onSubmit}>
        <Field.Date
          path="/value"
          required
          dateFormat="yyyy-dd-MM"
          minDate="2028-08-01"
        />
        <Form.SubmitButton />
      </Form.Handler>
    )

    const [day, month] = document.querySelectorAll(
      '.dnb-date-picker__input'
    )
    expect(day).toHaveValue('02')
    expect(month).toHaveValue('09')
    await userEvent.click(document.querySelector('button[type="submit"]'))
    expect(onSubmit).toHaveBeenCalledWith(
      { value: '2028-2-9' },
      expect.anything()
    )
  })

  it('should check minDate for a value in a common format', () => {
    render(
      <Field.Date
        value="01.09.2024"
        minDate="2024-10-01"
        validateInitially
      />
    )

    expect(document.querySelector('[role="alert"]')).toHaveTextContent(
      nb.Date.errorMinDate.replace('{date}', '1. oktober 2024')
    )
  })

  it('should not accept a value that is not a date', () => {
    const log = spyOnEufemiaWarn()

    render(<Field.Date required value="31.02.2028" validateInitially />)

    expect(document.querySelector('[role="alert"]')).toHaveTextContent(
      nb.Date.errorRequired
    )
    expect(log).toHaveBeenCalledWith(
      expect.anything(),
      'convertStringToDate got invalid date:',
      '31.02.2028'
    )

    log.mockRestore()
  })

  it('should check the order and limits of a range in the return format', async () => {
    const onSubmit = vi.fn()

    render(
      <Form.Handler locale="en-GB" onSubmit={onSubmit}>
        <Field.Date
          path="/value"
          range
          required
          dateFormat="MM/dd/yyyy"
          returnFormat="MM/dd/yyyy"
          minDate="02/29/2028"
          maxDate="03/01/2028"
        />
        <Form.SubmitButton />
      </Form.Handler>
    )

    const [start, end] = document.querySelectorAll(
      '.dnb-date-picker__input--day'
    )
    const submit = document.querySelector('button[type="submit"]')

    // Mask order follows the locale, not the return format.
    await userEvent.click(start)
    await userEvent.keyboard('28022028')
    await userEvent.click(end)
    await userEvent.keyboard('02032028')
    await userEvent.click(submit)
    expect(document.querySelector('[role="alert"]')).toHaveTextContent(
      'Start date cannot be before 29 February 2028.'
    )
    expect(document.querySelector('[role="alert"]')).toHaveTextContent(
      'End date cannot be after 1 March 2028.'
    )
    expect(onSubmit).not.toHaveBeenCalled()

    await userEvent.click(start)
    await userEvent.keyboard('01032028')
    await userEvent.click(end)
    await userEvent.keyboard('29022028')
    await userEvent.click(submit)
    expect(document.querySelector('[role="alert"]')).toHaveTextContent(
      'End date cannot be before 1 March 2028.'
    )
    expect(onSubmit).not.toHaveBeenCalled()

    await userEvent.click(start)
    await userEvent.keyboard('29022028')
    await userEvent.click(end)
    await userEvent.keyboard('01032028')
    await userEvent.click(submit)
    expect(onSubmit).toHaveBeenCalledWith(
      { value: '02/29/2028|03/01/2028' },
      expect.anything()
    )
  })

  it('should return and submit a picked date in the return format', async () => {
    const onChange = vi.fn()
    const onSubmit = vi.fn()

    render(
      <Form.Handler onSubmit={onSubmit}>
        <Field.Date
          path="/value"
          required
          value="01/10/2024"
          dateFormat="dd/MM/yyyy"
          returnFormat="dd/MM/yyyy"
          onChange={onChange}
          showSubmitButton
        />
        <Form.SubmitButton />
      </Form.Handler>
    )

    const [startDay, startMonth, startYear]: Array<HTMLInputElement> =
      Array.from(document.querySelectorAll('.dnb-date-picker__input'))

    expect(startDay).toHaveValue('01')
    expect(startMonth).toHaveValue('10')
    expect(startYear).toHaveValue('2024')

    await userEvent.click(
      document.querySelector('button.dnb-input__submit-button__button')
    )

    expect(
      screen.getByLabelText('tirsdag 1. oktober 2024')
    ).toHaveAttribute('aria-current', 'date')

    await userEvent.click(
      screen.getByLabelText('torsdag 31. oktober 2024')
    )

    expect(onChange).toHaveBeenCalledWith('31/10/2024', expect.anything())
    expect(startDay).toHaveValue('31')
    expect(startMonth).toHaveValue('10')
    expect(startYear).toHaveValue('2024')
    expect(
      screen.getByLabelText('torsdag 31. oktober 2024')
    ).toHaveAttribute('aria-current', 'date')

    await userEvent.click(
      document.querySelector(
        '.dnb-date-picker__footer button[data-testid="submit"]'
      )
    )
    await userEvent.click(document.querySelector('button[type="submit"]'))
    expect(onSubmit).toHaveBeenCalledWith(
      { value: '31/10/2024' },
      expect.anything()
    )
  })

  it('should display input by default', () => {
    render(<Field.Date />)

    expect(
      document.querySelector('.dnb-date-picker__input__wrapper')
    ).toBeInTheDocument()
  })

  it('should be able to hide input', () => {
    render(<Field.Date showInput={false} />)

    const fields: Array<HTMLInputElement> = Array.from(
      document.querySelectorAll('.dnb-date-picker__input')
    )

    expect(fields).toHaveLength(3)
    expect(document.querySelector('.dnb-date-picker')).toHaveClass(
      'dnb-date-picker--hidden'
    )
  })

  it('should support custom mask order', () => {
    render(<Field.Date value="2024-10-26" maskOrder="mm/dd/yyyy" />)

    const [month, day, year]: Array<HTMLInputElement> = Array.from(
      document.querySelectorAll('.dnb-date-picker__input')
    )

    expect(month).toHaveValue('10')
    expect(day).toHaveValue('26')
    expect(year).toHaveValue('2024')
  })

  it('should support having the picker be open by default', () => {
    render(<Field.Date open />)

    expect(
      document.querySelector('.dnb-date-picker__calendar')
    ).toBeInTheDocument()
  })

  it('should keep locale placeholders even when maskPlaceholder is provided', () => {
    render(<Field.Date maskPlaceholder="aa/bb/cccc" />)

    const [day, month, year]: Array<HTMLInputElement> = Array.from(
      document.querySelectorAll('.dnb-date-picker__input')
    )

    expect(day.value).toBe('dd')
    expect(month.value).toBe('mm')
    expect(year.value).toBe(nbYearPlaceholder)

    const separators = Array.from(
      document.querySelectorAll('.dnb-segmented-field__delimiter')
    )
    expect(separators.map((element) => element.textContent)).toEqual([
      '/',
      '/',
    ])
  })

  it('should be able to hide navigation arrows', async () => {
    render(<Field.Date hideNavigation />)

    await userEvent.click(
      document.querySelector('button.dnb-input__submit-button__button')
    )

    expect(
      document.querySelector('.dnb-date-picker__prev')
    ).not.toBeInTheDocument()
    expect(
      document.querySelector('.dnb-date-picker__next')
    ).not.toBeInTheDocument()
  })

  it('should be able to hide week days', async () => {
    render(<Field.Date hideDays />)

    await userEvent.click(
      document.querySelector('button.dnb-input__submit-button__button')
    )

    expect(
      document.querySelector('.dnb-date-picker__labels')
    ).not.toBeInTheDocument()
  })

  it('should display cancel and reset buttons by default', async () => {
    render(<Field.Date />)

    await userEvent.click(
      document.querySelector('button.dnb-input__submit-button__button')
    )

    const [resetButton, cancelButton] = Array.from(
      document.querySelectorAll('.dnb-date-picker__footer button')
    )

    expect(resetButton).toBeInTheDocument()
    expect(resetButton).toHaveAttribute('data-testid', 'reset')

    expect(cancelButton).toBeInTheDocument()
    expect(cancelButton).toHaveAttribute('data-testid', 'cancel')
  })

  it('will reset the value and the picker on reset click', async () => {
    const onReset = vi.fn()
    let dataContext = null

    render(
      <Form.Handler>
        <Field.Date path="/date" showInput onReset={onReset} />
        <DataContext.Consumer>
          {(context) => {
            dataContext = context
            return null
          }}
        </DataContext.Consumer>
      </Form.Handler>
    )

    const dayInput = document.querySelector(
      '.dnb-date-picker__input'
    ) as HTMLInputElement
    await userEvent.click(dayInput)
    await userEvent.keyboard('01102024')

    await waitFor(() => {
      expect(dataContext.fieldDisplayValueRef.current).toEqual({
        '/date': {
          type: 'field',
          value: '01.10.2024',
        },
      })
    })

    const openButton = document.querySelector(
      'button.dnb-input__submit-button__button'
    )
    await userEvent.click(openButton)

    expect(document.querySelector('.dnb-date-picker')).toHaveClass(
      'dnb-date-picker--open'
    )

    const resetButton = document.querySelector(
      'button[data-testid="reset"]'
    )
    await userEvent.click(resetButton)

    expect(onReset).toHaveBeenCalledTimes(1)
    expect(onReset).toHaveBeenCalledWith(
      expect.objectContaining({
        date: undefined,
        isValid: false,
        startDate: undefined,
        endDate: undefined,
      })
    )

    expect(document.querySelector('.dnb-date-picker')).not.toHaveClass(
      'dnb-date-picker--open'
    )

    const [day, month, year]: Array<HTMLInputElement> = Array.from(
      document.querySelectorAll('.dnb-date-picker__input')
    )

    expect(day.value).toBe('dd')
    expect(month.value).toBe('mm')
    expect(year.value).toBe('åååå')

    await waitFor(() => {
      expect(dataContext.internalDataRef.current).toEqual({
        '/date': undefined,
      })
      expect(dataContext.fieldDisplayValueRef.current).toEqual({
        '/date': { type: 'field' },
      })
    })
  })

  it('should empty the input fields when clicking the reset button when value is undefined', async () => {
    const onReset = vi.fn()

    render(<Field.Date onReset={onReset} />)

    const [day, month, year]: Array<HTMLInputElement> = Array.from(
      document.querySelectorAll('.dnb-date-picker__input')
    )

    // Verify that the date is undefined
    expect(day.value).toBe('dd')
    expect(month.value).toBe('mm')
    expect(year.value).toBe('åååå')

    // Enter a date in the input fields
    await userEvent.type(day, '01082025')

    expect(day.value).toBe('01')
    expect(month.value).toBe('08')
    expect(year.value).toBe('2025')

    // Open the date picker and select a date
    await userEvent.click(
      document.querySelector('button.dnb-input__submit-button__button')
    )
    await userEvent.click(screen.getByLabelText('torsdag 14. august 2025'))

    // Verify that the date is correct
    expect(day.value).toBe('14')
    expect(month.value).toBe('08')
    expect(year.value).toBe('2025')

    // Clear the date by clicking the reset button
    await userEvent.click(
      document.querySelector('button[data-testid="reset"]')
    )

    expect(day.value).toBe('dd')
    expect(month.value).toBe('mm')
    expect(year.value).toBe('åååå')

    expect(onReset).toHaveBeenCalledTimes(1)
  })

  it('should have functioning reset button with range', async () => {
    render(<Field.Date value="2024-04-01|2024-05-17" range />)

    await userEvent.click(
      document.querySelector('button.dnb-input__submit-button__button')
    )

    const [
      startDay,
      startMonth,
      startYear,
      endDay,
      endMonth,
      endYear,
    ]: Array<HTMLInputElement> = Array.from(
      document.querySelectorAll('.dnb-date-picker__input')
    )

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

    expect(document.querySelector('.dnb-date-picker')).not.toHaveClass(
      'dnb-date-picker--open'
    )
  })

  it('should reset to the date from Form.Handler data when clicking the reset button', async () => {
    let dataContext = null

    render(
      <Form.Handler defaultData={{ date: '2024-10-15' }}>
        <Field.Date path="/date" />
        <DataContext.Consumer>
          {(context) => {
            dataContext = context
            return null
          }}
        </DataContext.Consumer>
      </Form.Handler>
    )

    const [day, month, year]: Array<HTMLInputElement> = Array.from(
      document.querySelectorAll('.dnb-date-picker__input')
    )

    // Open the date picker and select a new date
    await userEvent.click(
      document.querySelector('button.dnb-input__submit-button__button')
    )
    await userEvent.click(
      screen.getByLabelText('torsdag 24. oktober 2024')
    )

    expect(day.value).toBe('24')
    expect(dataContext.internalDataRef.current).toEqual({
      date: '2024-10-24',
    })

    await userEvent.click(
      document.querySelector('button[data-testid="reset"]')
    )

    // Like a defaultValue, the date the field started with comes back
    expect([day.value, month.value, year.value]).toEqual([
      '15',
      '10',
      '2024',
    ])
    expect(dataContext.internalDataRef.current).toEqual({
      date: '2024-10-15',
    })
  })

  it.each(['2024-10-12', undefined])(
    'should reset to the initial value at the new path (%s) after changing path',
    async (other) => {
      const onSubmit = vi.fn()
      const data = { date: '2024-10-15', other }
      const form = (path: string) => (
        <Form.Handler data={data} onSubmit={onSubmit}>
          <Field.Date path={path} month="2024-10-01" />
          <Form.SubmitButton />
        </Form.Handler>
      )
      const { rerender } = render(form('/date'))
      rerender(form('/other'))

      const day = document.querySelector('.dnb-date-picker__input--day')
      await userEvent.click(day)
      await userEvent.keyboard('24102024')
      expect(day).toHaveValue('24')
      await userEvent.click(
        document.querySelector('button.dnb-input__submit-button__button')
      )
      await userEvent.click(
        document.querySelector('button[data-testid="reset"]')
      )
      await userEvent.click(
        document.querySelector('button[type="submit"]')
      )

      expect(onSubmit).toHaveBeenCalledWith(data, expect.anything())
    }
  )

  it('should reset to initial value when clicking the reset button', async () => {
    render(<Field.Date value="2024-10-15" />)

    const [day, month, year]: Array<HTMLInputElement> = Array.from(
      document.querySelectorAll('.dnb-date-picker__input')
    )

    expect(day.value).toBe('15')
    expect(month.value).toBe('10')
    expect(year.value).toBe('2024')

    // Open the date picker and select a new date
    await userEvent.click(
      document.querySelector('button.dnb-input__submit-button__button')
    )
    await userEvent.click(
      screen.getByLabelText('torsdag 24. oktober 2024')
    )

    expect(day.value).toBe('24')
    expect(month.value).toBe('10')
    expect(year.value).toBe('2024')

    // Click reset button
    await userEvent.click(
      document.querySelector('button[data-testid="reset"]')
    )

    // Should reset to the initial value
    expect(day.value).toBe('15')
    expect(month.value).toBe('10')
    expect(year.value).toBe('2024')
  })

  it('should reset to initial value when clicking the reset button in range mode', async () => {
    render(<Field.Date value="2024-10-01|2024-10-31" range />)

    const [
      startDay,
      startMonth,
      startYear,
      endDay,
      endMonth,
      endYear,
    ]: Array<HTMLInputElement> = Array.from(
      document.querySelectorAll('.dnb-date-picker__input')
    )

    expect(startDay.value).toBe('01')
    expect(startMonth.value).toBe('10')
    expect(startYear.value).toBe('2024')
    expect(endDay.value).toBe('31')
    expect(endMonth.value).toBe('10')
    expect(endYear.value).toBe('2024')

    // Open the date picker and select new dates
    await userEvent.click(
      document.querySelector('button.dnb-input__submit-button__button')
    )
    await userEvent.click(
      screen.getAllByLabelText('tirsdag 15. oktober 2024')[0]
    )
    await userEvent.click(
      screen.getAllByLabelText('fredag 25. oktober 2024')[0]
    )

    expect(startDay.value).toBe('15')
    expect(endDay.value).toBe('25')

    // Click reset button
    await userEvent.click(
      document.querySelector('button[data-testid="reset"]')
    )

    // Should reset to the initial values
    expect(startDay.value).toBe('01')
    expect(startMonth.value).toBe('10')
    expect(startYear.value).toBe('2024')
    expect(endDay.value).toBe('31')
    expect(endMonth.value).toBe('10')
    expect(endYear.value).toBe('2024')
  })

  it('should show required error when reset clears to empty initial value', async () => {
    render(
      <Form.Handler>
        <Field.Date path="/date" required />
      </Form.Handler>
    )

    const [day]: Array<HTMLInputElement> = Array.from(
      document.querySelectorAll('.dnb-date-picker__input')
    )

    // Enter a date
    await userEvent.click(day)
    await userEvent.keyboard('01082025')

    expect(day.value).toBe('01')

    // Open the date picker and click reset
    await userEvent.click(
      document.querySelector('button.dnb-input__submit-button__button')
    )
    await userEvent.click(
      document.querySelector('button[data-testid="reset"]')
    )

    // Should show required error
    await waitFor(() => {
      expect(screen.getByText(nb.Date.errorRequired)).toBeInTheDocument()
    })

    // Inputs should be cleared
    expect(day.value).toBe('dd')
  })

  it('should show required error when reset clears to empty initial value in range mode', async () => {
    render(
      <Form.Handler>
        <Field.Date path="/date" required range />
      </Form.Handler>
    )

    const [startDay]: Array<HTMLInputElement> = Array.from(
      document.querySelectorAll('.dnb-date-picker__input')
    )

    // Enter dates
    await userEvent.click(startDay)
    await userEvent.keyboard('01082025')
    await userEvent.keyboard('15082025')

    // Open the date picker and click reset
    await userEvent.click(
      document.querySelector('button.dnb-input__submit-button__button')
    )
    await userEvent.click(
      document.querySelector('button[data-testid="reset"]')
    )

    // Should show required range error
    await waitFor(() => {
      expect(
        screen.getByText(nb.Date.errorRequiredRange)
      ).toBeInTheDocument()
    })

    // Inputs should be cleared
    expect(startDay.value).toBe('dd')
  })

  it('should show error when reset restores an initial value outside minDate', async () => {
    const minDate = '2024-06-01'

    render(
      <Field.Date value="2024-01-15" minDate={minDate} validateInitially />
    )

    // Initial value is before minDate, error should show due to validateInitially
    await waitFor(() => {
      expect(
        document.querySelector('.dnb-form-status__text')
      ).toHaveTextContent(
        nb.Date.errorMinDate.replace(
          /\{date\}/,
          formatDate(minDate, options.no)
        )
      )
    })
  })

  it('should show error when reset restores an initial value outside maxDate', async () => {
    const maxDate = '2024-10-31'

    render(
      <Field.Date value="2024-12-15" maxDate={maxDate} validateInitially />
    )

    // Initial value is after maxDate, error should show due to validateInitially
    await waitFor(() => {
      expect(
        document.querySelector('.dnb-form-status__text')
      ).toHaveTextContent(
        nb.Date.errorMaxDate.replace(
          /\{date\}/,
          formatDate(maxDate, options.no)
        )
      )
    })
  })

  it('should update Form data context when clicking reset', async () => {
    let dataContext = null

    render(
      <Form.Handler>
        <Field.Date path="/date" />
        <DataContext.Consumer>
          {(context) => {
            dataContext = context
            return null
          }}
        </DataContext.Consumer>
      </Form.Handler>
    )

    const [day]: Array<HTMLInputElement> = Array.from(
      document.querySelectorAll('.dnb-date-picker__input')
    )

    // Enter a date
    await userEvent.click(day)
    await userEvent.keyboard('01102024')

    expect(dataContext.internalDataRef.current).toEqual({
      date: '2024-10-01',
    })

    // Open picker and click reset
    await userEvent.click(
      document.querySelector('button.dnb-input__submit-button__button')
    )
    await userEvent.click(
      document.querySelector('button[data-testid="reset"]')
    )

    expect(dataContext.internalDataRef.current).toEqual({
      date: undefined,
    })
    expect(dataContext.fieldDisplayValueRef.current).toEqual({
      '/date': {
        type: 'field',
        value: undefined,
      },
    })
  })

  it('should update Form data context when clicking reset with initial value', async () => {
    let dataContext = null

    render(
      <Form.Handler>
        <Field.Date path="/date" value="2024-10-15" />
        <DataContext.Consumer>
          {(context) => {
            dataContext = context
            return null
          }}
        </DataContext.Consumer>
      </Form.Handler>
    )

    const [day]: Array<HTMLInputElement> = Array.from(
      document.querySelectorAll('.dnb-date-picker__input')
    )

    expect(dataContext.internalDataRef.current).toEqual({
      date: '2024-10-15',
    })

    // Change the date
    await userEvent.click(
      document.querySelector('button.dnb-input__submit-button__button')
    )
    await userEvent.click(
      screen.getByLabelText('torsdag 24. oktober 2024')
    )

    expect(dataContext.internalDataRef.current).toEqual({
      date: '2024-10-24',
    })

    // Click reset
    await userEvent.click(
      document.querySelector('button[data-testid="reset"]')
    )

    // Should reset to initial value in Form context
    expect(dataContext.internalDataRef.current).toEqual({
      date: '2024-10-15',
    })
    expect(dataContext.fieldDisplayValueRef.current).toEqual({
      '/date': {
        type: 'field',
        value: '15.10.2024',
      },
    })

    // Inputs should show initial value
    expect(day.value).toBe('15')
  })

  it('should update Form data context when clicking reset in range mode', async () => {
    let dataContext = null

    render(
      <Form.Handler>
        <Field.Date path="/date" value="2024-10-01|2024-10-31" range />
        <DataContext.Consumer>
          {(context) => {
            dataContext = context
            return null
          }}
        </DataContext.Consumer>
      </Form.Handler>
    )

    expect(dataContext.internalDataRef.current).toEqual({
      date: '2024-10-01|2024-10-31',
    })

    // Open picker and select new dates
    await userEvent.click(
      document.querySelector('button.dnb-input__submit-button__button')
    )
    await userEvent.click(
      screen.getAllByLabelText('tirsdag 15. oktober 2024')[0]
    )
    await userEvent.click(
      screen.getAllByLabelText('fredag 25. oktober 2024')[0]
    )

    expect(dataContext.internalDataRef.current).toEqual({
      date: '2024-10-15|2024-10-25',
    })

    // Click reset
    await userEvent.click(
      document.querySelector('button[data-testid="reset"]')
    )

    // Should reset to initial value in Form context
    expect(dataContext.internalDataRef.current).toEqual({
      date: '2024-10-01|2024-10-31',
    })
  })

  it('should not put the text "null" or "undefined" into range values', async () => {
    const onChange = vi.fn()
    let dataContext = null

    render(
      <Form.Handler>
        <Field.Date path="/date" range onChange={onChange} />
        <DataContext.Consumer>
          {(context) => {
            dataContext = context
            return null
          }}
        </DataContext.Consumer>
      </Form.Handler>
    )

    const now = new Date()
    const midMonth = `${now.getFullYear()}-${String(
      now.getMonth() + 1
    ).padStart(2, '0')}-15`
    const openButton = document.querySelector(
      'button.dnb-input__submit-button__button'
    )
    const [startDay]: Array<HTMLInputElement> = Array.from(
      document.querySelectorAll('.dnb-date-picker__input')
    )

    // Pick only a start date
    await userEvent.click(openButton)
    await userEvent.click(
      document.querySelector(
        `.dnb-date-picker__calendar td[data-date="${midMonth}"] button`
      )
    )

    expect(onChange).toHaveBeenLastCalledWith(
      `${midMonth}|`,
      expect.anything()
    )
    expect(dataContext.internalDataRef.current).toEqual({
      date: `${midMonth}|`,
    })
    expect(startDay).toHaveValue('15')

    // Cancel back to the empty value
    await userEvent.click(screen.getByText('Avbryt'))

    expect(onChange).toHaveBeenLastCalledWith(undefined, expect.anything())
    expect(dataContext.internalDataRef.current).toEqual({
      date: undefined,
    })

    // Type only a start date
    await userEvent.click(startDay)
    await userEvent.keyboard('01082025')

    expect(onChange).toHaveBeenLastCalledWith(
      '2025-08-01|',
      expect.anything()
    )

    // Reset without an initial value
    await userEvent.click(openButton)
    await userEvent.click(
      document.querySelector('button[data-testid="reset"]')
    )

    expect(onChange).toHaveBeenLastCalledWith(undefined, expect.anything())
    expect(dataContext.internalDataRef.current).toEqual({
      date: undefined,
    })
    expect(startDay).toHaveValue('dd')
    expect(
      onChange.mock.calls.filter(([value]) =>
        /null|undefined/.test(String(value ?? ''))
      )
    ).toEqual([])
  })

  it('should keep the start side empty in a range with only an end date', async () => {
    const onChange = vi.fn()

    render(<Field.Date range onChange={onChange} />)

    const endDay = document.querySelectorAll('.dnb-date-picker__input')[3]

    await userEvent.click(endDay)
    await userEvent.keyboard('30092024')

    expect(onChange).toHaveBeenLastCalledWith(
      '|2024-09-30',
      expect.anything()
    )
  })

  it('should not change value when clicking cancel after reset and typing', async () => {
    render(<Field.Date value="2023-01-16" showInput />)

    const [day, month, year]: Array<HTMLInputElement> = Array.from(
      document.querySelectorAll('.dnb-date-picker__input')
    )

    expect(day.value).toBe('16')
    expect(month.value).toBe('01')
    expect(year.value).toBe('2023')

    // Type a new date
    await userEvent.click(day)
    await userEvent.keyboard('12122024')

    expect(day.value).toBe('12')
    expect(month.value).toBe('12')
    expect(year.value).toBe('2024')

    // Open picker and click reset
    await userEvent.click(
      document.querySelector('button.dnb-input__submit-button__button')
    )
    await userEvent.click(
      document.querySelector('button[data-testid="reset"]')
    )

    // Should reset to the initial value
    expect(day.value).toBe('16')
    expect(month.value).toBe('01')
    expect(year.value).toBe('2023')

    // Type another date
    await userEvent.click(day)
    await userEvent.keyboard('12122025')

    expect(day.value).toBe('12')
    expect(month.value).toBe('12')
    expect(year.value).toBe('2025')

    // Open picker and click cancel — should keep the typed value
    await userEvent.click(
      document.querySelector('button.dnb-input__submit-button__button')
    )
    await userEvent.click(
      document.querySelector('button[data-testid="cancel"]')
    )

    // Should keep the typed value (2025-12-12), NOT revert to stale 2024-12-12
    expect(day.value).toBe('12')
    expect(month.value).toBe('12')
    expect(year.value).toBe('2025')
  })

  it('should keep value unchanged when cancelling without changes', async () => {
    render(<Field.Date value="2023-01-16" showInput />)

    const [day, month, year]: Array<HTMLInputElement> = Array.from(
      document.querySelectorAll('.dnb-date-picker__input')
    )

    expect(day.value).toBe('16')
    expect(month.value).toBe('01')
    expect(year.value).toBe('2023')

    // Open picker and cancel immediately
    await userEvent.click(
      document.querySelector('button.dnb-input__submit-button__button')
    )
    await userEvent.click(
      document.querySelector('button[data-testid="cancel"]')
    )

    expect(day.value).toBe('16')
    expect(month.value).toBe('01')
    expect(year.value).toBe('2023')
  })

  it('should keep typed value when cancelling after typing', async () => {
    render(<Field.Date value="2023-01-16" showInput />)

    const [day, month, year]: Array<HTMLInputElement> = Array.from(
      document.querySelectorAll('.dnb-date-picker__input')
    )

    // Type a new date
    await userEvent.click(day)
    await userEvent.keyboard('25062025')

    expect(day.value).toBe('25')
    expect(month.value).toBe('06')
    expect(year.value).toBe('2025')

    // Open picker and cancel — should keep the typed value
    await userEvent.click(
      document.querySelector('button.dnb-input__submit-button__button')
    )
    await userEvent.click(
      document.querySelector('button[data-testid="cancel"]')
    )

    // Cancel keeps the value from when the picker was opened
    expect(day.value).toBe('25')
    expect(month.value).toBe('06')
    expect(year.value).toBe('2025')
  })

  it('should revert to value at open when cancelling after submit and typing', async () => {
    render(<Field.Date value="2023-01-16" showInput showSubmitButton />)

    const [day, month, year]: Array<HTMLInputElement> = Array.from(
      document.querySelectorAll('.dnb-date-picker__input')
    )

    // Type a new date
    await userEvent.click(day)
    await userEvent.keyboard('25062025')

    // Open picker and submit
    await userEvent.click(
      document.querySelector('button.dnb-input__submit-button__button')
    )
    await userEvent.click(
      document.querySelector('button[data-testid="submit"]')
    )

    expect(day.value).toBe('25')
    expect(month.value).toBe('06')
    expect(year.value).toBe('2025')

    // Type another date
    await userEvent.click(day)
    await userEvent.keyboard('01012026')

    expect(day.value).toBe('01')
    expect(month.value).toBe('01')
    expect(year.value).toBe('2026')

    // Open picker and cancel — should keep the typed value (value at open)
    await userEvent.click(
      document.querySelector('button.dnb-input__submit-button__button')
    )
    await userEvent.click(
      document.querySelector('button[data-testid="cancel"]')
    )

    // Cancel reverts to value when picker was opened (2026-01-01)
    expect(day.value).toBe('01')
    expect(month.value).toBe('01')
    expect(year.value).toBe('2026')
  })

  it('should keep typed value when cancelling after reset with no initial value', async () => {
    render(<Field.Date showInput />)

    const [day, month, year]: Array<HTMLInputElement> = Array.from(
      document.querySelectorAll('.dnb-date-picker__input')
    )

    // Type a date
    await userEvent.click(day)
    await userEvent.keyboard('15032025')

    expect(day.value).toBe('15')
    expect(month.value).toBe('03')
    expect(year.value).toBe('2025')

    // Open picker and reset (should clear since no initial value)
    await userEvent.click(
      document.querySelector('button.dnb-input__submit-button__button')
    )
    await userEvent.click(
      document.querySelector('button[data-testid="reset"]')
    )

    expect(day.value).toBe('dd')
    expect(month.value).toBe('mm')
    expect(year.value).toBe('åååå')

    // Type another date
    await userEvent.click(day)
    await userEvent.keyboard('20102025')

    expect(day.value).toBe('20')
    expect(month.value).toBe('10')
    expect(year.value).toBe('2025')

    // Open picker and cancel — should keep the typed value
    await userEvent.click(
      document.querySelector('button.dnb-input__submit-button__button')
    )
    await userEvent.click(
      document.querySelector('button[data-testid="cancel"]')
    )

    // Cancel keeps the value from when the picker was opened
    expect(day.value).toBe('20')
    expect(month.value).toBe('10')
    expect(year.value).toBe('2025')
  })

  it('should keep typed value when cancelling after double reset', async () => {
    render(<Field.Date value="2023-01-16" showInput />)

    const [day, month, year]: Array<HTMLInputElement> = Array.from(
      document.querySelectorAll('.dnb-date-picker__input')
    )

    // Type a new date
    await userEvent.click(day)
    await userEvent.keyboard('12122024')

    // First reset
    await userEvent.click(
      document.querySelector('button.dnb-input__submit-button__button')
    )
    await userEvent.click(
      document.querySelector('button[data-testid="reset"]')
    )

    expect(day.value).toBe('16')
    expect(month.value).toBe('01')
    expect(year.value).toBe('2023')

    // Type another date
    await userEvent.click(day)
    await userEvent.keyboard('05052025')

    // Second reset
    await userEvent.click(
      document.querySelector('button.dnb-input__submit-button__button')
    )
    await userEvent.click(
      document.querySelector('button[data-testid="reset"]')
    )

    expect(day.value).toBe('16')
    expect(month.value).toBe('01')
    expect(year.value).toBe('2023')

    // Type yet another date
    await userEvent.click(day)
    await userEvent.keyboard('30112025')

    expect(day.value).toBe('30')
    expect(month.value).toBe('11')
    expect(year.value).toBe('2025')

    // Cancel — should keep the typed value
    await userEvent.click(
      document.querySelector('button.dnb-input__submit-button__button')
    )
    await userEvent.click(
      document.querySelector('button[data-testid="cancel"]')
    )

    // Cancel keeps the value from when the picker was opened
    expect(day.value).toBe('30')
    expect(month.value).toBe('11')
    expect(year.value).toBe('2025')
  })

  it('should keep typed value when cancelling after reset in range mode', async () => {
    render(<Field.Date value="2023-01-16|2023-02-20" range showInput />)

    const inputs: Array<HTMLInputElement> = Array.from(
      document.querySelectorAll('.dnb-date-picker__input')
    )
    const [startDay, startMonth, startYear, endDay, endMonth, endYear] =
      inputs

    expect(startDay.value).toBe('16')
    expect(startMonth.value).toBe('01')
    expect(startYear.value).toBe('2023')
    expect(endDay.value).toBe('20')
    expect(endMonth.value).toBe('02')
    expect(endYear.value).toBe('2023')

    // Type new start date
    await userEvent.click(startDay)
    await userEvent.keyboard('01032024')

    // Type new end date
    await userEvent.click(endDay)
    await userEvent.keyboard('15042024')

    expect(startDay.value).toBe('01')
    expect(startMonth.value).toBe('03')
    expect(startYear.value).toBe('2024')
    expect(endDay.value).toBe('15')
    expect(endMonth.value).toBe('04')
    expect(endYear.value).toBe('2024')

    // Open picker and reset
    await userEvent.click(
      document.querySelector('button.dnb-input__submit-button__button')
    )
    await userEvent.click(
      document.querySelector('button[data-testid="reset"]')
    )

    expect(startDay.value).toBe('16')
    expect(startMonth.value).toBe('01')
    expect(startYear.value).toBe('2023')
    expect(endDay.value).toBe('20')
    expect(endMonth.value).toBe('02')
    expect(endYear.value).toBe('2023')

    // Type new dates again
    await userEvent.click(startDay)
    await userEvent.keyboard('10062025')
    await userEvent.click(endDay)
    await userEvent.keyboard('20072025')

    // Open picker and cancel — should keep the typed values
    await userEvent.click(
      document.querySelector('button.dnb-input__submit-button__button')
    )
    await userEvent.click(
      document.querySelector('button[data-testid="cancel"]')
    )

    // Cancel keeps the values from when the picker was opened
    expect(startDay.value).toBe('10')
    expect(startMonth.value).toBe('06')
    expect(startYear.value).toBe('2025')
    expect(endDay.value).toBe('20')
    expect(endMonth.value).toBe('07')
    expect(endYear.value).toBe('2025')
  })

  describe('cancel without a value at open', () => {
    const now = new Date()
    const midMonth = `${now.getFullYear()}-${String(
      now.getMonth() + 1
    ).padStart(2, '0')}-15`

    const getInputValues = () =>
      Array.from(
        document.querySelectorAll<HTMLInputElement>(
          '.dnb-date-picker__input'
        )
      ).map((input) => input.value)

    const pickMidMonthAndCancel = async () => {
      await userEvent.click(
        document.querySelector('button.dnb-input__submit-button__button')
      )
      await userEvent.click(
        document.querySelector(
          `.dnb-date-picker__calendar td[data-date="${midMonth}"] button`
        )
      )

      expect(getInputValues()[0]).toBe('15')

      await userEvent.click(
        document.querySelector('button[data-testid="cancel"]')
      )
    }

    it('should empty the input fields of a picked date', async () => {
      render(<Field.Date showInput />)

      await pickMidMonthAndCancel()

      expect(getInputValues()).toEqual(['dd', 'mm', 'åååå'])
    })

    it('should empty the input fields of a picked start date in range mode', async () => {
      render(<Field.Date showInput range />)

      await pickMidMonthAndCancel()

      expect(getInputValues()).toEqual([
        'dd',
        'mm',
        'åååå',
        'dd',
        'mm',
        'åååå',
      ])
    })
  })

  it('should be able to hide and show submit, cancel and reset buttons', async () => {
    const { rerender } = render(
      <Field.Date showSubmitButton showCancelButton showResetButton />
    )

    await userEvent.click(
      document.querySelector('button.dnb-input__submit-button__button')
    )

    const [submitButton, resetButton, cancelButton] = Array.from(
      document.querySelectorAll('.dnb-date-picker__footer button')
    )

    expect(submitButton).toBeInTheDocument()
    expect(submitButton).toHaveAttribute('data-testid', 'submit')
    expect(resetButton).toBeInTheDocument()
    expect(resetButton).toHaveAttribute('data-testid', 'reset')
    expect(cancelButton).toBeInTheDocument()
    expect(cancelButton).toHaveAttribute('data-testid', 'cancel')

    rerender(
      <Field.Date
        showSubmitButton={false}
        showCancelButton={false}
        showResetButton={false}
      />
    )

    expect(submitButton).not.toBeInTheDocument()
    expect(resetButton).not.toBeInTheDocument()
    expect(cancelButton).not.toBeInTheDocument()
  })

  it('should support custom submit, cancel and reset button texts', async () => {
    render(
      <Field.Date
        showSubmitButton
        submitButtonText="Custom Submit"
        cancelButtonText="Custom Cancel"
        resetButtonText="Custom Reset"
      />
    )

    await userEvent.click(
      document.querySelector('button.dnb-input__submit-button__button')
    )

    const [submitButton, resetButton, cancelButton] = Array.from(
      document.querySelectorAll('.dnb-date-picker__footer button')
    )

    expect(submitButton).toHaveTextContent('Custom Submit')
    expect(resetButton).toHaveTextContent('Custom Reset')
    expect(cancelButton).toHaveTextContent('Custom Cancel')
  })

  it('should support linked calendars', async () => {
    render(<Field.Date value="2024-11-01|2024-12-01" range link />)

    await userEvent.click(
      document.querySelector('button.dnb-input__submit-button__button')
    )

    const [rightCalendar, leftCalendar] = Array.from(
      document.querySelectorAll('.dnb-date-picker__calendar')
    )

    const rightNext = rightCalendar.querySelector('.dnb-date-picker__next')
    const leftPrev = leftCalendar.querySelector('.dnb-date-picker__prev')

    expect(
      rightCalendar.querySelector('.dnb-date-picker__header__title')
    ).toHaveTextContent('november 2024')
    expect(
      leftCalendar.querySelector('.dnb-date-picker__header__title')
    ).toHaveTextContent('desember 2024')

    await userEvent.click(rightNext)
    await userEvent.click(rightNext)

    expect(
      rightCalendar.querySelector('.dnb-date-picker__header__title')
    ).toHaveTextContent('januar 2025')
    expect(
      leftCalendar.querySelector('.dnb-date-picker__header__title')
    ).toHaveTextContent('februar 2025')

    await userEvent.click(leftPrev)
    await userEvent.click(leftPrev)
    await userEvent.click(leftPrev)
    await userEvent.click(leftPrev)

    expect(
      rightCalendar.querySelector('.dnb-date-picker__header__title')
    ).toHaveTextContent('september 2024')
    expect(
      leftCalendar.querySelector('.dnb-date-picker__header__title')
    ).toHaveTextContent('oktober 2024')
  })

  it('should be able to define the first day of the week', async () => {
    render(<Field.Date firstDay="tuesday" />)

    await userEvent.click(
      document.querySelector('button.dnb-input__submit-button__button')
    )

    const [firstDay] = Array.from(
      document.querySelectorAll('.dnb-date-picker__labels__day')
    )

    expect(firstDay).toHaveTextContent('ti')
    expect(firstDay).toHaveAttribute('aria-label', 'tirsdag')
  })

  it('should be able to only show the month in calendar', async () => {
    render(<Field.Date onlyMonth />)

    await userEvent.click(
      document.querySelector('button.dnb-input__submit-button__button')
    )

    const calendar = document.querySelector('.dnb-date-picker__calendar')

    expect(
      calendar.querySelector('.dnb-date-picker__header--only-month-label')
    ).toBeInTheDocument()

    expect(
      calendar.querySelector('.dnb-date-picker__labels')
    ).not.toBeInTheDocument()
  })

  it('should let onKeyDown set the date as a shortcut', async () => {
    const MyForm = () => {
      const { update } = Form.useData('date-shortcut')

      return (
        <Form.Handler id="date-shortcut">
          <Field.Date
            path="/date"
            onKeyDown={(event) => {
              if (event.key === 'd') {
                event.preventDefault()
                update('/date', '2026-12-24')
              }
            }}
          />
        </Form.Handler>
      )
    }

    render(<MyForm />)

    const [day, month, year]: Array<HTMLInputElement> = Array.from(
      document.querySelectorAll('.dnb-date-picker__input')
    )

    await userEvent.click(day)
    await userEvent.keyboard('d')

    expect(day).toHaveValue('24')
    expect(month).toHaveValue('12')
    expect(year).toHaveValue('2026')
  })

  it('should support custom date shortcuts', async () => {
    render(
      <Field.Date
        range
        shortcuts={[
          {
            title: 'First of October',
            date: '2024-10-01',
          },
          {
            title: 'Second week of October',
            startDate: '2024-10-07',
            endDate: '2024-10-13',
          },
          {
            title: 'Whole month of October',
            startDate: '2024-10-01',
            endDate: '2024-10-31',
          },
        ]}
      />
    )

    await userEvent.click(
      document.querySelector('button.dnb-input__submit-button__button')
    )

    const [
      startDay,
      startMonth,
      startYear,
      endDay,
      endMonth,
      endYear,
    ]: Array<HTMLInputElement> = Array.from(
      document.querySelectorAll('.dnb-date-picker__input')
    )

    const [dayShortcut, weekShortcut, monthShortcut] = Array.from(
      document.querySelectorAll('.dnb-date-picker__addon button')
    )

    expect(startDay).toHaveValue('dd')
    expect(startMonth).toHaveValue('mm')
    expect(startYear).toHaveValue('åååå')
    expect(endDay).toHaveValue('dd')
    expect(endMonth).toHaveValue('mm')
    expect(endYear).toHaveValue('åååå')

    expect(dayShortcut).toHaveTextContent('First of October')
    expect(weekShortcut).toHaveTextContent('Second week of October')
    expect(monthShortcut).toHaveTextContent('Whole month of October')

    await userEvent.click(dayShortcut)

    expect(startDay).toHaveValue('01')
    expect(startMonth).toHaveValue('10')
    expect(startYear).toHaveValue('2024')
    expect(endDay).toHaveValue('01')
    expect(endMonth).toHaveValue('10')
    expect(endYear).toHaveValue('2024')

    await userEvent.click(weekShortcut)

    expect(startDay).toHaveValue('07')
    expect(startMonth).toHaveValue('10')
    expect(startYear).toHaveValue('2024')
    expect(endDay).toHaveValue('13')
    expect(endMonth).toHaveValue('10')
    expect(endYear).toHaveValue('2024')

    await userEvent.click(monthShortcut)

    expect(startDay).toHaveValue('01')
    expect(startMonth).toHaveValue('10')
    expect(startYear).toHaveValue('2024')
    expect(endDay).toHaveValue('31')
    expect(endMonth).toHaveValue('10')
    expect(endYear).toHaveValue('2024')
  })

  it('should support custom addon elements', async () => {
    const DateWithAddon = () => {
      const [date, setDate] = useState('2024-10-01')

      return (
        <Field.Date
          value={date}
          addonElement={
            <button id="date-addon" onClick={() => setDate('2024-10-31')}>
              Custom Date Addon
            </button>
          }
        />
      )
    }

    render(<DateWithAddon />)

    const [day, month, year]: Array<HTMLInputElement> = Array.from(
      document.querySelectorAll('.dnb-date-picker__input')
    )

    expect(day).toHaveValue('01')
    expect(month).toHaveValue('10')
    expect(year).toHaveValue('2024')

    await userEvent.click(
      document.querySelector('button.dnb-input__submit-button__button')
    )

    const addonElement = document.querySelector(
      '.dnb-date-picker__addon button'
    )

    expect(addonElement).toHaveTextContent('Custom Date Addon')
    expect(addonElement).toHaveAttribute('id', 'date-addon')
    expect(addonElement.nodeName).toBe('BUTTON')

    await userEvent.click(addonElement)

    expect(day).toHaveValue('31')
    expect(month).toHaveValue('10')
    expect(year).toHaveValue('2024')
  })

  it('should be able to disable autofocus', async () => {
    render(<Field.Date disableAutofocus />)

    const [day, month, year]: Array<HTMLInputElement> = Array.from(
      document.querySelectorAll('.dnb-date-picker__input')
    )

    await userEvent.click(
      document.querySelector('button.dnb-input__submit-button__button')
    )

    const monthTable = document.querySelector(
      '.dnb-date-picker__calendar table'
    )

    expect(monthTable).toHaveClass('dnb-no-focus')
    expect(document.activeElement).not.toBe(monthTable)

    await userEvent.keyboard('{ArrowRight>5}')

    expect(day).toHaveValue('dd')
    expect(month).toHaveValue('mm')
    expect(year).toHaveValue('åååå')
  })

  it('should support onType event', async () => {
    const onType = vi.fn()

    render(<Field.Date onType={onType} />)

    const dayInput = document.querySelector(
      '.dnb-date-picker__input'
    ) as HTMLInputElement

    await userEvent.click(dayInput)
    await userEvent.keyboard('01102024')

    await waitFor(() => {
      expect(onType).toHaveBeenCalled()
      expect(onType).toHaveBeenLastCalledWith(
        expect.objectContaining({ date: '2024-10-01' })
      )
    })
  })

  it('should support onSubmit event', async () => {
    const onSubmit = vi.fn()

    render(
      <Field.Date
        value="2024-10-31"
        showSubmitButton
        onSubmit={onSubmit}
      />
    )

    await userEvent.click(
      document.querySelector('button.dnb-input__submit-button__button')
    )

    const submitButton = document.querySelector(
      '.dnb-date-picker__footer button[data-testid="submit"]'
    )

    await userEvent.click(submitButton)

    expect(onSubmit).toHaveBeenCalledTimes(1)
    expect(onSubmit).toHaveBeenLastCalledWith(
      expect.objectContaining({ date: '2024-10-31' })
    )
  })

  it('should support onCancel event', async () => {
    const onCancel = vi.fn()

    render(<Field.Date value="2024-10-31" onCancel={onCancel} />)

    await userEvent.click(
      document.querySelector('button.dnb-input__submit-button__button')
    )

    const cancelButton = document.querySelector(
      '.dnb-date-picker__footer button[data-testid="cancel"]'
    )

    await userEvent.click(cancelButton)

    expect(onCancel).toHaveBeenCalledTimes(1)
    expect(onCancel).toHaveBeenLastCalledWith(
      expect.objectContaining({ date: '2024-10-31' })
    )
  })

  it('should support onReset event', async () => {
    const onReset = vi.fn()

    render(<Field.Date value="2024-10-31" onReset={onReset} />)

    await userEvent.click(
      document.querySelector('button.dnb-input__submit-button__button')
    )

    const resetButton = document.querySelector(
      '.dnb-date-picker__footer button[data-testid="reset"]'
    )

    await userEvent.click(resetButton)

    expect(onReset).toHaveBeenCalledTimes(1)
    expect(onReset).toHaveBeenLastCalledWith(expect.anything())
  })

  it('should support onOpen event', async () => {
    const onOpen = vi.fn()

    render(<Field.Date value="2024-10-31" onOpen={onOpen} />)

    await userEvent.click(
      document.querySelector('button.dnb-input__submit-button__button')
    )

    expect(onOpen).toHaveBeenCalledTimes(1)
    expect(onOpen).toHaveBeenLastCalledWith(
      expect.objectContaining({ date: '2024-10-31' })
    )
  })

  it('should support onClose event', async () => {
    const onClose = vi.fn()

    render(<Field.Date value="2024-10-31" onClose={onClose} />)

    await userEvent.click(
      document.querySelector('button.dnb-input__submit-button__button')
    )
    await userEvent.click(
      document.querySelector('button.dnb-input__submit-button__button')
    )
    await waitFor(() =>
      expect(
        document.querySelector('.dnb-date-picker__portal')
      ).not.toBeInTheDocument()
    )

    expect(onClose).toHaveBeenCalledTimes(1)
    expect(onClose).toHaveBeenLastCalledWith(
      expect.objectContaining({ date: '2024-10-31' })
    )
  })

  it('should support onDaysRender event', async () => {
    const onDaysRender = vi.fn()

    render(<Field.Date value="2024-10-01" onDaysRender={onDaysRender} />)

    await userEvent.click(
      document.querySelector('button.dnb-input__submit-button__button')
    )

    expect(onDaysRender).toHaveBeenCalledTimes(1)
    expect(onDaysRender.mock.calls[0][0].length).toBe(42)
    expect(onDaysRender.mock.calls[0][0][0]).toEqual(
      expect.objectContaining({
        date: expect.any(Date),
        isDisabled: null,
        isEndDate: false,
        isInactive: null,
        isLastMonth: true,
        isNextMonth: false,
        isPreview: false,
        isSelectable: true,
        isStartDate: false,
        isToday: false,
        isWithinSelection: false,
      })
    )
  })

  it('should support `skipPortal`', async () => {
    render(<Field.Date skipPortal />)

    await userEvent.click(
      document.querySelector('button.dnb-input__submit-button__button')
    )

    // dnb-date-picker__container is within dnb-date-picker__shell when portal is skipped (wrapped by Popover span)
    await waitFor(() => {
      expect(
        document.querySelector(
          '.dnb-date-picker__shell .dnb-date-picker__container'
        )
      ).toBeInTheDocument()
    })
    expect(
      document.body.querySelector('.dnb-date-picker__portal')
    ).not.toBeInTheDocument()
  })

  it('should support `yearNavigation`', async () => {
    const onChange = vi.fn()

    render(
      <Field.Date value="2025-04-16" yearNavigation onChange={onChange} />
    )

    await userEvent.click(
      document.querySelector('button.dnb-input__submit-button__button')
    )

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
    expect(onChange).toHaveBeenCalledWith('2026-04-01', expect.anything())
    expect(day).toHaveValue('01')
    expect(month).toHaveValue('04')
    expect(year).toHaveValue('2026')
    expect(screen.getByLabelText('onsdag 1. april 2026')).toHaveAttribute(
      'aria-current',
      'date'
    )
  })

  it('should support `yearNavigation` in range mode', async () => {
    const onChange = vi.fn()

    render(
      <Field.Date
        value="2025-04-16|2026-05-17"
        onChange={onChange}
        yearNavigation
        range
      />
    )

    await userEvent.click(
      document.querySelector('button.dnb-input__submit-button__button')
    )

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
      '2026-04-01|2027-05-01',
      expect.anything()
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

  it('should export `dateValidator`', async () => {
    const myOnBlurValidator = (value: string) => {
      if (value === '2025-01-01') {
        return new Error('My custom message')
      }

      if (value === '2025-01-03') {
        return [
          new Error('My custom message 1'),
          new Error('My custom message 2'),
        ]
      }

      return undefined
    }

    const onBlurValidator = (value: string, { validators }) => {
      const { dateValidator } = validators

      return [myOnBlurValidator, dateValidator]
    }

    const minDate = '2025-01-01'
    const maxDate = '2025-01-31'

    render(
      <Field.Date
        value="2025-01-02"
        minDate={minDate}
        maxDate={maxDate}
        onBlurValidator={onBlurValidator}
      />
    )

    const [day, month]: Array<HTMLInputElement> = Array.from(
      document.querySelectorAll('.dnb-date-picker__input')
    )

    // Test myOnBlurValidator
    await userEvent.click(day)
    await userEvent.keyboard('{Backspace}01')
    await userEvent.click(document.body)

    await waitFor(() => {
      expect(
        document.querySelector('.dnb-form-status--error')
      ).toBeInTheDocument()

      expect(screen.getByRole('alert')).toHaveTextContent(
        'My custom message'
      )
    })

    await userEvent.click(day)
    await userEvent.keyboard('{Backspace}03')
    await userEvent.click(document.body)

    await waitFor(() => {
      expect(
        document.querySelector('.dnb-form-status--error')
      ).toBeInTheDocument()

      const [firstMessage, secondMessage] = Array.from(
        document.querySelectorAll('.dnb-li')
      )

      expect(firstMessage).toHaveTextContent('My custom message 1')
      expect(secondMessage).toHaveTextContent('My custom message 2')
    })

    // Test date limit (min|max) validator
    await userEvent.click(month)
    await userEvent.keyboard('{Backspace}12')
    await userEvent.click(document.body)

    await waitFor(() => {
      expect(
        document.querySelector('.dnb-form-status--error')
      ).toBeInTheDocument()

      expect(
        document.querySelector('.dnb-form-status__text')
      ).toHaveTextContent(
        nb.Date.errorMaxDate.replace(
          /\{date\}/,
          formatDate(maxDate, options.no)
        )
      )
    })

    await userEvent.click(day)
    await userEvent.keyboard('{Backspace}31122024')
    await userEvent.click(document.body)

    await waitFor(() => {
      expect(
        document.querySelector('.dnb-form-status--error')
      ).toBeInTheDocument()

      expect(
        document.querySelector('.dnb-form-status__text')
      ).toHaveTextContent(
        nb.Date.errorMinDate.replace(
          /\{date\}/,
          formatDate(minDate, options.no)
        )
      )
    })

    await userEvent.click(day)
    await userEvent.keyboard('{Backspace}02012025')
    await userEvent.click(document.body)

    await waitFor(() => {
      expect(
        document.querySelector('.dnb-form-status--error')
      ).not.toBeInTheDocument()
    })

    // Test invalid date validator
    await userEvent.click(day)
    await userEvent.keyboard('99999999')
    await userEvent.click(document.body)

    await waitFor(() => {
      expect(
        document.querySelector('.dnb-form-status--error')
      ).toBeInTheDocument()
      expect(
        document.querySelector('.dnb-form-status__text')
      ).toHaveTextContent(nb.Date.errorInvalidDate)
    })

    await userEvent.click(day)
    await userEvent.keyboard('{Backspace}02012025')
    await userEvent.click(document.body)

    await waitFor(() => {
      expect(
        document.querySelector('.dnb-form-status--error')
      ).not.toBeInTheDocument()
    })
  })

  it('should disable `dateValidator` if `onBlurValidation` is set to `false`', async () => {
    const minDate = '2025-01-01'
    const maxDate = '2025-01-31'

    render(
      <Field.Date
        value="2025-01-01"
        minDate={minDate}
        maxDate={maxDate}
        onBlurValidator={false}
      />
    )

    const [dayInput, monthInput]: Array<HTMLInputElement> = Array.from(
      document.querySelectorAll('.dnb-date-picker__input')
    )

    await userEvent.click(dayInput)
    await userEvent.keyboard('{ArrowDown}')
    await userEvent.click(document.body)

    expect(
      document.querySelector('.dnb-form-status--error')
    ).not.toBeInTheDocument()

    await userEvent.click(monthInput)
    await userEvent.keyboard('{ArrowUp>2}')
    await userEvent.click(document.body)

    expect(
      document.querySelector('.dnb-form-status--error')
    ).not.toBeInTheDocument()

    await userEvent.click(dayInput)
    await userEvent.keyboard('99999999')
    await userEvent.click(document.body)

    expect(
      document.querySelector('.dnb-form-status--error')
    ).not.toBeInTheDocument()
  })

  describe('startMonth and endMonth', () => {
    it('should display correct start and end month on opening the date picker', async () => {
      render(
        <Field.Date startMonth="2024-01-01" endMonth="2024-12-31" range />
      )

      await userEvent.click(
        document.querySelector('button.dnb-input__submit-button__button')
      )

      const [startMonth, endMonth] = Array.from(
        document.querySelectorAll('.dnb-date-picker__header__title')
      )

      expect(startMonth).toHaveTextContent('januar 2024')
      expect(endMonth).toHaveTextContent('desember 2024')
    })
  })

  describe('minDate and maxDate', () => {
    it('should have functioning `minDate` and `maxDate`', async () => {
      render(
        <Field.Date
          value="2024-10-01|2024-10-31"
          minDate="2024-10-01"
          maxDate="2024-10-31"
          range
        />
      )

      await userEvent.click(
        document.querySelector('button.dnb-input__submit-button__button')
      )

      const [rightCalendar, leftCalendar] = Array.from(
        document.querySelectorAll('.dnb-date-picker__calendar')
      )

      const rightPrev = rightCalendar.querySelector(
        '.dnb-date-picker__prev'
      )
      const rightNext = rightCalendar.querySelector(
        '.dnb-date-picker__next'
      )
      const leftPrev = leftCalendar.querySelector('.dnb-date-picker__prev')
      const leftNext = leftCalendar.querySelector('.dnb-date-picker__next')

      expect(
        rightCalendar.querySelector('.dnb-date-picker__header__title')
      ).toHaveTextContent('oktober 2024')
      expect(
        leftCalendar.querySelector('.dnb-date-picker__header__title')
      ).toHaveTextContent('november 2024')

      await userEvent.click(rightPrev)

      expect(
        rightCalendar.querySelector('.dnb-date-picker__header__title')
      ).toHaveTextContent('oktober 2024')
      expect(
        leftCalendar.querySelector('.dnb-date-picker__header__title')
      ).toHaveTextContent('november 2024')

      await userEvent.click(rightNext)

      expect(
        rightCalendar.querySelector('.dnb-date-picker__header__title')
      ).toHaveTextContent('oktober 2024')
      expect(
        leftCalendar.querySelector('.dnb-date-picker__header__title')
      ).toHaveTextContent('november 2024')

      await userEvent.click(leftPrev)

      expect(
        rightCalendar.querySelector('.dnb-date-picker__header__title')
      ).toHaveTextContent('oktober 2024')
      expect(
        leftCalendar.querySelector('.dnb-date-picker__header__title')
      ).toHaveTextContent('november 2024')

      await userEvent.click(leftNext)

      expect(
        rightCalendar.querySelector('.dnb-date-picker__header__title')
      ).toHaveTextContent('oktober 2024')
      expect(
        leftCalendar.querySelector('.dnb-date-picker__header__title')
      ).toHaveTextContent('november 2024')

      expect(
        screen.getAllByLabelText('mandag 30. september 2024')[0]
      ).toHaveAttribute('disabled')
      expect(
        screen.getAllByLabelText('mandag 30. september 2024')[0]
      ).toHaveAttribute('aria-disabled', 'true')

      expect(
        screen.getAllByLabelText('fredag 1. november 2024')[0]
      ).toHaveAttribute('disabled')
      expect(
        screen.getAllByLabelText('fredag 1. november 2024')[0]
      ).toHaveAttribute('aria-disabled', 'true')
    })

    it('should support `minDate` and `maxDate` as date objects', async () => {
      render(
        <Form.Handler>
          <Wizard.Container>
            <Wizard.Step title="Step 1">
              <Field.Date
                value="2025-03-15"
                minDate={new Date('2025-03-13')}
                maxDate={new Date('2025-03-31')}
                showResetButton={false}
                showCancelButton={false}
              />
              <Wizard.Buttons />
            </Wizard.Step>
            <Wizard.Step title="Step 2">
              <Wizard.Buttons />
            </Wizard.Step>
          </Wizard.Container>
        </Form.Handler>
      )

      await userEvent.click(
        document.querySelector('button.dnb-input__submit-button__button')
      )

      // Clicking the minDate should not trigger error
      await userEvent.click(screen.getByLabelText('torsdag 13. mars 2025'))
      await userEvent.click(screen.getByText('Neste'))
      expect(
        document.querySelector('.dnb-form-status--error')
      ).not.toBeInTheDocument()

      // Clicking the maxDate should not trigger error
      await userEvent.click(screen.getByText('Tilbake'))
      await userEvent.click(
        document.querySelector('button.dnb-input__submit-button__button')
      )
      await userEvent.click(screen.getByLabelText('mandag 31. mars 2025'))
      await userEvent.click(screen.getByText('Neste'))
      expect(
        document.querySelector('.dnb-form-status--error')
      ).not.toBeInTheDocument()

      // Double check that dates before min and max date are disabled in the calendar
      await userEvent.click(screen.getByText('Tilbake'))
      await userEvent.click(
        document.querySelector('button.dnb-input__submit-button__button')
      )
      expect(
        screen.getByLabelText('onsdag 12. mars 2025')
      ).toHaveAttribute('disabled')
      expect(
        screen.getByLabelText('tirsdag 1. april 2025')
      ).toHaveAttribute('disabled')
    })

    it('should support `minDate` and `maxDate` as ISO strings', async () => {
      render(
        <Form.Handler>
          <Wizard.Container>
            <Wizard.Step title="Step 1">
              <Field.Date
                value="2025-03-15"
                minDate="2025-03-13T11:25:13.000Z"
                maxDate="2025-03-31T14:12:19.000Z"
                showResetButton={false}
                showCancelButton={false}
              />
              <Wizard.Buttons />
            </Wizard.Step>
            <Wizard.Step title="Step 2">
              <Wizard.Buttons />
            </Wizard.Step>
          </Wizard.Container>
        </Form.Handler>
      )

      await userEvent.click(
        document.querySelector('button.dnb-input__submit-button__button')
      )

      // Clicking the minDate should not trigger error
      await userEvent.click(screen.getByLabelText('torsdag 13. mars 2025'))
      await userEvent.click(screen.getByText('Neste'))
      expect(
        document.querySelector('.dnb-form-status--error')
      ).not.toBeInTheDocument()

      // Clicking the maxDate should not trigger error
      await userEvent.click(screen.getByText('Tilbake'))
      await userEvent.click(
        document.querySelector('button.dnb-input__submit-button__button')
      )
      await userEvent.click(screen.getByLabelText('mandag 31. mars 2025'))
      await userEvent.click(screen.getByText('Neste'))
      expect(
        document.querySelector('.dnb-form-status--error')
      ).not.toBeInTheDocument()

      // Double check that dates before min and max date are disabled in the calendar
      await userEvent.click(screen.getByText('Tilbake'))
      await userEvent.click(
        document.querySelector('button.dnb-input__submit-button__button')
      )
      expect(
        screen.getByLabelText('onsdag 12. mars 2025')
      ).toHaveAttribute('disabled')
      expect(
        screen.getByLabelText('tirsdag 1. april 2025')
      ).toHaveAttribute('disabled')
    })

    it('should enable the days again when `minDate` is removed', async () => {
      const { rerender } = render(
        <Field.Date value="2026-10-15" minDate="2026-10-10" />
      )

      rerender(<Field.Date value="2026-10-15" />)
      await userEvent.click(
        document.querySelector('button.dnb-input__submit-button__button')
      )

      expect(
        document.querySelector('td[data-date="2026-10-05"] button')
      ).not.toBeDisabled()
    })

    describe('validation', () => {
      it('should display error message if `value` is before `minDate`', async () => {
        const minDate = '2025-01-01'

        render(<Field.Date value={minDate} minDate={minDate} />)

        const day = document.querySelector(
          '.dnb-date-picker__input--day'
        ) as HTMLInputElement

        expect(
          document.querySelector('.dnb-form-status--error')
        ).not.toBeInTheDocument()

        await userEvent.click(day)
        await userEvent.keyboard('{Backspace>2}31122024')
        await userEvent.click(document.body)

        await waitFor(() => {
          expect(
            document.querySelector('.dnb-form-status--error')
          ).toBeInTheDocument()

          expect(
            document.querySelector('.dnb-form-status--error')
          ).toHaveTextContent(
            nb.Date.errorMinDate.replace(
              /\{date\}/,
              formatDate(minDate, options.no)
            )
          )
        })
      })

      it('should display error message if `value` is after `maxDate`', async () => {
        const maxDate = '2025-01-31'

        render(<Field.Date value={maxDate} maxDate={maxDate} />)

        const day = document.querySelector(
          '.dnb-date-picker__input--day'
        ) as HTMLInputElement

        expect(
          document.querySelector('.dnb-form-status--error')
        ).not.toBeInTheDocument()

        await userEvent.click(day)
        await userEvent.keyboard('{Backspace>2}01022025')
        await userEvent.click(document.body)

        await waitFor(() => {
          expect(
            document.querySelector('.dnb-form-status--error')
          ).toBeInTheDocument()

          expect(
            document.querySelector('.dnb-form-status--error')
          ).toHaveTextContent(
            nb.Date.errorMaxDate.replace(
              /\{date\}/,
              formatDate(maxDate, options.no)
            )
          )
        })
      })

      it('should display error message if start date is before `minDate`', async () => {
        const minDate = '2025-01-01'

        render(
          <Field.Date
            value={`${minDate}|undefined`}
            minDate={minDate}
            range
          />
        )

        const [startDay] = Array.from(
          document.querySelectorAll('.dnb-date-picker__input--day')
        ) as Array<HTMLInputElement>

        expect(
          document.querySelector('.dnb-form-status--error')
        ).not.toBeInTheDocument()

        await userEvent.click(startDay)
        await userEvent.keyboard('{Backspace>2}31122024')
        await userEvent.click(document.body)

        await waitFor(() => {
          expect(
            document.querySelector('.dnb-form-status--error')
          ).toBeInTheDocument()

          expect(
            document.querySelector('.dnb-form-status--error')
          ).toHaveTextContent(
            nb.Date.errorStartDateMinDate.replace(
              /\{date\}/,
              formatDate(minDate, options.no)
            )
          )
        })
      })

      it('should display error message if start date is after `maxDate`', async () => {
        const maxDate = '2025-01-31'

        render(
          <Field.Date
            value={`${maxDate}|undefined`}
            maxDate={maxDate}
            range
          />
        )

        const [startDay] = Array.from(
          document.querySelectorAll('.dnb-date-picker__input--day')
        ) as Array<HTMLInputElement>

        expect(
          document.querySelector('.dnb-form-status--error')
        ).not.toBeInTheDocument()

        await userEvent.click(startDay)
        await userEvent.keyboard('{Backspace>2}01022025')
        await userEvent.click(document.body)

        await waitFor(() => {
          expect(
            document.querySelector('.dnb-form-status--error')
          ).toBeInTheDocument()

          expect(
            document.querySelector('.dnb-form-status--error')
          ).toHaveTextContent(
            nb.Date.errorStartDateMaxDate.replace(
              /\{date\}/,
              formatDate(maxDate, options.no)
            )
          )
        })
      })

      it('should display error message if end date is before `minDate`', async () => {
        const minDate = '2025-01-01'

        render(
          <Field.Date
            value={`undefined|${minDate}`}
            minDate={minDate}
            range
          />
        )

        const [, endDay] = Array.from(
          document.querySelectorAll('.dnb-date-picker__input--day')
        ) as Array<HTMLInputElement>

        expect(
          document.querySelector('.dnb-form-status--error')
        ).not.toBeInTheDocument()

        await userEvent.click(endDay)
        await userEvent.keyboard('{Backspace}31122024')
        await userEvent.click(document.body)

        await waitFor(() => {
          expect(
            document.querySelector('.dnb-form-status--error')
          ).toBeInTheDocument()

          expect(
            document.querySelector('.dnb-form-status--error')
          ).toHaveTextContent(
            nb.Date.errorEndDateMinDate.replace(
              /\{date\}/,
              formatDate(minDate, options.no)
            )
          )
        })
      })

      it('should display error message if end date is after `maxDate`', async () => {
        const maxDate = '2025-01-31'

        render(
          <Field.Date
            value={`undefined|${maxDate}`}
            maxDate={maxDate}
            range
          />
        )

        const [, endDay] = Array.from(
          document.querySelectorAll('.dnb-date-picker__input--day')
        ) as Array<HTMLInputElement>

        expect(
          document.querySelector('.dnb-form-status--error')
        ).not.toBeInTheDocument()

        await userEvent.click(endDay)
        await userEvent.keyboard('{Backspace}01022025')
        await userEvent.click(document.body)

        await waitFor(() => {
          expect(
            document.querySelector('.dnb-form-status--error')
          ).toBeInTheDocument()

          expect(
            document.querySelector('.dnb-form-status--error')
          ).toHaveTextContent(
            nb.Date.errorEndDateMaxDate.replace(
              /\{date\}/,
              formatDate(maxDate, options.no)
            )
          )
        })
      })

      it('should display error messages if start date and end date is outside of `minDate` and `maxDate` in `range` mode', async () => {
        const minDate = '2025-01-01'
        const maxDate = '2025-01-31'

        const getMessages = () =>
          Array.from(
            document.querySelectorAll('.dnb-form-status .dnb-li')
          ) as Array<HTMLLIElement>

        render(
          <Field.Date
            value={`${minDate}|${maxDate}`}
            minDate={minDate}
            maxDate={maxDate}
            range
          />
        )

        const [startDay, endDay] = Array.from(
          document.querySelectorAll('.dnb-date-picker__input--day')
        ) as Array<HTMLInputElement>

        expect(
          document.querySelector('.dnb-form-status--error')
        ).not.toBeInTheDocument()

        // Focus on day inputs and select out of limit dates
        await userEvent.click(startDay)
        await userEvent.keyboard('{Backspace}3112202401022025')
        await userEvent.click(document.body)

        await waitFor(() => {
          expect(
            document.querySelector('.dnb-form-status--error')
          ).toBeInTheDocument()

          const statusText = document.querySelector(
            '.dnb-form-status__text'
          )

          expect(statusText).toHaveTextContent(nb.Field.errorSummary)

          expect(getMessages().at(0)).toHaveTextContent(
            nb.Date.errorStartDateMinDate.replace(
              /\{date\}/,
              formatDate(minDate, options.no)
            )
          )
          expect(getMessages().at(1)).toHaveTextContent(
            nb.Date.errorEndDateMaxDate.replace(
              /\{date\}/,
              formatDate(maxDate, options.no)
            )
          )
        })

        await userEvent.click(startDay)
        await userEvent.keyboard('{Backspace}01022025')
        await userEvent.click(document.body)

        await waitFor(() => {
          expect(getMessages().at(0)).toHaveTextContent(
            nb.Date.errorStartDateMaxDate.replace(
              /\{date\}/,
              formatDate(maxDate, options.no)
            )
          )
          expect(getMessages().at(1)).toHaveTextContent(
            nb.Date.errorEndDateMaxDate.replace(
              /\{date\}/,
              formatDate(maxDate, options.no)
            )
          )
        })

        await userEvent.click(endDay)
        await userEvent.keyboard('{Backspace}31122024')
        await userEvent.click(document.body)

        await waitFor(() => {
          expect(getMessages().at(0)).toHaveTextContent(
            nb.Date.errorStartDateMaxDate.replace(
              /\{date\}/,
              formatDate(maxDate, options.no)
            )
          )
          expect(getMessages().at(1)).toHaveTextContent(
            nb.Date.errorEndDateMinDate.replace(
              /\{date\}/,
              formatDate(minDate, options.no)
            )
          )
        })

        await userEvent.click(startDay)
        await userEvent.keyboard('{Backspace}31122024')
        await userEvent.click(document.body)

        await waitFor(() => {
          expect(getMessages().at(0)).toHaveTextContent(
            nb.Date.errorStartDateMinDate.replace(
              /\{date\}/,
              formatDate(minDate, options.no)
            )
          )
          expect(getMessages().at(1)).toHaveTextContent(
            nb.Date.errorEndDateMinDate.replace(
              /\{date\}/,
              formatDate(minDate, options.no)
            )
          )
        })

        await userEvent.click(startDay)
        await userEvent.keyboard('{Backspace}0101202531012025')
        await userEvent.click(document.body)

        await waitFor(() => {
          expect(
            document.querySelector('.dnb-form-status--error')
          ).not.toBeInTheDocument()
        })
      })

      it('should validate `minDate` limits based on `value` prop', async () => {
        const minDate = '2025-01-01'

        render(
          <Field.Date
            value="2024-12-31"
            minDate={minDate}
            validateInitially
          />
        )

        const day = document.querySelector(
          '.dnb-date-picker__input--day'
        ) as HTMLInputElement

        expect(
          document.querySelector('.dnb-form-status--error')
        ).toBeInTheDocument()

        expect(
          document.querySelector('.dnb-form-status--error')
        ).toHaveTextContent(
          nb.Date.errorMinDate.replace(
            /\{date\}/,
            formatDate(minDate, options.no)
          )
        )

        await userEvent.click(day)
        await userEvent.keyboard('{Backspace>2}01012025')
        await userEvent.click(document.body)

        expect(
          document.querySelector('.dnb-form-status--error')
        ).not.toBeInTheDocument()
      })

      it('should validate `maxDate` based on `value` prop', async () => {
        const maxDate = '2025-01-31'

        render(
          <Field.Date
            value="2025-02-01"
            maxDate={maxDate}
            validateInitially
          />
        )

        const day = document.querySelector(
          '.dnb-date-picker__input--day'
        ) as HTMLInputElement

        expect(
          document.querySelector('.dnb-form-status--error')
        ).toBeInTheDocument()

        expect(
          document.querySelector('.dnb-form-status--error')
        ).toHaveTextContent(
          nb.Date.errorMaxDate.replace(
            /\{date\}/,
            formatDate(maxDate, options.no)
          )
        )

        await userEvent.click(day)
        await userEvent.keyboard('{Backspace>2}31012025')
        await userEvent.click(document.body)

        expect(
          document.querySelector('.dnb-form-status--error')
        ).not.toBeInTheDocument()
      })

      it('should validate `minDate` and `maxDate` based on `value` prop in `range` mode', async () => {
        const minDate = '2025-01-01'
        const maxDate = '2025-01-31'

        render(
          <Field.Date
            value="2024-12-31|2025-02-01"
            minDate={minDate}
            maxDate={maxDate}
            validateInitially
            range
          />
        )

        const [startDay] = Array.from(
          document.querySelectorAll('.dnb-date-picker__input--day')
        ) as Array<HTMLInputElement>

        const [startDayError, endDayError] = Array.from(
          document.querySelectorAll('.dnb-li')
        ) as Array<HTMLLIElement>

        expect(
          document.querySelector('.dnb-form-status--error')
        ).toBeInTheDocument()

        expect(startDayError).toHaveTextContent(
          nb.Date.errorStartDateMinDate.replace(
            /\{date\}/,
            formatDate(minDate, options.no)
          )
        )
        expect(endDayError).toHaveTextContent(
          nb.Date.errorEndDateMaxDate.replace(
            /\{date\}/,
            formatDate(maxDate, options.no)
          )
        )

        await userEvent.click(startDay)
        await userEvent.keyboard('{Backspace}0101202531012025')
        await userEvent.click(document.body)

        expect(
          document.querySelector('.dnb-form-status--error')
        ).not.toBeInTheDocument()
      })
    })
  })

  describe('ARIA', () => {
    it('should validate with ARIA rules', async () => {
      const result = render(
        <Field.Date label="Label" required validateInitially />
      )

      expect(await axeComponent(result)).toHaveNoViolations()
    })

    it('should have aria-required', () => {
      render(<Field.Date required />)

      const input = document.querySelector('.dnb-date-picker__input')
      expect(input).toHaveAttribute('aria-required', 'true')
    })

    it('should have aria-invalid', () => {
      render(<Field.Date required validateInitially />)

      const input = document.querySelector('.dnb-date-picker__input')
      expect(input).toHaveAttribute('aria-invalid', 'true')
    })

    it('should set a data-testid on one element only', () => {
      render(<Field.Date range data-testid="my-date" />)

      expect(screen.getByTestId('my-date')).toHaveClass('dnb-date-picker')
    })
  })

  describe('error handling', () => {
    it('renders error', () => {
      render(<Field.Date error={new Error('Error message')} />)

      const element = document.querySelector('.dnb-form-status')
      expect(element).toHaveTextContent('Error message')

      const input = document.querySelector('.dnb-date-picker')
      expect(input).toHaveClass('dnb-date-picker__status--error')
    })

    it('shows error style in FieldBlock', () => {
      render(
        <FieldBlock>
          <Field.Date error={new Error('Error message')} />
        </FieldBlock>
      )

      const input = document.querySelector('.dnb-date-picker')
      expect(input).toHaveClass('dnb-date-picker__status--error')
    })

    describe('with validateInitially', () => {
      it('should show error message initially', async () => {
        render(<Field.Date required validateInitially />)
        await waitFor(() => {
          expect(
            document.querySelector('.dnb-form-status--error')
          ).toBeInTheDocument()
        })
      })
    })

    describe('with validateUnchanged', () => {
      it('should show error message when blurring without any changes', async () => {
        // Because of the invalid date
        const log = vi.spyOn(console, 'log').mockImplementation(() => {})

        render(
          <Form.Handler ajvInstance={makeAjvInstance()}>
            <Field.Date
              value="2023-12-0"
              schema={{ type: 'string', minLength: 10 }}
              validateUnchanged
            />
          </Form.Handler>
        )

        const input = document.querySelector(
          '.dnb-date-picker__input'
        ) as HTMLElement

        expect(
          document.querySelector('.dnb-form-status')
        ).not.toBeInTheDocument()

        act(() => {
          input.focus()
        })
        fireEvent.blur(input, { relatedTarget: document.body })

        await waitFor(() => {
          expect(
            document.querySelector('.dnb-form-status--error')
          ).toBeInTheDocument()
        })

        log.mockRestore()
      })
    })
  })

  describe('popover alignment', () => {
    it('should align popover to right when width is large and showInput is true', async () => {
      let capturedAlignPicker: string | undefined

      const DatePickerModule =
        await import('../../../../../components/date-picker/DatePicker')

      vi.spyOn(DatePickerModule, 'default').mockImplementation((props) => {
        capturedAlignPicker = props.alignPicker
        // Return a simple div to avoid rendering the full DatePicker
        return <div data-testid="date-picker-mock" />
      })

      render(
        <Field.Date
          label="Date"
          width="large"
          showInput
          value="2023-01-16"
        />
      )

      // Verify alignPicker is 'right' when width is large and showInput is true
      // When the change is present: alignPicker should be 'right'
      // When reverted: alignPicker should be undefined
      expect(capturedAlignPicker).toBe('right')

      vi.restoreAllMocks()
    })

    it('should align popover to right when width is stretch and showInput is true', async () => {
      let capturedAlignPicker: string | undefined

      const DatePickerModule =
        await import('../../../../../components/date-picker/DatePicker')

      vi.spyOn(DatePickerModule, 'default').mockImplementation((props) => {
        capturedAlignPicker = props.alignPicker
        // Return a simple div to avoid rendering the full DatePicker
        return <div data-testid="date-picker-mock" />
      })

      render(
        <Field.Date
          label="Date"
          width="stretch"
          showInput
          value="2023-01-16"
        />
      )

      // Verify alignPicker is 'right' when width is stretch and showInput is true
      // When the change is present: alignPicker should be 'right'
      // When reverted: alignPicker should be undefined
      expect(capturedAlignPicker).toBe('right')

      vi.restoreAllMocks()
    })

    it('should not align popover to right when width is large but showInput is false', async () => {
      let capturedAlignPicker: string | undefined

      const DatePickerModule =
        await import('../../../../../components/date-picker/DatePicker')

      vi.spyOn(DatePickerModule, 'default').mockImplementation((props) => {
        capturedAlignPicker = props.alignPicker
        // Return a simple div to avoid rendering the full DatePicker
        return <div data-testid="date-picker-mock" />
      })

      render(
        <Field.Date
          label="Date"
          width="large"
          showInput={false}
          value="2023-01-16"
        />
      )

      // Verify alignPicker is undefined when showInput is false
      expect(capturedAlignPicker).toBeUndefined()

      vi.restoreAllMocks()
    })

    it('should not align popover to right when width is small and showInput is true', async () => {
      let capturedAlignPicker: string | undefined

      const DatePickerModule =
        await import('../../../../../components/date-picker/DatePicker')

      vi.spyOn(DatePickerModule, 'default').mockImplementation((props) => {
        capturedAlignPicker = props.alignPicker
        // Return a simple div to avoid rendering the full DatePicker
        return <div data-testid="date-picker-mock" />
      })

      render(
        <Field.Date
          label="Date"
          width="small"
          showInput
          value="2023-01-16"
        />
      )

      // Verify alignPicker is undefined when width is small
      expect(capturedAlignPicker).toBeUndefined()

      vi.restoreAllMocks()
    })
  })

  describe('required', () => {
    it('should show required error when not completing the date', async () => {
      render(<Field.Date required />)

      const [startDay] = Array.from(
        document.querySelectorAll('.dnb-date-picker__input--day')
      ) as Array<HTMLInputElement>

      await userEvent.click(startDay)
      await userEvent.keyboard('0101202')
      await userEvent.click(document.body)

      await waitFor(() => {
        expect(
          document.querySelector('.dnb-form-status--error')
        ).toBeInTheDocument()
        expect(
          document.querySelector('.dnb-form-status__text')
        ).toHaveTextContent(nb.Date.errorRequired)
      })
    })

    it('should show required error when not completing the date in range mode', async () => {
      render(<Field.Date range required />)

      const [startDay, endDay] = Array.from(
        document.querySelectorAll('.dnb-date-picker__input--day')
      ) as Array<HTMLInputElement>

      await userEvent.click(startDay)
      await userEvent.keyboard('01012025')
      await userEvent.click(endDay)
      await userEvent.keyboard('0202202')
      await userEvent.click(document.body)

      expect(
        document.querySelector('.dnb-form-status--error')
      ).toBeInTheDocument()
      expect(
        document.querySelector('.dnb-form-status__text')
      ).toHaveTextContent(nb.Date.errorRequiredRange)
    })

    it('should not show required error when moving to next input when in range mode', async () => {
      render(<Field.Date range required />)

      const [startDay, endDay] = Array.from(
        document.querySelectorAll('.dnb-date-picker__input--day')
      ) as Array<HTMLInputElement>

      // Type a complete start date
      await userEvent.click(startDay)
      await userEvent.keyboard('01012025')
      // Moving away from the range picker triggers blur validation.
      // Since the end date is still empty, the required-range error appears.
      await userEvent.click(document.body)

      await waitFor(() => {
        expect(
          document.querySelector('.dnb-form-status--error')
        ).toBeInTheDocument()
        expect(
          document.querySelector('.dnb-form-status__text')
        ).toHaveTextContent(nb.Date.errorRequiredRange)
      })

      // Type a complete end date and blur
      await userEvent.click(endDay)
      await userEvent.keyboard('02022025')
      await userEvent.click(document.body)

      // Both dates are now complete — error should clear
      await waitFor(() => {
        expect(
          document.querySelector('.dnb-form-status--error')
        ).not.toBeInTheDocument()
      })
    })

    it('should display required if start date or end date is removed when required', async () => {
      render(<Field.Date value="2023-12-07|2023-12-14" range required />)

      const datePicker = document.querySelector('.dnb-date-picker')
      const endDateYear = datePicker.querySelectorAll(
        '.dnb-date-picker__input--year'
      )[1]

      expect(datePicker.classList).not.toContain(
        'dnb-date-picker__status--error'
      )
      expect(
        datePicker.querySelector('.dnb-form-status__text')
      ).not.toBeInTheDocument()

      expect(
        document.querySelector('.dnb-form-status')
      ).not.toBeInTheDocument()

      await userEvent.type(endDateYear, '{Backspace>16}')
      await userEvent.click(document.body)

      await waitFor(() => {
        expect(
          document.querySelector('.dnb-form-status')
        ).toBeInTheDocument()

        expect(
          document.querySelector('.dnb-form-status__text')
        ).toHaveTextContent(nb.Date.errorRequiredRange)
      })
    })
  })

  it('should validate continuously when validateContinuously is enabled', async () => {
    render(<Field.Date validateContinuously />)

    const dayInput = document.querySelector(
      '.dnb-date-picker__input--day'
    ) as HTMLInputElement

    // Type invalid date - error should appear during typing
    await userEvent.click(dayInput)
    await userEvent.keyboard('39192025')

    await waitFor(() => {
      expect(
        document.querySelector('.dnb-form-status--error')
      ).toBeInTheDocument()
      expect(document.querySelector('[role="alert"]')).toHaveTextContent(
        nb.Date.errorInvalidDate
      )
    })

    // Fix the date - error should disappear during typing
    await userEvent.click(dayInput)
    await userEvent.keyboard('11122025')

    await waitFor(() => {
      expect(
        document.querySelector('.dnb-form-status--error')
      ).not.toBeInTheDocument()
    })

    // Type invalid date again - error should appear again
    await userEvent.click(dayInput)
    await userEvent.keyboard('99999999')

    await waitFor(() => {
      expect(
        document.querySelector('.dnb-form-status--error')
      ).toBeInTheDocument()
      expect(document.querySelector('[role="alert"]')).toHaveTextContent(
        nb.Date.errorInvalidDate
      )
    })
  })

  it('should call onStatusChange when validateContinuously reveals validation errors', async () => {
    const onStatusChange = vi.fn()

    render(
      <Field.Date
        onStatusChange={onStatusChange}
        validateContinuously
        required
      />
    )

    const dayInput = document.querySelector(
      '.dnb-date-picker__input--day'
    ) as HTMLInputElement

    // Type invalid date
    await userEvent.click(dayInput)
    await userEvent.keyboard('39192025')

    await waitFor(() => {
      expect(onStatusChange).toHaveBeenCalled()
      expect(onStatusChange).toHaveBeenLastCalledWith(
        expect.objectContaining({
          error: expect.anything(),
        })
      )
    })

    // Clear mock to track new calls
    onStatusChange.mockClear()

    // Type valid date
    await userEvent.click(dayInput)
    await userEvent.keyboard('11122025')

    await waitFor(() => {
      expect(onStatusChange).toHaveBeenCalled()
      expect(onStatusChange).toHaveBeenLastCalledWith({
        info: undefined,
        warning: undefined,
        error: undefined,
      })
    })
  })

  it('should call onStatusChange when error prop changes without validateContinuously', async () => {
    const onStatusChange = vi.fn()
    const error1 = new Error('Error 1')
    const error2 = new Error('Error 2')

    const { rerender } = render(
      <Field.Date onStatusChange={onStatusChange} error={undefined} />
    )

    // Initially no error should be called
    await waitFor(() => {
      expect(onStatusChange).toHaveBeenCalledTimes(0)
    })

    // Set error prop
    rerender(<Field.Date onStatusChange={onStatusChange} error={error1} />)

    // Wait for onStatusChange to be called with error
    await waitFor(() => {
      expect(onStatusChange).toHaveBeenCalledTimes(1)
      expect(onStatusChange).toHaveBeenLastCalledWith({
        info: undefined,
        warning: undefined,
        error: error1,
      })
    })

    // Change to different error
    rerender(<Field.Date onStatusChange={onStatusChange} error={error2} />)

    await waitFor(() => {
      expect(onStatusChange).toHaveBeenCalledTimes(2)
      expect(onStatusChange).toHaveBeenLastCalledWith({
        info: undefined,
        warning: undefined,
        error: error2,
      })
    })

    // Clear error
    rerender(
      <Field.Date onStatusChange={onStatusChange} error={undefined} />
    )

    await waitFor(() => {
      expect(onStatusChange).toHaveBeenCalledTimes(3)
      expect(onStatusChange).toHaveBeenLastCalledWith({
        info: undefined,
        warning: undefined,
        error: undefined,
      })
    })
  })

  it('should forward triggerProps to DatePicker trigger button', () => {
    render(
      <Field.Date
        triggerProps={{ variant: 'tertiary', text: 'Pick a date' }}
      />
    )

    const button = document.querySelector(
      '.dnb-date-picker button.dnb-button'
    ) as HTMLButtonElement
    expect(button.classList).toContain('dnb-button--tertiary')
    expect(button.textContent).toContain('Pick a date')
  })
})
