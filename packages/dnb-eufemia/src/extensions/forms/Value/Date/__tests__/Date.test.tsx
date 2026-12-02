import { screen, render } from '@testing-library/react'
import { Value, Form } from '../../..'
import { Provider } from '../../../../../shared'

describe('Value.Date', () => {
  describe('props', () => {
    it('renders value', () => {
      render(<Value.Date value="2023-01-16" />)
      expect(
        document.querySelector('.dnb-forms-value-block__content')
          .textContent
      ).toBe('16. januar 2023')
    })

    it('renders without value', () => {
      expect(() => render(<Value.Date />)).not.toThrow()

      render(<Value.Date />)
      expect(document.body.textContent).toBe('')
    })

    it('renders label when showEmpty is true', () => {
      const { rerender } = render(
        <Value.Date label="Date label" showEmpty />
      )
      expect(document.querySelector('.dnb-form-label')).toHaveTextContent(
        'Date label'
      )

      rerender(<Value.Date label="Date label" />)
      expect(document.querySelector('.dnb-form-label')).toBeNull()
    })

    it('renders value and label', () => {
      render(<Value.Date label="Label" value="2023-01-16" />)
      expect(
        document.querySelector('.dnb-forms-value-block__content')
      ).toHaveTextContent('16. januar 2023')
      expect(document.querySelector('.dnb-form-label')).toHaveTextContent(
        'Label'
      )
    })

    it('renders placeholder', () => {
      render(<Value.Date placeholder="Enter some number" />)
      expect(screen.getByText('Enter some number')).toBeInTheDocument()
    })

    it('renders gets value based on path', () => {
      render(
        <Form.Handler data={{ myDate: '2023-01-16' }}>
          <Value.Date path="/myDate" />
        </Form.Handler>
      )

      expect(
        document.querySelector('.dnb-forms-value-block__content')
      ).toHaveTextContent('16. januar 2023')
    })

    it('formats with variant="short"', () => {
      render(<Value.Date value="2023-01-16" variant="short" />)

      expect(
        document.querySelector('.dnb-forms-value-block__content')
      ).toHaveTextContent('16. jan. 2023')
    })

    it('formats with variant="numeric"', () => {
      render(<Value.Date value="2024-09-01" variant="numeric" />)

      expect(
        document.querySelector('.dnb-forms-value-block__content')
      ).toHaveTextContent('01.09.2024')
    })

    it('should fall back to "toLocaleString" if "Intl" is not available', () => {
      const intlBackup = globalThis.Intl
      delete globalThis.Intl

      render(<Value.Date value="2023-01-16" />)

      expect(
        document.querySelector('.dnb-forms-value-block__content')
      ).toHaveTextContent('16. januar 2023')
      expect(window.Intl).toBeUndefined()

      globalThis.Intl = intlBackup
    })

    it('should support date range values', () => {
      const { rerender } = render(
        <Value.Date value="2024-09-01|2024-09-30" variant="numeric" />
      )

      const valueBlock = document.querySelector(
        '.dnb-forms-value-block__content'
      )

      expect(valueBlock).toHaveTextContent('01.09.2024–30.09.2024')

      rerender(
        <Value.Date value="2024-09-01|2024-09-30" variant="short" />
      )

      expect(valueBlock).toHaveTextContent('1.–30. sep. 2024')

      rerender(<Value.Date value="2024-09-01|2024-09-30" variant="long" />)

      expect(valueBlock).toHaveTextContent('1.–30. september 2024')
    })

    it('should show the date that is set when a range has only one date', () => {
      const getContent = () =>
        document.querySelector('.dnb-forms-value-block__content')
          .textContent

      const { rerender } = render(<Value.Date value="2024-09-01|" />)

      expect(getContent()).toBe('1. september 2024')

      rerender(<Value.Date value="|2024-09-30" />)

      expect(getContent()).toBe('30. september 2024')

      rerender(<Value.Date value="2024-09-01|null" variant="numeric" />)

      expect(getContent()).toBe('01.09.2024')

      rerender(<Value.Date value="2024-09-01|undefined" />)

      expect(getContent()).toBe('1. september 2024')
    })

    it('shows a value that is not a date as given', () => {
      const getContent = () =>
        document.querySelector('.dnb-forms-value-block__content')
          .textContent

      const { rerender } = render(<Value.Date value="31/02/2028" />)

      expect(getContent()).toBe('31/02/2028')

      rerender(<Value.Date value="12/31/2028" variant="numeric" />)

      expect(getContent()).toBe('12/31/2028')

      rerender(<Value.Date value="not a date" />)

      expect(getContent()).toBe('not a date')

      rerender(<Value.Date value="2024-09-01|not a date" />)

      expect(getContent()).toBe('2024-09-01|not a date')

      rerender(<Value.Date value="not a date|" />)

      expect(getContent()).toBe('not a date|')
    })

    it('renders without value when a range has no dates', () => {
      const { rerender } = render(
        <Value.Date value="undefined|undefined" />
      )

      expect(document.body.textContent).toBe('')

      rerender(<Value.Date value="null|null" />)

      expect(document.body.textContent).toBe('')

      rerender(<Value.Date value="|" />)

      expect(document.body.textContent).toBe('')
    })

    describe('formats with different locale', () => {
      it('given as prop', () => {
        render(<Value.Date value="2023-01-16" locale="en-GB" />)

        expect(
          document.querySelector('.dnb-forms-value-block__content')
        ).toHaveTextContent('16 January 2023')
      })

      it('formats with variant="short"', () => {
        render(
          <Value.Date value="2023-01-16" variant="short" locale="en-GB" />
        )

        expect(
          document.querySelector('.dnb-forms-value-block__content')
        ).toHaveTextContent('16 Jan 2023')
      })

      it('given by the Form.Handler context', () => {
        render(
          <Form.Handler locale="en-GB">
            <Value.Date value="2023-01-16" />
          </Form.Handler>
        )

        expect(
          document.querySelector('.dnb-forms-value-block__content')
        ).toHaveTextContent('16 January 2023')
      })

      it('given by the shared context', () => {
        render(
          <Provider locale="en-GB">
            <Value.Date value="2023-01-16" />
          </Provider>
        )

        expect(
          document.querySelector('.dnb-forms-value-block__content')
        ).toHaveTextContent('16 January 2023')
      })
    })

    describe('dateFormat', () => {
      it('formats with custom dateFormat dd/MM/yyyy', () => {
        render(<Value.Date value="2023-01-16" dateFormat="dd/MM/yyyy" />)

        expect(
          document.querySelector('.dnb-forms-value-block__content')
        ).toHaveTextContent('16/01/2023')
      })

      it('formats with custom dateFormat MM/dd/yyyy', () => {
        render(<Value.Date value="2023-01-16" dateFormat="MM/dd/yyyy" />)

        expect(
          document.querySelector('.dnb-forms-value-block__content')
        ).toHaveTextContent('01/16/2023')
      })

      it('formats with custom dateFormat yyyy-MM-dd', () => {
        render(<Value.Date value="2023-01-16" dateFormat="yyyy-MM-dd" />)

        // yyyy-MM-dd is the DEFAULT_DATE_FORMAT, so custom formatting is not applied
        // It falls back to the default locale formatting
        expect(
          document.querySelector('.dnb-forms-value-block__content')
        ).toHaveTextContent('16. januar 2023')
      })

      it('formats with custom dateFormat dd-MM-yyyy', () => {
        render(<Value.Date value="2023-01-16" dateFormat="dd-MM-yyyy" />)

        expect(
          document.querySelector('.dnb-forms-value-block__content')
        ).toHaveTextContent('16-01-2023')
      })

      it('formats with custom dateFormat d/M/yyyy (single digits)', () => {
        render(<Value.Date value="2023-01-16" dateFormat="d/M/yyyy" />)

        expect(
          document.querySelector('.dnb-forms-value-block__content')
        ).toHaveTextContent('16/1/2023')
      })

      it('formats with custom dateFormat dd/MM/yy (two digit year)', () => {
        const { rerender } = render(
          <Value.Date value="2023-01-16" dateFormat="dd/MM/yy" />
        )

        expect(
          document.querySelector('.dnb-forms-value-block__content')
        ).toHaveTextContent('16/01/23')

        // A value in the date format is written back the same way
        rerender(<Value.Date value="16/01/23" dateFormat="dd/MM/yy" />)

        expect(
          document.querySelector('.dnb-forms-value-block__content')
        ).toHaveTextContent('16/01/23')
      })

      it('reads a value in a common format, like DatePicker', () => {
        // DatePicker reads its date in the date format first,
        // then in dd.MM.yyyy, dd/MM/yyyy and yyyy-MM-dd
        render(<Value.Date value="01.09.2024" dateFormat="dd/MM/yyyy" />)

        expect(
          document.querySelector('.dnb-forms-value-block__content')
        ).toHaveTextContent('01/09/2024')
      })

      it('keeps spaces that are part of the date format', () => {
        render(
          <Value.Date value=" 01/02/2024 " dateFormat=" MM/dd/yyyy " />
        )

        expect(
          document.querySelector('.dnb-forms-value-block__content')
            .textContent
        ).toBe(' 01/02/2024 ')
      })

      it('reads lowercase mm in the date format as month', () => {
        render(<Value.Date value="2024-09-01" dateFormat="dd/mm/yyyy" />)

        expect(
          document.querySelector('.dnb-forms-value-block__content')
        ).toHaveTextContent('01/09/2024')
      })

      it('shows the value as given when the date format is not supported', () => {
        render(<Value.Date value="2024-09-01" dateFormat="DD/MM/YYYY" />)

        expect(
          document.querySelector('.dnb-forms-value-block__content')
        ).toHaveTextContent('2024-09-01')
      })

      describe('in a time zone west of UTC', () => {
        // Test files run in worker threads, where changing process.env.TZ
        // has no effect. So make local time eight hours behind UTC. date-fns
        // both reads and writes local time, so mock the getters and setters.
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

        it('keeps a date-only value on the same calendar day', () => {
          render(<Value.Date value="2028-02-29" dateFormat="dd/MM/yyyy" />)

          expect(
            document.querySelector('.dnb-forms-value-block__content')
          ).toHaveTextContent('29/02/2028')
        })

        it('keeps a value in a common format on the same calendar day', () => {
          // Read with date-fns parse, which also sets local time
          render(<Value.Date value="29.02.2028" dateFormat="dd/MM/yyyy" />)

          expect(
            document.querySelector('.dnb-forms-value-block__content')
          ).toHaveTextContent('29/02/2028')
        })

        it('shows a timestamp on its local calendar day', () => {
          render(
            <Value.Date
              value="2028-02-29T00:30:00Z"
              dateFormat="dd/MM/yyyy"
            />
          )

          expect(
            document.querySelector('.dnb-forms-value-block__content')
          ).toHaveTextContent('28/02/2028')
        })
      })

      it('formats a Date object with custom dateFormat', () => {
        render(
          <Value.Date
            value={new Date(2028, 1, 29) as unknown as string}
            dateFormat="dd/MM/yyyy"
          />
        )

        expect(
          document.querySelector('.dnb-forms-value-block__content')
        ).toHaveTextContent('29/02/2028')
      })

      it.each([
        ['2024/02/01', '01.02.2024'],
        ['Feb 1, 2024', '01.02.2024'],
        ['01.02.2024', '01.02.2024'],
        [' 01.02.2024 ', '01.02.2024'],
        ['2024-02-01', '01.02.2024'],
        ['2028-02-30', '2028-02-30'],
        [' 2028-02-30 ', ' 2028-02-30 '],
      ])(
        'formats the value %s, also when it is not in the dateFormat',
        (value, expected) => {
          render(<Value.Date value={value} dateFormat="dd.MM.yyyy" />)

          expect(
            document.querySelector('.dnb-forms-value-block__content')
              .textContent
          ).toBe(expected)
        }
      )

      it('formats a value from a Field.Date returnFormat', () => {
        render(
          <Form.Handler defaultData={{ date: '2024/02/01' }}>
            <Value.Date path="/date" dateFormat="dd.MM.yyyy" />
          </Form.Handler>
        )

        expect(
          document.querySelector('.dnb-forms-value-block__content')
        ).toHaveTextContent('01.02.2024')
      })

      it('handles invalid date gracefully', () => {
        render(<Value.Date value="invalid-date" dateFormat="dd/MM/yyyy" />)

        expect(
          document.querySelector('.dnb-forms-value-block__content')
        ).toHaveTextContent('invalid-date')
      })

      it('handles empty value with dateFormat', () => {
        render(<Value.Date value="" dateFormat="dd/MM/yyyy" />)

        expect(document.body.textContent).toBe('')
      })

      it('handles null value with dateFormat', () => {
        render(<Value.Date value={null} dateFormat="dd/MM/yyyy" />)

        expect(document.body.textContent).toBe('')
      })

      it('handles undefined value with dateFormat', () => {
        render(<Value.Date value={undefined} dateFormat="dd/MM/yyyy" />)

        expect(document.body.textContent).toBe('')
      })

      it('formats with custom dateFormat and range values', () => {
        render(
          <Value.Date
            value="2024-09-01|2024-09-30"
            dateFormat="dd/MM/yyyy"
          />
        )

        // Range values fall back to default formatting, not custom dateFormat
        expect(
          document.querySelector('.dnb-forms-value-block__content')
        ).toHaveTextContent('1.–30. september 2024')
      })

      it('formats with custom dateFormat and different locale', () => {
        render(
          <Value.Date
            value="2023-01-16"
            dateFormat="dd/MM/yyyy"
            locale="en-GB"
          />
        )

        expect(
          document.querySelector('.dnb-forms-value-block__content')
        ).toHaveTextContent('16/01/2023')
      })

      it('formats with custom dateFormat and Form.Handler locale', () => {
        render(
          <Form.Handler locale="en-GB">
            <Value.Date value="2023-01-16" dateFormat="dd/MM/yyyy" />
          </Form.Handler>
        )

        expect(
          document.querySelector('.dnb-forms-value-block__content')
        ).toHaveTextContent('16/01/2023')
      })

      it('formats with custom dateFormat and shared context locale', () => {
        render(
          <Provider locale="en-GB">
            <Value.Date value="2023-01-16" dateFormat="dd/MM/yyyy" />
          </Provider>
        )

        expect(
          document.querySelector('.dnb-forms-value-block__content')
        ).toHaveTextContent('16/01/2023')
      })

      it('formats with custom dateFormat and label', () => {
        render(
          <Value.Date
            value="2023-01-16"
            dateFormat="dd/MM/yyyy"
            label="Custom Date"
          />
        )

        expect(
          document.querySelector('.dnb-forms-value-block__content')
        ).toHaveTextContent('16/01/2023')
        expect(
          document.querySelector('.dnb-form-label')
        ).toHaveTextContent('Custom Date')
      })

      it('formats with custom dateFormat and placeholder', () => {
        render(
          <Value.Date
            value=""
            dateFormat="dd/MM/yyyy"
            placeholder="No date selected"
          />
        )

        expect(screen.getByText('No date selected')).toBeInTheDocument()
      })

      it('formats with custom dateFormat and showEmpty', () => {
        render(
          <Value.Date
            value=""
            dateFormat="dd/MM/yyyy"
            label="Date Label"
            showEmpty
          />
        )

        expect(
          document.querySelector('.dnb-form-label')
        ).toHaveTextContent('Date Label')
        expect(document.body.textContent).toBe('Date Label')
      })

      it('formats with custom dateFormat and gets value from path', () => {
        render(
          <Form.Handler data={{ myDate: '2023-01-16' }}>
            <Value.Date path="/myDate" dateFormat="dd/MM/yyyy" />
          </Form.Handler>
        )

        expect(
          document.querySelector('.dnb-forms-value-block__content')
        ).toHaveTextContent('16/01/2023')
      })

      it('formats with custom dateFormat and variant (dateFormat takes precedence)', () => {
        render(
          <Value.Date
            value="2023-01-16"
            dateFormat="dd/MM/yyyy"
            variant="short"
          />
        )

        // dateFormat should take precedence over variant
        expect(
          document.querySelector('.dnb-forms-value-block__content')
        ).toHaveTextContent('16/01/2023')
      })

      it('formats with complex custom dateFormat', () => {
        render(
          <Value.Date value="2023-01-16" dateFormat="dd-MM-yyyy (EEEE)" />
        )

        // Like the DatePicker returnFormat, date-fns writes names in English
        expect(
          document.querySelector('.dnb-forms-value-block__content')
        ).toHaveTextContent('16-01-2023 (Monday)')
      })

      it('formats with custom dateFormat containing only year', () => {
        render(<Value.Date value="2023-01-16" dateFormat="yyyy" />)

        expect(
          document.querySelector('.dnb-forms-value-block__content')
        ).toHaveTextContent('2023')
      })

      it('formats with custom dateFormat containing only month', () => {
        render(<Value.Date value="2023-01-16" dateFormat="MM" />)

        expect(
          document.querySelector('.dnb-forms-value-block__content')
        ).toHaveTextContent('01')
      })

      it('formats with custom dateFormat containing only day', () => {
        render(<Value.Date value="2023-01-16" dateFormat="dd" />)

        expect(
          document.querySelector('.dnb-forms-value-block__content')
        ).toHaveTextContent('16')
      })
    })
  })
})
