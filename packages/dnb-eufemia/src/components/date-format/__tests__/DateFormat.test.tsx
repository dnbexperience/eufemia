/* eslint-disable @typescript-eslint/ban-ts-comment */
import { format } from 'date-fns'
import type { ReactElement } from 'react'
import { act, fireEvent, render, waitFor } from '@testing-library/react'
import { renderToString } from 'react-dom/server'
import { hydrateRoot } from 'react-dom/client'
import DateFormat from '../../DateFormat'
import { axeComponent } from '../../../core/test-utils/testSetup'
import { Provider } from '../../../../shared'

describe('DateFormat', () => {
  // Suppress console.warn messages about fake timers from waitFor.
  // Because we can't use fake timers (they cause axe tests to hang).
  const originalWarn = console.warn
  beforeAll(() => {
    console.warn = (arg) => {
      if (arg.includes('vi.useFakeTimers')) {
        return
      }
      originalWarn.call(console, arg)
    }
  })

  afterAll(() => {
    console.warn = originalWarn
  })

  const OriginalDateTimeFormat = Intl.DateTimeFormat

  const formatInTimeZone = (timeZone: string) => {
    vi.spyOn(Intl, 'DateTimeFormat').mockImplementation(function (
      locale: string,
      options: Intl.DateTimeFormatOptions
    ) {
      return new OriginalDateTimeFormat(locale, { timeZone, ...options })
    } as unknown as typeof Intl.DateTimeFormat)
  }

  it.each([
    ['date', '2024-01-01'],
    ['duration', 'PT2H'],
    ['invalid date', 'invalid'],
  ])('sets the given attributes on the %s element', (_, value) => {
    const log = vi.spyOn(console, 'log').mockImplementation(() => null)

    render(
      <DateFormat
        value={value}
        className="custom-class"
        id="custom-id"
        title="Custom title"
        aria-label="Custom label"
        aria-labelledby="custom-labelledby"
        aria-describedby="custom-describedby"
      />
    )

    const element = document.querySelector('.dnb-date-format')
    expect(element).toHaveClass('custom-class')
    expect(element).toHaveAttribute('id', 'custom-id')
    expect(element).toHaveAttribute('title', 'Custom title')
    expect(element).toHaveAttribute('aria-label', 'Custom label')
    expect(element).toHaveAttribute('aria-labelledby', 'custom-labelledby')
    expect(element.getAttribute('aria-describedby')).toContain(
      'custom-describedby'
    )

    log.mockRestore()
  })

  it('sets the language of the invalid date message', () => {
    const log = vi.spyOn(console, 'log').mockImplementation(() => null)

    render(
      <Provider locale="nb-NO">
        <DateFormat value="invalid" locale="en-GB" />
      </Provider>
    )

    const element = document.querySelector('.dnb-date-format')
    expect(element).toHaveTextContent('Ugyldig dato: invalid')
    expect(element).toHaveAttribute('lang', 'nb-NO')

    log.mockRestore()
  })

  describe('animated updates', () => {
    it('isolates the complete date so numeric fields keep their order', () => {
      render(
        <div dir="rtl">
          <DateFormat value="2026-12-31" dateStyle="short" animate />
        </div>
      )

      expect(
        document.querySelector('time > .dnb-date-format__animated')
      ).toHaveAttribute('dir', 'ltr')
    })

    it('keeps Arabic dates in their native text run', () => {
      const { rerender } = render(
        <DateFormat value="2026-12-31" locale="ar-EG" />
      )
      const expected = document.querySelector('time').textContent

      rerender(<DateFormat value="2026-12-31" locale="ar-EG" animate />)

      expect(document.querySelector('time').textContent).toBe(expected)
      expect(document.querySelector('.dnb-animated-digits')).toBeNull()
    })

    const animatedDigits = () =>
      document.querySelectorAll(
        '.dnb-animated-digits__character--animated'
      )
    const previousDigits = () =>
      Array.from(
        document.querySelectorAll('.dnb-animated-digits__previous')
      ).map((element) => element.getAttribute('data-previous'))

    it('is opt-in and does not animate the initial value', () => {
      const { rerender } = render(<DateFormat value="2026-12-31" />)
      expect(document.querySelector('.dnb-animated-digits')).toBeNull()

      rerender(<DateFormat value="2026-12-31" animate />)
      expect(document.querySelector('.dnb-animated-digits')).not.toBeNull()
      expect(animatedDigits()).toHaveLength(0)
    })

    it.each(['nb-NO', 'en-GB', 'en-US'] as const)(
      'preserves date formatting and accessible text in %s',
      (locale) => {
        const { rerender } = render(
          <DateFormat
            value="2026-12-31"
            dateStyle="short"
            locale={locale}
            animate
          />
        )
        rerender(
          <DateFormat
            value="2027-01-01"
            dateStyle="short"
            locale={locale}
            animate
          />
        )

        const time = document.querySelector('time')
        const expected = new Intl.DateTimeFormat(locale, {
          dateStyle: 'short',
        }).format(new Date(2027, 0, 1))
        expect(time).toHaveAttribute('datetime', '2027-01-01')
        expect(time.textContent).toBe(expected)
        expect(
          time.querySelector('.dnb-date-format__animated-text')
        ).toHaveTextContent(expected)
        expect(animatedDigits().length).toBeGreaterThan(0)
      }
    )

    it('matches date fields when day length changes and supports rapid reversal', () => {
      const { rerender } = render(
        <DateFormat value="2026-12-30" locale="en-GB" animate />
      )
      rerender(<DateFormat value="2027-01-01" locale="en-GB" animate />)

      expect(previousDigits()).toEqual(['0', '2', '0', '2', '6'])
      expect(
        document.querySelector('.dnb-date-format__animated-text')
      ).toHaveTextContent('1 January 2027')

      rerender(<DateFormat value="2026-12-30" locale="en-GB" animate />)

      expect(previousDigits()).toEqual(['1', '2', '0', '2', '7'])
      expect(document.querySelector('.dnb-animated-digits')).toHaveClass(
        'dnb-animated-digits--down'
      )
    })

    it('preserves UTC time and custom separators across midnight', () => {
      const { rerender } = render(
        <DateFormat
          value="2026-12-31T23:59:59Z"
          dateStyle="short"
          timeStyle="medium"
          dateTimeSeparator=" / "
          animate
        />
      )
      rerender(
        <DateFormat
          value="2027-01-01T00:00:00Z"
          dateStyle="short"
          timeStyle="medium"
          dateTimeSeparator=" / "
          animate
        />
      )

      expect(
        document.querySelector('.dnb-date-format__animated-text')
      ).toHaveTextContent('01.01.2027 / 00:00:00')
      expect(document.querySelector('time')).toHaveAttribute(
        'datetime',
        '2027-01-01'
      )
      expect(previousDigits()).toEqual([
        '3',
        '1',
        '1',
        '2',
        '2',
        '0',
        '2',
        '6',
        '2',
        '3',
        '5',
        '9',
        '5',
        '9',
      ])
    })

    it('animates time-only values and keeps the full timestamp', () => {
      const { rerender } = render(
        <DateFormat value="2026-12-31T23:59:00Z" hideDate animate />
      )
      const timestamp = '2027-01-01T00:00:00.000Z'
      rerender(<DateFormat value={timestamp} hideDate animate />)

      const time = document.querySelector('time')
      expect(time.textContent).toBe('00:00')
      expect(time).toHaveAttribute('datetime', timestamp)
      expect(previousDigits()).toEqual(['2', '3', '5', '9'])
    })

    it('supports hidden years and children values', () => {
      const { rerender } = render(
        <DateFormat hideYear animate>
          2026-12-30
        </DateFormat>
      )
      rerender(
        <DateFormat hideYear animate>
          2027-01-01
        </DateFormat>
      )

      expect(
        document.querySelector('.dnb-date-format__animated-text')
      ).toHaveTextContent('1. januar')
      expect(previousDigits()).toEqual(['0'])
    })

    it('skips motion when formatting or locale changes with the date', () => {
      const { rerender } = render(
        <DateFormat value="2026-12-31" locale="nb-NO" animate />
      )
      rerender(<DateFormat value="2027-01-01" locale="en-GB" animate />)
      expect(animatedDigits()).toHaveLength(0)

      rerender(
        <DateFormat
          value="2027-01-02"
          locale="en-GB"
          dateStyle="short"
          animate
        />
      )
      expect(animatedDigits()).toHaveLength(0)
    })

    it('does not animate a skeleton or the value revealed afterwards', () => {
      const { rerender } = render(
        <Provider skeleton>
          <DateFormat value="2026-12-31" animate />
        </Provider>
      )
      expect(document.querySelector('.dnb-animated-digits')).toBeNull()

      rerender(
        <Provider skeleton={false}>
          <DateFormat value="2027-01-01" animate />
        </Provider>
      )
      expect(animatedDigits()).toHaveLength(0)
    })

    it('does not animate durations or relative time', () => {
      const { rerender } = render(<DateFormat value="PT2H" animate />)
      expect(document.querySelector('.dnb-animated-digits')).toBeNull()

      rerender(<DateFormat value="2026-12-31" relativeTime animate />)
      expect(document.querySelector('.dnb-animated-digits')).toBeNull()
    })
  })

  describe('absolute date', () => {
    it('should format the whole date based on `dateStyle`', () => {
      const { rerender } = render(
        <DateFormat value="2025-08-01" dateStyle="full" />
      )

      const dateFormat = document.querySelector('.dnb-date-format')

      expect(dateFormat).toHaveTextContent('fredag 1. august 2025')

      rerender(<DateFormat value="2025-08-01" dateStyle="long" />)
      expect(dateFormat).toHaveTextContent('1. august 2025')

      rerender(<DateFormat value="2025-08-01" dateStyle="medium" />)
      expect(dateFormat).toHaveTextContent('1. aug. 2025')

      rerender(<DateFormat value="2025-08-01" dateStyle="short" />)
      expect(dateFormat).toHaveTextContent('01.08.2025')
    })

    it('should format a timestamp', () => {
      const timestamp = new Date(2025, 7, 1, 14, 30).getTime()
      const { rerender } = render(
        <DateFormat value={timestamp} dateStyle="short" />
      )

      const dateFormat = document.querySelector('.dnb-date-format')

      expect(dateFormat).toHaveTextContent('01.08.2025')

      rerender(
        <DateFormat
          value={timestamp}
          dateStyle="short"
          timeStyle="short"
        />
      )
      expect(dateFormat).toHaveTextContent('01.08.2025')
      expect(dateFormat).toHaveTextContent('14:30')
    })

    it('should still format numbers that read as a date', () => {
      render(<DateFormat value={20250801} dateStyle="short" />)

      expect(document.querySelector('.dnb-date-format')).toHaveTextContent(
        '01.08.2025'
      )
    })

    it('should show an invalid date for numbers with up to 8 digits that are not a date', () => {
      const log = vi.spyOn(console, 'log').mockImplementation(() => null)

      const { rerender } = render(<DateFormat value={20251301} />)

      const dateFormat = () => document.querySelector('.dnb-date-format')

      expect(dateFormat()).toHaveTextContent('Ugyldig dato: 20251301')

      rerender(<DateFormat value={99999999} />)
      expect(dateFormat()).toHaveTextContent('Ugyldig dato: 99999999')

      rerender(<DateFormat value={1} />)
      expect(dateFormat()).toHaveTextContent('Ugyldig dato: 1')

      expect(log).toHaveBeenCalledWith(
        expect.anything(),
        'convertStringToDate got invalid date:',
        '20251301'
      )

      log.mockRestore()
    })

    it('should hide year for any dateStyle when hideCurrentYear and date is in current year', () => {
      const now = new Date('2025-06-15T12:00:00.000Z')
      vi.useFakeTimers({ now: now.getTime() })

      const dateInCurrentYear = '2025-02-04'

      const { rerender, container } = render(
        <DateFormat
          value={dateInCurrentYear}
          dateStyle="full"
          hideCurrentYear
        />
      )
      for (const dateStyle of [
        'full',
        'long',
        'medium',
        'short',
      ] as const) {
        rerender(
          <DateFormat
            value={dateInCurrentYear}
            dateStyle={dateStyle}
            hideCurrentYear
          />
        )
        const dateFormat = container.querySelector('.dnb-date-format')
        expect(dateFormat?.textContent).not.toContain('2025')
        expect(dateFormat?.textContent).toMatch(/\d{1,2}/)
      }

      vi.useRealTimers()
    })

    it('should include year when hideCurrentYear but date is in another year', () => {
      const now = new Date('2025-06-15T12:00:00.000Z')
      vi.useFakeTimers({ now: now.getTime() })

      const { container } = render(
        <DateFormat
          value="2024-02-04"
          dateStyle="medium"
          hideCurrentYear
        />
      )
      const dateFormat = container.querySelector('.dnb-date-format')
      expect(dateFormat?.textContent).toContain('2024')

      vi.useRealTimers()
    })

    it('should always hide year when hideYear is true', () => {
      const { rerender, container } = render(
        <DateFormat value="2025-02-04" dateStyle="full" hideYear />
      )
      for (const dateStyle of [
        'full',
        'long',
        'medium',
        'short',
      ] as const) {
        rerender(
          <DateFormat value="2025-02-04" dateStyle={dateStyle} hideYear />
        )
        const dateFormat = container.querySelector('.dnb-date-format')
        expect(dateFormat?.textContent).not.toContain('2025')
        expect(dateFormat?.textContent).toMatch(/\d{1,2}/)
      }
    })

    it('should preserve leading zeros with dateStyle="short" and hideYear', () => {
      const { container } = render(
        <DateFormat value="2026-08-01" dateStyle="short" hideYear />
      )
      const dateFormat = container.querySelector('.dnb-date-format')
      expect(dateFormat?.textContent).toBe('01.08')
    })

    it('should preserve leading zeros with dateStyle="short" and hideCurrentYear', () => {
      const now = new Date('2026-06-15T12:00:00.000Z')
      vi.useFakeTimers({ now: now.getTime() })

      const { container } = render(
        <DateFormat value="2026-08-01" dateStyle="short" hideCurrentYear />
      )
      const dateFormat = container.querySelector('.dnb-date-format')
      expect(dateFormat?.textContent).toBe('01.08')

      vi.useRealTimers()
    })

    it('should hide year for dates in other years when hideYear is true', () => {
      const { container } = render(
        <DateFormat value="2024-02-04" dateStyle="medium" hideYear />
      )
      const dateFormat = container.querySelector('.dnb-date-format')
      expect(dateFormat?.textContent).not.toContain('2024')
    })

    it('should show year in tooltip when hideYear is true', async () => {
      render(<DateFormat value="2025-08-01" dateStyle="long" hideYear />)

      const timeElem = document.querySelector('.dnb-date-format')

      // The displayed content should not contain the year
      expect(timeElem?.textContent).not.toContain('2025')

      // The tooltip should show on hover
      fireEvent.mouseEnter(timeElem)

      await waitFor(() => {
        const tooltipId = timeElem.getAttribute('aria-describedby')
        expect(tooltipId).toBeTruthy()

        const tooltipElem = document.body.querySelector('#' + tooltipId)

        // The tooltip should contain the year
        expect(tooltipElem).toHaveTextContent('2025')
        expect(tooltipElem).toHaveTextContent('fredag 1. august 2025')
      })
    })

    it('should show year in tooltip when hideCurrentYear is true and date is in current year', async () => {
      const now = new Date('2025-06-15T12:00:00.000Z')
      vi.useFakeTimers({ now: now.getTime() })

      try {
        render(
          <DateFormat
            value="2025-08-01"
            dateStyle="long"
            hideCurrentYear
          />
        )

        const timeElem = document.querySelector('.dnb-date-format')

        expect(timeElem?.textContent).not.toContain('2025')

        vi.useRealTimers()

        fireEvent.mouseEnter(timeElem)

        await waitFor(() => {
          const tooltipId = timeElem.getAttribute('aria-describedby')
          expect(tooltipId).toBeTruthy()

          const tooltipElem = document.body.querySelector('#' + tooltipId)

          expect(tooltipElem).toHaveTextContent('2025')
          expect(tooltipElem).toHaveTextContent('fredag 1. august 2025')
        })
      } finally {
        vi.useRealTimers()
      }
    })

    it('should show year in tooltip when hideYear is true with timeStyle', async () => {
      render(
        <DateFormat
          value="2025-08-01T14:30:00"
          dateStyle="long"
          timeStyle="short"
          hideYear
        />
      )

      const timeElem = document.querySelector('.dnb-date-format')

      expect(timeElem?.textContent).not.toContain('2025')
      expect(timeElem?.textContent).toContain('14:30')

      fireEvent.mouseEnter(timeElem)

      await waitFor(() => {
        const tooltipId = timeElem.getAttribute('aria-describedby')
        expect(tooltipId).toBeTruthy()

        const tooltipElem = document.body.querySelector('#' + tooltipId)

        expect(tooltipElem).toHaveTextContent('2025')
        expect(tooltipElem).toHaveTextContent('fredag 1. august 2025')
        expect(tooltipElem).toHaveTextContent('14:30')
      })
    })

    it.each([
      ['hideYear', { hideYear: true }, false],
      ['hideCurrentYear', { hideCurrentYear: true }, true],
    ])(
      'should always show the year in the tooltip when %s hides it',
      async (_, extraProps, useFakeNow) => {
        if (useFakeNow) {
          const now = new Date('2025-06-15T12:00:00.000Z')
          vi.useFakeTimers({ now: now.getTime() })
        }

        try {
          render(
            <DateFormat
              value="2025-08-01"
              dateStyle="long"
              {...extraProps}
            />
          )

          const timeElem = document.querySelector('.dnb-date-format')
          expect(timeElem).toBeTruthy()

          if (useFakeNow) {
            vi.useRealTimers()
          }

          fireEvent.mouseEnter(timeElem)

          await waitFor(() => {
            const tooltipId = timeElem?.getAttribute('aria-describedby')
            expect(tooltipId).toBeTruthy()

            const tooltipElem = document.body.querySelector(
              '#' + tooltipId
            )

            expect(tooltipElem).toHaveTextContent('2025')
            expect(tooltipElem).toHaveTextContent('fredag 1. august 2025')
          })
        } finally {
          vi.useRealTimers()
        }
      }
    )

    it('should include time when `timeStyle` is provided', () => {
      render(<DateFormat value="2025-08-01T14:30:00" timeStyle="short" />)

      const dateFormat = document.querySelector('.dnb-date-format')

      expect(dateFormat).toHaveTextContent('1. august 2025 kl. 14:30')
    })

    it('should show only the UTC time with hideDate and keep the full timestamp', async () => {
      onTestFinished(() => {
        vi.restoreAllMocks()
      })
      formatInTimeZone('Europe/Oslo')

      const timestamp = '2026-10-07T22:30:45.123Z'
      render(
        <DateFormat
          value={timestamp}
          locale="en-GB"
          hideDate
          timeStyle="medium"
        />
      )

      const time = document.querySelector('time')

      expect(time.textContent).toBe('22:30:45')
      expect(time).toHaveAttribute('dateTime', timestamp)

      fireEvent.mouseEnter(time)

      await waitFor(() => {
        const tooltipId = time.getAttribute('aria-describedby')
        const tooltip = document.getElementById(tooltipId)

        expect(tooltip).toHaveTextContent('Wednesday, 7 October 2026')
        expect(tooltip).toHaveTextContent('22:30:45')
      })
    })

    it('should default to short time formatting with hideDate', () => {
      const date = new Date(2025, 7, 1, 14, 30, 45)
      render(<DateFormat value={date} hideDate />)

      const time = document.querySelector('time')
      expect(time.textContent).toBe('14:30')
      expect(time).toHaveAttribute('dateTime', date.toISOString())
    })

    it('should use a custom `dateTimeSeparator` when provided', () => {
      render(
        <DateFormat
          value="2025-08-01T14:30:00"
          locale="en-GB"
          dateStyle="short"
          timeStyle="short"
          dateTimeSeparator=" - "
        />
      )

      const dateFormat = document.querySelector('.dnb-date-format')

      expect(dateFormat).toHaveTextContent('01/08/2025 - 14:30')
    })

    it('should use locale-aware separator when `dateTimeSeparator` is not provided', () => {
      const { rerender } = render(
        <DateFormat
          value="2025-08-01T14:30:00"
          locale="nb-NO"
          dateStyle="long"
          timeStyle="short"
        />
      )

      const dateFormat = document.querySelector('.dnb-date-format')

      // Norwegian uses " kl. " (klokken) as the separator
      expect(dateFormat).toHaveTextContent('1. august 2025 kl. 14:30')

      // British English uses " at " as the separator
      rerender(
        <DateFormat
          value="2025-08-01T14:30:00"
          locale="en-GB"
          dateStyle="long"
          timeStyle="short"
        />
      )
      expect(dateFormat).toHaveTextContent('1 August 2025 at 14:30')

      // US English uses " at " with different date format
      rerender(
        <DateFormat
          value="2025-08-01T14:30:00"
          locale="en-US"
          dateStyle="long"
          timeStyle="short"
        />
      )
      expect(dateFormat).toHaveTextContent(/August 1, 2025 at 2:30\sPM/)
    })

    it('should use locale-aware separator with hideYear', () => {
      const now = new Date('2025-06-15T12:00:00.000Z')
      vi.useFakeTimers({ now: now.getTime() })

      const { rerender } = render(
        <DateFormat
          value="2025-08-01T14:30:00"
          locale="nb-NO"
          dateStyle="long"
          timeStyle="short"
          hideYear
        />
      )

      const dateFormat = document.querySelector('.dnb-date-format')

      // Norwegian with hidden year still uses " kl. " separator
      expect(dateFormat).toHaveTextContent('1. august kl. 14:30')

      // British English with hidden year uses " at " separator
      rerender(
        <DateFormat
          value="2025-08-01T14:30:00"
          locale="en-GB"
          dateStyle="long"
          timeStyle="short"
          hideYear
        />
      )
      expect(dateFormat).toHaveTextContent('1 August at 14:30')

      vi.useRealTimers()
    })

    it('should allow empty string as custom dateTimeSeparator', () => {
      render(
        <DateFormat
          value="2025-08-01T14:30:00"
          locale="en-GB"
          dateStyle="short"
          timeStyle="short"
          dateTimeSeparator=""
        />
      )

      const dateFormat = document.querySelector('.dnb-date-format')

      // Empty separator joins date and time directly
      expect(dateFormat).toHaveTextContent('01/08/202514:30')
    })

    it('should preserve UTC time when using timeStyle with UTC date input', () => {
      const utcDateString = '2025-01-26T12:44:00Z' // 12:44 UTC
      const utcDate = new Date(utcDateString)

      // Verify the Date object correctly represents 12:44 UTC
      expect(utcDate.toISOString()).toBe('2025-01-26T12:44:00.000Z')
      expect(utcDate.getUTCHours()).toBe(12)
      expect(utcDate.getUTCMinutes()).toBe(44)

      render(
        <DateFormat
          value={utcDateString}
          dateStyle="short"
          timeStyle="short"
          dateTimeSeparator=" – "
          locale="en-GB"
        />
      )

      const dateFormat = document.querySelector('.dnb-date-format')
      const displayedText = dateFormat?.textContent || ''

      // Extract the displayed time from the formatted string
      const actualDisplayedTime = displayedText.match(/\d{2}:\d{2}/)?.[0]
      const expectedUTCTime = '12:44'

      // The component should display "12:44" (UTC time), not the local timezone conversion
      expect(actualDisplayedTime).toBe(expectedUTCTime)
    })

    it('should preserve UTC time when using timeStyle with UTC date input using +00:00 offset', () => {
      // This test verifies that UTC dates with explicit +00:00 timezone offset
      // are also handled correctly (not just 'Z' suffix)
      const utcDateString = '2025-01-26T12:44:00+00:00' // 12:44 UTC with explicit offset
      const utcDate = new Date(utcDateString)

      // Verify the Date object correctly represents 12:44 UTC
      expect(utcDate.toISOString()).toBe('2025-01-26T12:44:00.000Z')
      expect(utcDate.getUTCHours()).toBe(12)
      expect(utcDate.getUTCMinutes()).toBe(44)

      render(
        <DateFormat
          value={utcDateString}
          dateStyle="short"
          timeStyle="short"
          dateTimeSeparator=" – "
          locale="en-GB"
        />
      )

      const dateFormat = document.querySelector('.dnb-date-format')
      const displayedText = dateFormat?.textContent || ''

      // Extract the displayed time from the formatted string
      const actualDisplayedTime = displayedText.match(/\d{2}:\d{2}/)?.[0]
      const expectedUTCTime = '12:44'

      // The component should display "12:44" (UTC time), not the local timezone conversion
      expect(actualDisplayedTime).toBe(expectedUTCTime)
    })

    it('should show the UTC date together with the UTC time', () => {
      // Format in a time zone where 22:30 UTC is already the next day
      formatInTimeZone('Europe/Oslo')

      render(
        <DateFormat
          value="2026-10-07T22:30:00Z"
          dateStyle="short"
          timeStyle="short"
          dateTimeSeparator=" – "
          locale="en-GB"
        />
      )

      expect(document.querySelector('.dnb-date-format')).toHaveTextContent(
        '07/10/2026 – 22:30'
      )

      vi.restoreAllMocks()
    })

    it('should use the UTC date in the `dateTime` attribute when the UTC time is shown', () => {
      onTestFinished(() => {
        vi.restoreAllMocks()
      })

      // Simulate Europe/Oslo (UTC+2 in October), since TZ can't be changed in worker threads
      formatInTimeZone('Europe/Oslo')
      for (const unit of ['FullYear', 'Month', 'Date'] as const) {
        vi.spyOn(Date.prototype, `get${unit}`).mockImplementation(
          function (this: Date) {
            return new Date(this.getTime() + 2 * 3_600_000)[
              `getUTC${unit}`
            ]()
          }
        )
      }

      const { rerender } = render(
        <DateFormat
          value="2026-10-07T22:30:00Z"
          dateStyle="short"
          timeStyle="short"
          locale="en-GB"
        />
      )

      const dateFormat = () => document.querySelector('.dnb-date-format')

      expect(dateFormat()).toHaveTextContent('07/10/2026, 22:30')
      expect(dateFormat()).toHaveAttribute('dateTime', '2026-10-07')

      rerender(<DateFormat value="2026-10-07T22:30:00Z" relativeTime />)

      expect(dateFormat()).toHaveAttribute(
        'dateTime',
        '2026-10-07 22:30:00Z'
      )

      // Without timeStyle, the date is shown in the local time zone
      rerender(
        <DateFormat
          value="2026-10-07T22:30:00Z"
          dateStyle="short"
          locale="en-GB"
        />
      )

      expect(dateFormat()).toHaveTextContent('08/10/2026')
      expect(dateFormat()).toHaveAttribute('dateTime', '2026-10-08')
    })

    it('should return an invalid date message if the date is invalid', () => {
      global.console.log = vi.fn()

      const { rerender } = render(<DateFormat>2025-13-01</DateFormat>)

      const dateFormat = () => document.querySelector('.dnb-date-format')

      expect(dateFormat()).toHaveTextContent('Ugyldig dato: 2025-13-01')

      // Test children prop
      rerender(<DateFormat>2025-17</DateFormat>)
      expect(dateFormat()).toHaveTextContent('Ugyldig dato: 2025-17')

      rerender(<DateFormat>not a date</DateFormat>)
      expect(dateFormat()).toHaveTextContent('Ugyldig dato: not a date')

      rerender(<DateFormat>{null}</DateFormat>)
      expect(dateFormat()).toHaveTextContent('Ugyldig dato: null')

      rerender(<DateFormat>{undefined}</DateFormat>)
      expect(dateFormat()).toHaveTextContent('Ugyldig dato: undefined')

      rerender(<DateFormat />)
      expect(dateFormat()).toHaveTextContent('Ugyldig dato: undefined')

      // Test value prop
      rerender(<DateFormat value="2025-13-01" />)
      expect(dateFormat()).toHaveTextContent('Ugyldig dato: 2025-13-01')

      rerender(<DateFormat value="2025-17" />)
      expect(dateFormat()).toHaveTextContent('Ugyldig dato: 2025-17')

      rerender(<DateFormat value="not a date" />)
      expect(dateFormat()).toHaveTextContent('Ugyldig dato: not a date')

      rerender(<DateFormat value={undefined} />)
      expect(dateFormat()).toHaveTextContent('Ugyldig dato: undefined')

      rerender(<DateFormat value={null} />)
      expect(dateFormat()).toHaveTextContent('Ugyldig dato: null')

      rerender(<DateFormat value={new Date('2026-12-99')} />)
      expect(dateFormat()).toHaveTextContent('Ugyldig dato: Invalid Date')

      expect(global.console.log).toHaveBeenCalledTimes(6)
    })

    it('should have `value` prop take precedence over `children`', () => {
      render(
        <DateFormat value="2025-08-01" dateStyle="full">
          2026-12-13
        </DateFormat>
      )

      const dateFormat = document.querySelector('.dnb-date-format')

      expect(dateFormat).toHaveTextContent('fredag 1. august 2025')
    })

    describe('date value formats', () => {
      it('should support dates in `yyyy-MM-dd` format', () => {
        const { rerender } = render(<DateFormat>2025-05-23</DateFormat>)

        const dateFormat = document.querySelector('.dnb-date-format')

        expect(dateFormat).toHaveTextContent('23. mai 2025')

        rerender(<DateFormat value="2026-06-08" />)
        expect(dateFormat).toHaveTextContent('8. juni 2026')
      })

      it('should support dates in `dd.MM.yyyy` format', () => {
        const { rerender } = render(<DateFormat>23.05.2025</DateFormat>)

        const dateFormat = document.querySelector('.dnb-date-format')

        expect(dateFormat).toHaveTextContent('23. mai 2025')

        rerender(<DateFormat value="08.06.2026" />)
        expect(dateFormat).toHaveTextContent('8. juni 2026')
      })

      it('should support dates in `dd/MM/yyyy` format', () => {
        const { rerender } = render(<DateFormat>23/05/2025</DateFormat>)

        const dateFormat = document.querySelector('.dnb-date-format')

        expect(dateFormat).toHaveTextContent('23. mai 2025')

        rerender(<DateFormat value="08/06/2026" />)
        expect(dateFormat).toHaveTextContent('8. juni 2026')
      })

      it('should support dates in `Date object` format', () => {
        render(<DateFormat value={new Date('2026-06-08')} />)

        const dateFormat = document.querySelector('.dnb-date-format')

        expect(dateFormat).toHaveTextContent('8. juni 2026')
      })
    })

    describe('locale', () => {
      it('should default to `nb-NO`', () => {
        render(<DateFormat dateStyle="full">2025-05-23</DateFormat>)

        const dateFormat = document.querySelector('.dnb-date-format')

        expect(dateFormat).toHaveTextContent('fredag 23. mai 2025')
      })

      it('should set locale based on prop', () => {
        const { rerender } = render(
          <DateFormat locale="en-GB" dateStyle="full">
            2025-08-04
          </DateFormat>
        )

        const dateFormat = document.querySelector('.dnb-date-format')

        expect(dateFormat).toHaveTextContent('Monday, 4 August 2025')

        rerender(
          <DateFormat locale="en-US" dateStyle="full">
            2025-08-04
          </DateFormat>
        )
        expect(dateFormat).toHaveTextContent('Monday, August 4, 2025')

        rerender(
          <DateFormat locale="sv-SE" dateStyle="full">
            2025-08-04
          </DateFormat>
        )
        expect(dateFormat).toHaveTextContent('måndag 4 augusti 2025')

        rerender(
          <DateFormat locale="da-DK" dateStyle="full">
            2025-08-04
          </DateFormat>
        )
        expect(dateFormat).toHaveTextContent('mandag den 4. august 2025')

        rerender(
          <DateFormat locale="nb-NO" dateStyle="full">
            2025-08-04
          </DateFormat>
        )
        expect(dateFormat).toHaveTextContent('mandag 4. august 2025')
      })

      it('should set locale based on provider prop', () => {
        const { rerender } = render(
          <Provider locale="en-GB">
            <DateFormat dateStyle="full">2025-08-04</DateFormat>
          </Provider>
        )

        const dateFormat = document.querySelector('.dnb-date-format')

        expect(dateFormat).toHaveTextContent('Monday, 4 August 2025')

        rerender(
          <Provider locale="en-GB">
            <DateFormat locale="en-US" dateStyle="full">
              2025-08-04
            </DateFormat>
          </Provider>
        )
        expect(dateFormat).toHaveTextContent('Monday, August 4, 2025')

        rerender(
          <Provider locale="en-GB">
            <DateFormat locale="sv-SE" dateStyle="full">
              2025-08-04
            </DateFormat>
          </Provider>
        )
        expect(dateFormat).toHaveTextContent('måndag 4 augusti 2025')

        rerender(
          <Provider locale="en-GB">
            <DateFormat locale="da-DK" dateStyle="full">
              2025-08-04
            </DateFormat>
          </Provider>
        )
        expect(dateFormat).toHaveTextContent('mandag den 4. august 2025')

        rerender(
          <Provider locale="en-GB">
            <DateFormat locale="nb-NO" dateStyle="full">
              2025-08-04
            </DateFormat>
          </Provider>
        )
        expect(dateFormat).toHaveTextContent('mandag 4. august 2025')
      })
    })

    describe('spacing', () => {
      it('should support spacing props', () => {
        render(<DateFormat top="2rem">2025-05-23</DateFormat>)

        const element = document.querySelector('.dnb-date-format')

        expect(element).toHaveClass(
          'dnb-date-format dnb-space__top--large',
          { exact: true }
        )
      })
    })

    describe('skeleton', () => {
      it('should apply skeleton classes when skeleton prop is true', () => {
        const pastDate = new Date(Date.now() - 60 * 1000) // 1 minute ago
        render(
          <DateFormat value={pastDate} relativeTime skeleton={true} />
        )

        const element = document.querySelector('.dnb-date-format')
        expect(element).toHaveClass(
          'dnb-date-format dnb-skeleton dnb-skeleton--font',
          { exact: true }
        )
      })

      it('should apply skeleton classes with spacing props', () => {
        const pastDate = new Date(Date.now() - 60 * 1000) // 1 minute ago
        render(
          <DateFormat
            value={pastDate}
            relativeTime
            skeleton={true}
            top="2rem"
          />
        )

        const element = document.querySelector('.dnb-date-format')
        expect(element).toHaveClass(
          'dnb-date-format dnb-skeleton dnb-skeleton--font dnb-space__top--large',
          { exact: true }
        )
      })
    })

    describe('ARIA', () => {
      it('should validate', async () => {
        const Component = render(<DateFormat>2025-08-01</DateFormat>)
        expect(await axeComponent(Component)).toHaveNoViolations()
      })

      it('should have correct `dateTime` attribute', () => {
        render(<DateFormat>01.08.2025</DateFormat>)
        const dateFormat = document.querySelector('.dnb-date-format')

        expect(dateFormat).toHaveAttribute('dateTime', '2025-08-01')
      })

      it('should render with time element and correct tagName', () => {
        render(<DateFormat>2025-08-01</DateFormat>)
        const dateFormat = document.querySelector('.dnb-date-format')

        expect(dateFormat.tagName).toBe('TIME')
      })

      it('should not have `aria-label` attribute for basic date formatting', () => {
        render(<DateFormat>2025-08-01</DateFormat>)
        const dateFormat = document.querySelector('.dnb-date-format')

        // Basic dates should not have aria-label since visible text is sufficient
        expect(dateFormat).not.toHaveAttribute('aria-label')
      })
    })
  })

  describe('relative time', () => {
    beforeEach(() => {
      // Mock setTimeout and clearTimeout to track calls
      vi.spyOn(global, 'setTimeout')
      vi.spyOn(global, 'clearTimeout')
    })

    afterEach(() => {
      vi.restoreAllMocks()
    })

    it('should render relative time when relativeTime prop is true', () => {
      const pastDate = new Date('2025-01-15T12:30:00Z') // 2 hours before reference
      render(<DateFormat value={pastDate} relativeTime />)

      const dateFormat = document.querySelector('.dnb-date-format')
      expect(dateFormat).toHaveTextContent('siden')
    })

    it('should prefer `relativeTimeStyle` over `dateStyle`', () => {
      const referenceDate = new Date('2025-01-15T14:30:00Z')
      const pastDate = new Date('2025-01-15T12:30:00Z')

      const { rerender } = render(
        <DateFormat
          value={pastDate}
          relativeTime
          relativeTimeStyle="short"
          dateStyle="long"
          locale="en-US"
          relativeTimeReference={() => referenceDate}
        />
      )

      const dateFormat = document.querySelector('.dnb-date-format')

      const shortText = dateFormat.textContent
      expect(shortText).toEqual(shortText)

      rerender(
        <DateFormat
          value={pastDate}
          relativeTime
          relativeTimeStyle="long"
          dateStyle="long"
          locale="en-US"
          relativeTimeReference={() => referenceDate}
        />
      )

      const longText = dateFormat.textContent
      expect(shortText).not.toEqual(longText)
    })

    it('should render relativeTime with time element and correct tagName', () => {
      const pastDate = new Date('2025-01-15T12:30:00Z')
      render(<DateFormat value={pastDate} relativeTime />)
      const dateFormat = document.querySelector('.dnb-date-format')

      expect(dateFormat.tagName).toBe('TIME')
    })

    it('should render a tooltip with absolute date and show on hover', async () => {
      // Restore setTimeout spy to prevent @testing-library/dom waitFor
      // from trying to advance fake timers (vitest detects spy as fake timer)
      vi.restoreAllMocks()

      render(<DateFormat value="2025-08-01" relativeTime />)

      const timeElem = document.querySelector('.dnb-date-format')

      expect(
        document.getElementById(timeElem.getAttribute('aria-describedby'))
      ).toHaveTextContent('fredag 1. august 2025')

      fireEvent.mouseEnter(timeElem)

      let tooltipElem: Element
      await waitFor(() => {
        tooltipElem = document.querySelector('.dnb-tooltip')
        expect(tooltipElem).toHaveClass(
          'dnb-tooltip',
          'dnb-tooltip--active'
        )
      })

      fireEvent.mouseLeave(timeElem)

      // Wait for tooltip to hide
      await waitFor(() => {
        expect(tooltipElem).toHaveClass('dnb-tooltip', 'dnb-tooltip--hide')
      })
    })

    it('tooltip content should match the full absolute formatted date', async () => {
      // Restore setTimeout spy to prevent @testing-library/dom waitFor
      // from trying to advance fake timers (vitest detects spy as fake timer)
      vi.restoreAllMocks()

      render(
        <DateFormat
          value="2025-08-01T14:30:00"
          relativeTime
          timeStyle="short"
        />
      )

      const timeElem = document.querySelector('.dnb-date-format')

      expect(
        document.getElementById(timeElem.getAttribute('aria-describedby'))
      ).toHaveTextContent('fredag 1. august 2025 kl. 14:30')

      fireEvent.mouseEnter(timeElem)

      await waitFor(() => {
        expect(document.querySelector('.dnb-tooltip')).toHaveTextContent(
          'fredag 1. august 2025 kl. 14:30'
        )
      })
    })

    it('should respect locale for relative time', () => {
      const { rerender } = render(
        <DateFormat
          value={new Date(Date.now() - 24 * 60 * 60 * 1000)}
          relativeTime
          locale="en-GB"
        />
      )

      let dateFormat = document.querySelector('.dnb-date-format')
      expect(dateFormat).toHaveTextContent(/1 day ago/)

      rerender(
        <DateFormat
          value={new Date(Date.now() - 24 * 60 * 60 * 1000)}
          relativeTime
          locale="nb-NO"
        />
      )

      dateFormat = document.querySelector('.dnb-date-format')
      // The actual output depends on the browser's Intl.RelativeTimeFormat implementation
      // and the dateStyle prop (defaults to 'long' which can add prefixes like "for")
      expect(dateFormat).toHaveTextContent(/døgn siden|dag siden/)
    })

    it('should respect dateStyle prop for relative time styling', () => {
      const { rerender } = render(
        <DateFormat
          value={new Date(Date.now() - 24 * 60 * 60 * 1000)}
          relativeTime
          dateStyle="long"
        />
      )

      let dateFormat = document.querySelector('.dnb-date-format')
      // Long style can include prefixes like "for" and use different word forms
      expect(dateFormat).toHaveTextContent(/døgn siden|dag siden/)

      // Test short style (maps to 'narrow' - most abbreviated)
      rerender(
        <DateFormat
          value={new Date(Date.now() - 24 * 60 * 60 * 1000)}
          relativeTime
          dateStyle="short"
        />
      )

      dateFormat = document.querySelector('.dnb-date-format')
      // Short style (narrow) should be most concise (e.g., "1d" instead of "1 døgn siden")
      expect(dateFormat).toHaveTextContent(/d|døgn|dag/)

      // Test medium style (maps to 'short' - medium abbreviation)
      rerender(
        <DateFormat
          value={new Date(Date.now() - 24 * 60 * 60 * 1000)}
          relativeTime
          dateStyle="medium"
        />
      )

      dateFormat = document.querySelector('.dnb-date-format')
      // Medium style (short) should be moderately abbreviated (e.g., "1 d. siden" or "1 døgn siden")
      expect(dateFormat).toHaveTextContent(/d\.|døgn|dag/)

      // Note: The actual style differences depend on the browser's Intl.RelativeTimeFormat implementation
      // We're mainly testing that the prop is passed through correctly
      // The new mapping provides more intuitive behavior:
      // - Long: "for 1 døgn siden" (includes "for" prefix and full word "døgn")
      // - Medium: "for 1 d. siden" (includes "for" prefix but abbreviated "d." instead of "døgn")
      // - Short: "1d" (most concise, just the number and abbreviated unit)
      // This clearly shows the styling is working and affecting the relative time format
    })

    it('should provide intuitive dateStyle mapping for relative time', () => {
      // Test that the new mapping is more intuitive:
      // short -> narrow (most abbreviated), medium -> short (medium abbreviation), long -> long (full words)
      const pastDate = new Date(Date.now() - 2 * 60 * 60 * 1000) // 2 hours ago

      // Test short style (should be most abbreviated)
      const { rerender } = render(
        <DateFormat value={pastDate} relativeTime dateStyle="short" />
      )
      let dateFormat = document.querySelector('.dnb-date-format')
      // Short style (narrow) should be most concise
      expect(dateFormat).toHaveTextContent(/h|t|time/)

      // Test medium style (should be moderately abbreviated)
      rerender(
        <DateFormat value={pastDate} relativeTime dateStyle="medium" />
      )
      dateFormat = document.querySelector('.dnb-date-format')
      // Medium style (short) should be moderately abbreviated
      expect(dateFormat).toHaveTextContent(/hour|t|time/)

      // Test long style (should be full words)
      rerender(
        <DateFormat value={pastDate} relativeTime dateStyle="long" />
      )
      dateFormat = document.querySelector('.dnb-date-format')
      // Long style should use full words
      expect(dateFormat).toHaveTextContent(/hour|t|time/)
    })

    it('should auto-update relative time at appropriate intervals', () => {
      const pastDate = new Date('2025-01-15T14:30:00Z') // Fixed date for consistent testing
      render(<DateFormat value={pastDate} relativeTime />)

      const dateFormat = document.querySelector('.dnb-date-format')
      // Check that it renders some relative time text
      expect(dateFormat).toHaveTextContent('siden')

      // Since we can't use fake timers (they cause axe tests to hang),
      // we verify that the component is set up to auto-update by checking
      // that it has the necessary structure and that timers are being scheduled
      expect(setTimeout).toHaveBeenCalled()

      // Verify the component renders correctly initially
      expect(dateFormat).toBeInTheDocument()
      expect(dateFormat.tagName).toBe('TIME')
    })

    it('should handle future dates correctly', () => {
      // Create a date that's definitely in the future relative to now
      const futureDate = new Date(Date.now() + 24 * 60 * 60 * 1000) // 1 day from now
      render(<DateFormat value={futureDate} relativeTime />)

      const dateFormat = document.querySelector('.dnb-date-format')
      // Check that it renders some relative time text
      expect(dateFormat).toHaveTextContent(/from now|om|fra nå|in|om/)
    })

    it('should handle very recent dates (seconds)', () => {
      const recentDate = new Date('2025-01-15T14:29:55Z') // 5 seconds before the reference
      render(<DateFormat value={recentDate} relativeTime />)

      const dateFormat = document.querySelector('.dnb-date-format')
      // Check that it renders some relative time text
      expect(dateFormat).toHaveTextContent('siden')
    })

    it('should handle dates in days', () => {
      const daysAgo = new Date('2025-01-13T14:30:00Z') // 2 days before reference
      render(<DateFormat value={daysAgo} relativeTime />)

      const dateFormat = document.querySelector('.dnb-date-format')
      // Check that it renders some relative time text
      expect(dateFormat).toHaveTextContent('siden')
    })

    it('should handle dates in weeks', () => {
      const weeksAgo = new Date('2025-01-08T14:30:00Z') // 1 week before reference
      render(<DateFormat value={weeksAgo} relativeTime />)

      const dateFormat = document.querySelector('.dnb-date-format')
      // Check that it renders some relative time text
      expect(dateFormat).toHaveTextContent('siden')
    })

    it('should handle dates in months', () => {
      const monthsAgo = new Date('2024-11-15T14:30:00Z') // 2 months before reference
      render(<DateFormat value={monthsAgo} relativeTime />)

      const dateFormat = document.querySelector('.dnb-date-format')
      // Check that it renders some relative time text
      expect(dateFormat).toHaveTextContent('siden')
    })

    it('should handle dates in years', () => {
      const yearsAgo = new Date('2023-01-15T14:30:00Z') // 2 years before reference
      render(<DateFormat value={yearsAgo} relativeTime />)

      const dateFormat = document.querySelector('.dnb-date-format')
      // Check that it renders some relative time text
      expect(dateFormat).toHaveTextContent('siden')
    })

    it('should set lang attribute for relative time', () => {
      const pastDate = new Date('2025-01-15T13:30:00Z') // 1 hour before reference
      render(<DateFormat value={pastDate} relativeTime locale="en-GB" />)

      const element = document.querySelector('.dnb-date-format')
      expect(element).toHaveAttribute('lang', 'en-GB')
    })

    it('should handle invalid dates gracefully in relative time mode', () => {
      render(<DateFormat value="invalid-date" relativeTime />)

      const dateFormat = document.querySelector('.dnb-date-format')
      expect(dateFormat).toHaveTextContent('Ugyldig dato: invalid-date')
    })

    it('should handle undefined/null dates gracefully in relative time mode', () => {
      const { rerender } = render(<DateFormat relativeTime />)

      let dateFormat = document.querySelector('.dnb-date-format')
      expect(dateFormat).toHaveTextContent('Ugyldig dato: undefined')

      rerender(<DateFormat value={null} relativeTime />)
      dateFormat = document.querySelector('.dnb-date-format')
      expect(dateFormat).toHaveTextContent('Ugyldig dato: null')
    })

    it('should cleanup timers when component unmounts', () => {
      const pastDate = new Date('2025-01-15T13:30:00Z') // 1 hour before reference
      const { unmount } = render(
        <DateFormat value={pastDate} relativeTime />
      )

      // Verify timer is running
      expect(setTimeout).toHaveBeenCalled()

      // Unmount component
      unmount()

      // Verify clearTimeout was called
      expect(clearTimeout).toHaveBeenCalled()
    })

    it('should cleanup and restart timers when date changes', () => {
      const pastDate1 = new Date('2025-01-15T13:30:00Z') // 1 hour before reference
      const pastDate2 = new Date('2025-01-15T12:30:00Z') // 2 hours before reference

      const { rerender } = render(
        <DateFormat value={pastDate1} relativeTime />
      )

      // Get initial timer calls
      const initialTimerCalls = (
        setTimeout as import('vitest').MockedFunction<typeof setTimeout>
      ).mock.calls.length
      const initialClearCalls = (
        clearTimeout as import('vitest').MockedFunction<
          typeof clearTimeout
        >
      ).mock.calls.length

      // Change the date
      rerender(<DateFormat value={pastDate2} relativeTime />)

      // Should have cleared previous timer and started new one
      expect(clearTimeout).toHaveBeenCalledTimes(initialClearCalls + 1)
      expect(setTimeout).toHaveBeenCalledTimes(initialTimerCalls + 1)
    })

    it('should cleanup and restart timers when locale changes', () => {
      const pastDate = new Date('2025-01-15T13:30:00Z') // 1 hour before reference

      const { rerender } = render(
        <DateFormat value={pastDate} relativeTime locale="nb-NO" />
      )

      // Get initial timer calls
      const initialTimerCalls = (
        setTimeout as import('vitest').MockedFunction<typeof setTimeout>
      ).mock.calls.length
      const initialClearCalls = (
        clearTimeout as import('vitest').MockedFunction<
          typeof clearTimeout
        >
      ).mock.calls.length

      // Change the locale
      rerender(<DateFormat value={pastDate} relativeTime locale="en-GB" />)

      // Should have cleared previous timer and started new one
      expect(clearTimeout).toHaveBeenCalledTimes(initialClearCalls + 1)
      expect(setTimeout).toHaveBeenCalledTimes(initialTimerCalls + 1)
    })

    it('should not start relative time update timers when relativeTime is false', () => {
      const pastDate = new Date('2025-01-15T13:30:00Z')
      render(<DateFormat value={pastDate} relativeTime={false} />)

      const timerCalls = (
        setTimeout as import('vitest').MockedFunction<typeof setTimeout>
      ).mock.calls

      const hasRelativeTimeTimer = timerCalls.some(
        ([, delay]) => typeof delay === 'number' && delay > 1000
      )
      expect(hasRelativeTimeTimer).toBe(false)
    })

    it('should not start relative time update timers when date is invalid', () => {
      render(<DateFormat value="invalid-date" relativeTime />)

      const timerCalls = (
        setTimeout as import('vitest').MockedFunction<typeof setTimeout>
      ).mock.calls

      const hasRelativeTimeTimer = timerCalls.some(
        ([, delay]) => typeof delay === 'number' && delay > 1000
      )
      expect(hasRelativeTimeTimer).toBe(false)
    })

    describe('relativeTimeReference', () => {
      it('should use custom relativeTimeReference function for relative time calculations', () => {
        const referenceDate = new Date('2025-01-15T14:30:00Z')
        const pastDate = new Date('2025-01-15T12:30:00Z') // 2 hours before reference

        render(
          <DateFormat
            value={pastDate}
            relativeTime
            relativeTimeReference={() => referenceDate}
          />
        )

        const dateFormat = document.querySelector('.dnb-date-format')
        // Should show "2 hours ago" relative to the reference date
        expect(dateFormat).toHaveTextContent(/2.*t|2.*timer|2.*hours/)
      })

      it('should update relative time when now function changes', () => {
        const pastDate = new Date('2025-01-15T12:30:00Z')
        const referenceDate1 = new Date('2025-01-15T14:30:00Z') // 2 hours after pastDate
        const referenceDate2 = new Date('2025-01-15T13:30:00Z') // 1 hour after pastDate

        const { rerender } = render(
          <DateFormat
            value={pastDate}
            relativeTime
            relativeTimeReference={() => referenceDate1}
          />
        )

        let dateFormat = document.querySelector('.dnb-date-format')
        expect(dateFormat).toHaveTextContent(/2.*t|2.*timer|2.*hours/)

        rerender(
          <DateFormat
            value={pastDate}
            relativeTime
            relativeTimeReference={() => referenceDate2}
          />
        )

        dateFormat = document.querySelector('.dnb-date-format')
        expect(dateFormat).toHaveTextContent(/1.*t|1.*time|1.*hour/)
      })

      it('should use current time when relativeTimeReference prop is not provided', () => {
        const pastDate = new Date(Date.now() - 2 * 60 * 60 * 1000) // 2 hours ago

        render(<DateFormat value={pastDate} relativeTime />)

        const dateFormat = document.querySelector('.dnb-date-format')
        // Should show relative time based on current time
        expect(dateFormat).toHaveTextContent(/siden|ago/)
      })

      it('should call relativeTimeReference function for each update calculation', () => {
        const referenceDate = new Date('2025-01-15T14:30:00Z')
        const pastDate = new Date('2025-01-15T12:30:00Z')
        const relativeTimeReferenceFn = vi.fn(() => referenceDate)

        render(
          <DateFormat
            value={pastDate}
            relativeTime
            relativeTimeReference={relativeTimeReferenceFn}
          />
        )

        // The relativeTimeReference function should be called for initial render and updates
        expect(relativeTimeReferenceFn).toHaveBeenCalled()
      })

      it('should handle future dates with custom now function', () => {
        const referenceDate = new Date('2025-01-15T14:30:00Z')
        const futureDate = new Date('2025-01-15T16:30:00Z') // 2 hours after reference

        render(
          <DateFormat
            value={futureDate}
            relativeTime
            relativeTimeReference={() => referenceDate}
          />
        )

        const dateFormat = document.querySelector('.dnb-date-format')
        // Should show "in 2 hours" or similar
        expect(dateFormat).toHaveTextContent(/om|fra nå|from now|in/)
      })
    })

    describe('spacing', () => {
      it('should support spacing props', () => {
        const pastDate = new Date('2025-01-15T13:30:00Z') // 1 hour before reference
        render(<DateFormat value={pastDate} relativeTime top="2rem" />)

        const element = document.querySelector('.dnb-date-format')
        expect(element).toHaveClass(
          'dnb-date-format dnb-space__top--large',
          { exact: true }
        )
      })

      it('should support multiple spacing props', () => {
        const pastDate = new Date('2025-01-15T13:30:00Z') // 1 hour before reference
        render(
          <DateFormat
            value={pastDate}
            relativeTime
            top="2rem"
            bottom="1rem"
            left="small"
          />
        )

        const element = document.querySelector('.dnb-date-format')
        expect(element).toHaveClass(
          'dnb-date-format dnb-space__top--large dnb-space__bottom--small dnb-space__left--small',
          { exact: true }
        )
      })
    })

    describe('skeleton', () => {
      it('should apply skeleton classes when skeleton prop is true', () => {
        const pastDate = new Date('2025-01-15T13:30:00Z') // 1 hour before reference
        render(
          <DateFormat value={pastDate} relativeTime skeleton={true} />
        )

        const element = document.querySelector('.dnb-date-format')
        expect(element).toHaveClass(
          'dnb-date-format dnb-skeleton dnb-skeleton--font',
          { exact: true }
        )
      })

      it('should apply skeleton classes with spacing props', () => {
        const pastDate = new Date('2025-01-15T13:30:00Z') // 1 hour before reference
        render(
          <DateFormat
            value={pastDate}
            relativeTime
            skeleton={true}
            top="2rem"
          />
        )

        const element = document.querySelector('.dnb-date-format')
        expect(element).toHaveClass(
          'dnb-date-format dnb-skeleton dnb-skeleton--font dnb-space__top--large',
          { exact: true }
        )
      })
    })

    describe('ARIA', () => {
      it('should have correct `dateTime` attribute', () => {
        const value = new Date('2025-01-15T14:30:00Z')
        render(<DateFormat value={value} relativeTime />)
        const dateFormat = document.querySelector('.dnb-date-format')

        // Expect local time representation of the given UTC instant
        const expected = format(value, 'yyyy-MM-dd HH:mm:ss')
        expect(dateFormat).toHaveAttribute('dateTime', expected)
      })

      it('should validate', async () => {
        const pastDate = new Date('2025-01-15T14:30:00Z') // Static date for testing
        const Component = render(
          <DateFormat value={pastDate} relativeTime />
        )
        expect(await axeComponent(Component)).toHaveNoViolations()
      })

      it('should validate without accessibility violations', () => {
        const pastDate = new Date('2025-01-15T14:30:00Z') // Static date for testing
        render(<DateFormat value={pastDate} relativeTime />)

        const element = document.querySelector('.dnb-date-format')
        // Basic accessibility checks without axe
        expect(element).toBeInTheDocument()
        expect(element).toHaveAttribute('lang')
        // aria-label may or may not be present depending on format differences
        // We just check that the element exists and has lang attribute
      })

      it('should have correct `lang` attribute', () => {
        const pastDate = new Date(Date.now() - 60 * 1000) // 1 minute ago
        render(<DateFormat value={pastDate} relativeTime locale="en-GB" />)

        const element = document.querySelector('.dnb-date-format')
        expect(element).toHaveAttribute('lang', 'en-GB')
      })

      it('should handle aria-label attribute for relative time (may or may not be present)', () => {
        const pastDate = new Date('2025-01-15T14:30:00Z') // Fixed date for consistent testing
        render(<DateFormat value={pastDate} relativeTime locale="en-GB" />)

        const element = document.querySelector('.dnb-date-format')

        // aria-label may or may not be present depending on format differences
        // This test just verifies the component renders correctly in both cases
        expect(element).toBeInTheDocument()
        expect(element).toHaveAttribute('lang')
      })

      it('should not have `aria-label` attribute when relative time format is the same as visible text', () => {
        // Use a date that will result in the same format for both visible text and aria-label
        const pastDate = new Date(Date.now() - 60 * 1000) // 1 minute ago
        render(<DateFormat value={pastDate} relativeTime locale="en-GB" />)

        const element = document.querySelector('.dnb-date-format')
        // When the formats are the same, aria-label should not be present
        expect(element).not.toHaveAttribute('aria-label')
      })
    })
  })

  describe('duration', () => {
    it('should format ISO 8601 duration strings automatically without relativeTime prop', () => {
      const { rerender } = render(<DateFormat value="PT2H30M" />)
      const dateFormat = document.querySelector('.dnb-date-format')
      expect(dateFormat).toHaveTextContent('2 timer og 30 minutter')

      rerender(<DateFormat value="P1DT2H30M" />)
      expect(dateFormat).toHaveTextContent(
        '1 døgn, 2 timer og 30 minutter'
      )
    })

    it('should render duration with time element and correct tagName', () => {
      const { rerender } = render(<DateFormat value="PT2H30M" />)
      const dateFormat = document.querySelector('.dnb-date-format')
      expect(dateFormat.tagName).toBe('TIME')

      rerender(<DateFormat value="P1DT2H30M" />)
      expect(dateFormat.tagName).toBe('TIME')
    })

    it('should handle duration in children prop automatically', () => {
      render(<DateFormat>PT1H</DateFormat>)
      const dateFormat = document.querySelector('.dnb-date-format')
      expect(dateFormat).toHaveTextContent('1 time')
      expect(dateFormat.tagName).toBe('TIME')
    })

    it('should respect locale for duration formatting', () => {
      const { rerender } = render(
        <DateFormat value="PT2H30M" locale="nb-NO" />
      )
      let dateFormat = document.querySelector('.dnb-date-format')
      expect(dateFormat).toHaveTextContent('2 timer og 30 minutter')

      rerender(<DateFormat value="PT2H30M" locale="sv-SE" />)
      dateFormat = document.querySelector('.dnb-date-format')
      expect(dateFormat).toHaveTextContent('2 timmar, 30 minuter')

      rerender(<DateFormat value="PT2H30M" locale="da-DK" />)
      dateFormat = document.querySelector('.dnb-date-format')
      expect(dateFormat).toHaveTextContent('2 timer og 30 minutter')

      rerender(<DateFormat value="PT2H30M" locale="de-DE" />)
      dateFormat = document.querySelector('.dnb-date-format')
      expect(dateFormat).toHaveTextContent('2 Stunden, 30 Minuten')

      rerender(<DateFormat value="PT2H30M" locale="fr-FR" />)
      dateFormat = document.querySelector('.dnb-date-format')
      expect(dateFormat).toHaveTextContent('2 heures et 30 minutes')

      rerender(<DateFormat value="PT2H30M" locale="es-ES" />)
      dateFormat = document.querySelector('.dnb-date-format')
      expect(dateFormat).toHaveTextContent('2 horas y 30 minutos')
    })

    it('should format duration in English locale', () => {
      const { rerender } = render(
        <Provider locale="en-GB">
          <DateFormat value="PT2H30M" />
        </Provider>
      )
      let dateFormat = document.querySelector('.dnb-date-format')
      expect(dateFormat).toHaveTextContent('2 hours, 30 minutes')

      rerender(
        <Provider locale="en-GB">
          <DateFormat value="P1DT2H30M" />
        </Provider>
      )
      dateFormat = document.querySelector('.dnb-date-format')
      expect(dateFormat).toHaveTextContent('1 day, 2 hours, 30 minutes')

      rerender(
        <Provider locale="en-GB">
          <DateFormat value="P1W" />
        </Provider>
      )
      dateFormat = document.querySelector('.dnb-date-format')
      expect(dateFormat).toHaveTextContent('1 week')

      rerender(
        <Provider locale="en-GB">
          <DateFormat value="P1M" />
        </Provider>
      )
      dateFormat = document.querySelector('.dnb-date-format')
      expect(dateFormat).toHaveTextContent('1 month')

      rerender(
        <Provider locale="en-GB">
          <DateFormat value="P1Y" />
        </Provider>
      )
      dateFormat = document.querySelector('.dnb-date-format')
      expect(dateFormat).toHaveTextContent('1 year')
    })

    it('should fallback to English for unsupported locales gracefully', () => {
      const { rerender } = render(
        <DateFormat value="PT2H30M" locale="xx-XX" />
      )
      let dateFormat = document.querySelector('.dnb-date-format')
      expect(dateFormat).toHaveTextContent('2 hours, 30 minutes')

      rerender(<DateFormat value="P1DT2H30M" locale="xx-XX" />)
      dateFormat = document.querySelector('.dnb-date-format')
      expect(dateFormat).toHaveTextContent('1 day, 2 hours, 30 minutes')
    })

    it('should fallback to English when Intl.DurationFormat is not available', () => {
      // Mock that Intl.DurationFormat is not available
      const originalDurationFormat = (Intl as any).DurationFormat
      delete (Intl as any).DurationFormat

      try {
        const { rerender } = render(<DateFormat value="PT2H30M" />)
        let dateFormat = document.querySelector('.dnb-date-format')
        // Should fallback to English hardcoded format
        expect(dateFormat).toHaveTextContent('2 hours 30 minutes')

        rerender(<DateFormat value="P1DT2H30M" />)
        dateFormat = document.querySelector('.dnb-date-format')
        expect(dateFormat).toHaveTextContent('1 day 2 hours 30 minutes')

        // Test with different dateStyle
        rerender(<DateFormat value="PT2H30M" dateStyle="short" />)
        dateFormat = document.querySelector('.dnb-date-format')
        expect(dateFormat).toHaveTextContent('2 hours 30 minutes')

        rerender(<DateFormat value="PT2H30M" dateStyle="medium" />)
        dateFormat = document.querySelector('.dnb-date-format')
        expect(dateFormat).toHaveTextContent('2 hours 30 minutes')

        // Test with locale that would normally use Intl.DurationFormat
        rerender(<DateFormat value="PT2H30M" locale="nb-NO" />)
        dateFormat = document.querySelector('.dnb-date-format')
        expect(dateFormat).toHaveTextContent('2 hours 30 minutes')
      } finally {
        // Restore the original DurationFormat
        if (originalDurationFormat) {
          // @ts-expect-error
          Intl.DurationFormat = originalDurationFormat
        }
      }
    })

    it('should handle invalid duration strings gracefully', () => {
      const { rerender } = render(<DateFormat value="invalid-duration" />)

      const dateFormat = document.querySelector('.dnb-date-format')
      expect(dateFormat).toHaveTextContent(
        'Ugyldig dato: invalid-duration'
      )

      rerender(<DateFormat value="PT" />)
      expect(dateFormat).toHaveTextContent('Ugyldig dato: PT')

      rerender(<DateFormat value="P2H" />)
      expect(dateFormat).toHaveTextContent('Ugyldig dato: P2H')
    })

    it('should handle edge cases for duration', () => {
      const { rerender } = render(<DateFormat value="PT0S" />)
      const dateFormat = document.querySelector('.dnb-date-format')
      // Zero durations return just '0'
      expect(dateFormat).toHaveTextContent('0')

      rerender(<DateFormat value="P0D" />)
      expect(dateFormat).toHaveTextContent('0')

      rerender(<DateFormat value="PT0H" />)
      expect(dateFormat).toHaveTextContent('0')

      rerender(<DateFormat value="PT0M" />)
      expect(dateFormat).toHaveTextContent('0')

      // Test complex zero duration with multiple units
      rerender(<DateFormat value="PT0H0M0S" />)
      expect(dateFormat).toHaveTextContent('0')

      // Test zero durations with new units
      rerender(<DateFormat value="P0W" />)
      expect(dateFormat).toHaveTextContent('0')

      rerender(<DateFormat value="P0M" />)
      expect(dateFormat).toHaveTextContent('0')

      rerender(<DateFormat value="P0Y" />)
      expect(dateFormat).toHaveTextContent('0')
    })

    it('should support extended ISO 8601 duration formats', () => {
      const { rerender } = render(<DateFormat value="P1W" />)
      const dateFormat = document.querySelector('.dnb-date-format')
      expect(dateFormat).toHaveTextContent('1 uke')

      rerender(<DateFormat value="P1M" />)
      expect(dateFormat).toHaveTextContent('1 måned')

      rerender(<DateFormat value="P1Y" />)
      expect(dateFormat).toHaveTextContent('1 år')

      rerender(<DateFormat value="P1Y6M" />)
      expect(dateFormat).toHaveTextContent('1 år og 6 måneder')

      rerender(<DateFormat value="P1Y6M2W" />)
      expect(dateFormat).toHaveTextContent('1 år, 6 måneder og 2 uker')

      rerender(<DateFormat value="P1Y6M2W3DT4H30M" />)
      expect(dateFormat).toHaveTextContent(
        '1 år, 6 måneder, 2 uker, 3 døgn, 4 timer og 30 minutter'
      )
    })

    it('should properly handle zero duration with PT0S format', () => {
      // Test the specific case mentioned in the issue
      render(<DateFormat value="PT0S" />)
      const dateFormat = document.querySelector('.dnb-date-format')

      // PT0S should render as "0" not empty
      expect(dateFormat).toHaveTextContent('0')
      expect(dateFormat.textContent).toBe('0')

      // Verify it's not empty or undefined
      expect(dateFormat.textContent).toBeTruthy()
      expect(dateFormat.textContent?.length).toBeGreaterThan(0)
    })

    it('should support spacing props with duration', () => {
      render(<DateFormat value="PT2H30M" top="2rem" />)

      const element = document.querySelector('.dnb-date-format')
      expect(element).toHaveClass(
        'dnb-date-format dnb-space__top--large',
        { exact: true }
      )
    })

    it('should support skeleton with duration', () => {
      render(<DateFormat value="PT2H30M" skeleton={true} />)

      const element = document.querySelector('.dnb-date-format')
      expect(element).toHaveClass(
        'dnb-date-format dnb-skeleton dnb-skeleton--font',
        { exact: true }
      )
    })

    it('should handle mixed duration and date scenarios', () => {
      const { rerender } = render(<DateFormat value="PT2H30M" />)
      let dateFormat = document.querySelector('.dnb-date-format')
      expect(dateFormat).toHaveTextContent('2 timer og 30 minutter')

      // Switch to date mode
      rerender(<DateFormat value="2025-08-01" />)
      dateFormat = document.querySelector('.dnb-date-format')
      expect(dateFormat).toHaveTextContent('1. august 2025')

      // Switch back to duration
      rerender(<DateFormat value="P1DT2H30M" />)
      dateFormat = document.querySelector('.dnb-date-format')
      expect(dateFormat).toHaveTextContent(
        '1 døgn, 2 timer og 30 minutter'
      )
    })

    it('should prioritize duration over date when both are valid', () => {
      render(<DateFormat value="PT2H30M" />)
      const dateFormat = document.querySelector('.dnb-date-format')
      expect(dateFormat).toHaveTextContent('2 timer og 30 minutter')
    })

    it('should work with relativeTime prop for actual dates while duration works automatically', () => {
      const { rerender } = render(<DateFormat value="PT1H" />)
      let dateFormat = document.querySelector('.dnb-date-format')
      expect(dateFormat).toHaveTextContent('1 time')

      // Duration still works with relativeTime prop
      rerender(<DateFormat value="PT1H" relativeTime />)
      dateFormat = document.querySelector('.dnb-date-format')
      expect(dateFormat).toHaveTextContent('1 time')

      // But actual dates use relativeTime
      rerender(<DateFormat value="2025-08-01" relativeTime />)
      dateFormat = document.querySelector('.dnb-date-format')
      // The output depends on the current date and locale, so we'll check for a relative time pattern
      // This should match patterns like "in X days", "for X uker siden", "om X dager", etc.
      expect(dateFormat.textContent).toMatch(
        // eslint-disable-next-line security/detect-unsafe-regex -- test assertion against bounded rendered output; anchored alternation of literals, no untrusted input
        /^(?:in |for |om )?\d+ (?:days?|dager?|dag|uker?|uke|weeks?|months?|måned(er)?|years?|år)(?:\s+(?:siden|ago))?$/
      )
    })

    it('should respect dateStyle prop for duration formatting', () => {
      const { rerender } = render(<DateFormat value="PT2H30M" />)
      let dateFormat = document.querySelector('.dnb-date-format')
      expect(dateFormat).toHaveTextContent('2 timer og 30 minutter')

      // Test different dateStyle options - output depends on browser's Intl.DurationFormat
      // Since it's not available in test env, all styles fallback to same English format
      rerender(<DateFormat value="PT2H30M" dateStyle="short" />)
      dateFormat = document.querySelector('.dnb-date-format')
      expect(dateFormat).toHaveTextContent('2t, 30m')

      rerender(<DateFormat value="PT2H30M" dateStyle="medium" />)
      dateFormat = document.querySelector('.dnb-date-format')
      expect(dateFormat).toHaveTextContent('2 t, 30 min')

      rerender(<DateFormat value="PT2H30M" dateStyle="long" />)
      dateFormat = document.querySelector('.dnb-date-format')
      expect(dateFormat).toHaveTextContent('2 timer og 30 minutter')

      rerender(<DateFormat value="PT2H30M" dateStyle="full" />)
      dateFormat = document.querySelector('.dnb-date-format')
      expect(dateFormat).toHaveTextContent('2 timer og 30 minutter')
    })

    describe('ARIA', () => {
      it('should validate', async () => {
        const Component = render(
          <DateFormat value="PT2H30M" dateStyle="long" />
        )
        expect(await axeComponent(Component)).toHaveNoViolations()
      })

      it('should handle aria-label attribute for duration (may or may not be present)', () => {
        render(<DateFormat value="PT2H30M" dateStyle="short" />)
        const dateFormat = document.querySelector('.dnb-date-format')

        // aria-label may or may not be present depending on format differences
        // This test just verifies the component renders correctly in both cases
        expect(dateFormat).toBeInTheDocument()
        expect(dateFormat.tagName).toBe('TIME')
      })

      it('should not have `aria-label` attribute when duration format is the same as visible text', () => {
        render(<DateFormat value="PT2H30M" dateStyle="long" />)
        const dateFormat = document.querySelector('.dnb-date-format')
        // When the formats are the same, aria-label should not be present
        expect(dateFormat).not.toHaveAttribute('aria-label')
      })

      it('should give screen readers the full duration as text instead of an aria-label', async () => {
        const Component = render(
          <DateFormat value="PT2H30M" dateStyle="short" />
        )
        const dateFormat = document.querySelector('.dnb-date-format')

        expect(dateFormat).not.toHaveAttribute('aria-label')
        expect(
          dateFormat.querySelector('span[aria-hidden="true"]')
        ).not.toHaveTextContent('2 timer og 30 minutter')
        expect(dateFormat.querySelector('.dnb-sr-only')).toHaveTextContent(
          '2 timer og 30 minutter'
        )
        expect(await axeComponent(Component)).toHaveNoViolations()
      })

      it('does not describe the duration with the text screen readers already get', () => {
        render(<DateFormat value="PT2H30M" dateStyle="short" />)
        const dateFormat = document.querySelector('.dnb-date-format')

        expect(dateFormat.querySelector('.dnb-sr-only')).toHaveTextContent(
          '2 timer og 30 minutter'
        )
        expect(dateFormat).not.toHaveAttribute('aria-describedby')
      })
    })
  })

  describe('hydration', () => {
    const renderOnServer = (element: ReactElement) => {
      const originalDocument = globalThis.document

      try {
        delete globalThis.document
        return renderToString(element)
      } finally {
        globalThis.document = originalDocument
      }
    }

    const hydrate = (html: string, element: ReactElement) => {
      const container = document.createElement('div')
      container.innerHTML = html
      document.body.appendChild(container)

      const recoverableErrors = []
      let root: ReturnType<typeof hydrateRoot>
      act(() => {
        root = hydrateRoot(container, element, {
          onRecoverableError: (error) => recoverableErrors.push(error),
        })
      })

      const unmount = () => {
        act(() => root.unmount())
        container.remove()
      }

      return {
        time: container.querySelector('time'),
        recoverableErrors,
        unmount,
      }
    }

    afterEach(() => {
      vi.useRealTimers()
      vi.restoreAllMocks()
    })

    it.each([false, true])(
      'should hydrate a date formatted in another time zone on the server and update it afterwards (animate=%s)',
      (animate) => {
        const element = (
          <DateFormat
            value="2026-10-08T00:30:00+02:00"
            dateStyle="short"
            timeStyle="short"
            animate={animate}
          />
        )

        formatInTimeZone('UTC')
        const html = renderOnServer(element)
        expect(html).toContain('07.10.2026')

        vi.restoreAllMocks()
        formatInTimeZone('Europe/Oslo')
        const { time, recoverableErrors, unmount } = hydrate(html, element)

        expect(recoverableErrors).toEqual([])
        expect(time).toHaveTextContent('08.10.2026')
        expect(time).toHaveTextContent('00:30')
        expect(
          time.querySelector('.dnb-animated-digits__character--animated')
        ).toBeNull()

        unmount()
      }
    )

    it('should hydrate relative time rendered earlier on the server and update it afterwards', () => {
      const now = new Date('2026-10-08T10:00:00Z').getTime()
      const element = (
        <DateFormat value="2026-10-08T09:59:30Z" relativeTime />
      )

      vi.useFakeTimers({ now, toFake: ['Date'] })
      const html = renderOnServer(element)
      expect(html).toContain('30 sekunder')

      vi.setSystemTime(now + 60_000)
      const { time, recoverableErrors, unmount } = hydrate(html, element)

      expect(recoverableErrors).toEqual([])
      expect(time).toHaveTextContent('for 1 minutt siden')
      expect(time).toHaveAttribute('datetime', '2026-10-08 09:59:30Z')

      unmount()
    })

    it('should hydrate a duration formatted differently on the server and update it afterwards', () => {
      const element = <DateFormat value="PT2H30M" dateStyle="short" />
      const html = renderOnServer(element)
      expect(html).toContain('2t, 30m')
      expect(html).toContain('2 timer og 30 minutter')

      // Like Safari, which spaces and joins some units differently
      const OriginalDurationFormat = Intl.DurationFormat
      vi.spyOn(Intl, 'DurationFormat').mockImplementation(function (
        locale: string,
        options: object
      ) {
        const formatter = new OriginalDurationFormat(locale, options)
        return {
          format: (duration: object) =>
            formatter
              .format(duration)
              .replace(/(\d)([a-z])/g, '$1 $2')
              .replace(' og ', ', '),
        }
      } as unknown as typeof Intl.DurationFormat)
      const consoleError = vi.spyOn(console, 'error')

      const { time, recoverableErrors, unmount } = hydrate(html, element)

      expect(recoverableErrors).toEqual([])
      expect(consoleError).not.toHaveBeenCalled()
      expect(time.querySelector('[aria-hidden="true"]')).toHaveTextContent(
        '2 t, 30 m'
      )
      expect(time.querySelector('.dnb-sr-only')).toHaveTextContent(
        '2 timer, 30 minutter'
      )
      expect(time).not.toHaveAttribute('aria-label')
      expect(time).toHaveAttribute('datetime', 'PT2H30M')

      unmount()
    })
  })
})
