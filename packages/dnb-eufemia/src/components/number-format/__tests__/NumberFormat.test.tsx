/**
 * Component Test
 *
 */

import { Profiler, createRef } from 'react'
import type { ReactElement } from 'react'
import {
  axeComponent,
  loadScss,
  mockClipboard,
} from '../../../core/test-utils/testSetup'
import { act, fireEvent, render, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { renderToString } from 'react-dom/server'
import { hydrateRoot } from 'react-dom/client'
import { LOCALE } from '../../../shared/defaults'
import { isMac, isWin } from '../../../shared/helpers'
import Provider from '../../../shared/Provider'
import type { NumberFormatProps } from '../NumberFormat'
import NumberFormatBase from '../NumberFormatBase'
import NumberFormat from '../NumberFormat'
import * as TooltipModule from '../../tooltip/Tooltip'
import type { NumberFormatReturnValue } from '../NumberUtils'
import { formatCurrency, formatNumber } from '../NumberUtils'
import enGB from '../../../shared/locales/en-GB'

const en = enGB['en-GB'].NumberFormat

const Component = (props) => {
  return <NumberFormatBase id="unique" {...props} />
}

const element = 'span'
const locale = LOCALE
const value = 12345678.9876

// make it possible to change the navigator lang
// because "navigator.language" defaults to en-GB
let languageGetter, platformGetter

beforeEach(() => {
  const selection = window.getSelection()
  selection.removeAllRanges()
})

beforeAll(() => {
  languageGetter = vi.spyOn(window.navigator, 'language', 'get')
  platformGetter = vi.spyOn(window.navigator, 'platform', 'get')

  // simulate mac, has to run on the first render
  platformGetter.mockReturnValue('Mac')
  languageGetter.mockReturnValue(locale)

  isMac() // just to update the exported const: IS_MAC

  mockClipboard()
})

describe('NumberFormat component', () => {
  const displaySelector =
    element + '.dnb-number-format .dnb-number-format__visible'
  const ariaSelector = element + '.dnb-number-format .dnb-sr-only'

  it('renders without properties', () => {
    const props: NumberFormatProps = {}
    render(<Component {...props} />)

    expect(
      document.querySelector(displaySelector).textContent
    ).toBeTruthy()
  })

  it('have to match default number', () => {
    render(<Component value={value} />)
    expect(document.querySelector(displaySelector).textContent).toBe(
      '12 345 678,9876'
    )
  })

  describe('animated updates', () => {
    it('isolates the complete animated value from the page direction', () => {
      render(<NumberFormat.Currency value={1234.5} animate dir="rtl" />)

      expect(
        document.querySelector('.dnb-animated-digits__formatted')
      ).toHaveAttribute('dir', 'ltr')
      expect(document.querySelector(displaySelector)).not.toHaveAttribute(
        'dir'
      )
    })

    it('preserves the surrounding direction for prefix and suffix content', () => {
      render(
        <NumberFormat.Currency
          value={1234.5}
          animate
          dir="rtl"
          prefix="الرصيد"
          suffix="متاح"
        />
      )

      const visible = document.querySelector(displaySelector)
      expect(visible).not.toHaveAttribute('dir')
      expect(
        visible.querySelector('.dnb-number-format__prefix')
      ).toHaveTextContent('الرصيد')
      expect(
        visible.querySelector('.dnb-number-format__suffix')
      ).toHaveTextContent('متاح')
      expect(
        visible.querySelector('.dnb-animated-digits__formatted')
      ).toHaveAttribute('dir', 'ltr')
    })

    it('keeps Arabic compact text in the native formatted output', () => {
      const props = { locale: 'ar-EG', compact: 'long' as const }
      render(<NumberFormat.Number value={1000000} {...props} animate />)

      expect(document.querySelector(displaySelector).textContent).toBe(
        formatNumber(1000000, props)
      )
      expect(document.querySelector('.dnb-animated-digits')).toBeNull()
    })

    it.each([
      NumberFormat.Number,
      NumberFormat.Currency,
      NumberFormat.Percent,
    ])(
      'animates numeric variants and keeps the final accessible and copy values (%#)',
      async (NumericComponent) => {
        const { rerender } = render(
          <NumericComponent value={12} animate cleanCopyValue />
        )
        expect(
          document.querySelectorAll(
            '.dnb-animated-digits__character--animated'
          )
        ).toHaveLength(0)

        rerender(
          <NumericComponent
            value={34}
            animate={{ reserveWidth: '6ch' }}
            cleanCopyValue
          />
        )

        expect(
          document.querySelector(displaySelector).textContent
        ).toContain('34')
        expect(
          document.querySelectorAll(
            '.dnb-animated-digits__character--animated'
          )
        ).toHaveLength(NumericComponent === NumberFormat.Currency ? 4 : 2)
        expect(document.querySelector(ariaSelector)).toHaveAttribute(
          'data-text',
          expect.stringContaining('34')
        )
        expect(
          document.querySelector<HTMLElement>(
            '.dnb-number-format__visible .dnb-animated-digits--reserved'
          ).style.minInlineSize
        ).toBe('6ch')
        await userEvent.click(document.querySelector(displaySelector))
        expect(
          document.querySelector('.dnb-number-format__selection')
            .textContent
        ).toBe(NumericComponent === NumberFormat.Currency ? '34,00' : '34')
      }
    )

    it.each([
      { locale: 'nb-NO', currencyPosition: 'after' as const },
      { locale: 'en-GB', currencyPosition: 'before' as const },
      { locale: 'en-US', options: { currencySign: 'accounting' } },
      { locale: 'nb-NO', compact: 'long' as const },
    ])(
      'preserves the formatter output and symbol when animating %j',
      (props) => {
        const { rerender } = render(
          <NumberFormat.Currency {...props} value={-1234.5} animate />
        )
        const symbol = document.querySelector('.dnb-number-format__symbol')
        rerender(
          <NumberFormat.Currency {...props} value={-9876.5} animate />
        )

        expect(document.querySelector(displaySelector).textContent).toBe(
          formatCurrency(-9876.5, props)
        )
        expect(document.querySelector('.dnb-number-format__symbol')).toBe(
          symbol
        )
        expect(document.querySelector('.dnb-animated-digits')).toHaveClass(
          'dnb-animated-digits--down'
        )
      }
    )

    it('keeps Arabic currency and bidi marks in their native text run', () => {
      const props = { locale: 'ar-EG', currencyPosition: 'after' as const }
      render(<NumberFormat.Currency {...props} value={-9876.5} animate />)

      expect(document.querySelector(displaySelector).textContent).toBe(
        formatCurrency(-9876.5, props)
      )
      expect(document.querySelector('.dnb-animated-digits')).toBeNull()
      expect(document.querySelector(displaySelector)).not.toHaveAttribute(
        'dir'
      )
    })

    it.each([
      { currencyPosition: 'before' as const },
      { currencyPosition: 'after' as const },
    ])(
      'keeps changing signs in an animated symbol region (%j)',
      (props) => {
        const { rerender } = render(
          <NumberFormat.Currency
            {...props}
            value={0}
            signDisplay="exceptZero"
            animate
          />
        )
        const before = document.querySelector('.dnb-number-format__symbol')

        for (const value of [128, -28, 0]) {
          rerender(
            <NumberFormat.Currency
              {...props}
              value={value}
              signDisplay="exceptZero"
              animate
            />
          )

          expect(
            document.querySelector('.dnb-number-format__symbol')
          ).toBe(before)
          expect(
            before.querySelector('.dnb-animated-digits')
          ).not.toBeNull()
          expect(document.querySelector(displaySelector).textContent).toBe(
            formatCurrency(value, { ...props, signDisplay: 'exceptZero' })
          )
        }

        expect(
          before.querySelector('.dnb-animated-digits__removed > span')
        ).toHaveAttribute('data-previous', '−')
      }
    )

    it('resets animation when formatting and value change together', () => {
      const { rerender } = render(
        <NumberFormat.Currency value={12} locale="nb-NO" animate />
      )
      rerender(<NumberFormat.Currency value={34} locale="en-GB" animate />)
      expect(
        document.querySelectorAll(
          '.dnb-animated-digits__character--animated'
        )
      ).toHaveLength(0)
    })

    it.each([null, '', 'invalid'])(
      'starts without motion when data becomes available (%s)',
      (value) => {
        const { rerender } = render(
          <NumberFormat.Number value={value} animate />
        )
        rerender(<NumberFormat.Number value={34} animate />)
        expect(
          document.querySelectorAll(
            '.dnb-animated-digits__character--animated'
          )
        ).toHaveLength(0)
      }
    )

    it('skips animation while loading and when loading finishes', () => {
      const { rerender } = render(
        <NumberFormat.Number value={12} animate skeleton />
      )
      expect(document.querySelector('.dnb-animated-digits')).toBeNull()
      rerender(<NumberFormat.Number value={34} animate skeleton={false} />)
      expect(
        document.querySelectorAll(
          '.dnb-animated-digits__character--animated'
        )
      ).toHaveLength(0)
    })

    it('keeps identifiers static when animation is set through context', () => {
      render(
        <Provider NumberFormat={{ animate: true }}>
          <NumberFormat.BankAccountNumber value="12345678901" />
        </Provider>
      )
      expect(document.querySelector('.dnb-animated-digits')).toBeNull()
      expect(
        document.querySelector('.dnb-number-format')
      ).not.toHaveAttribute('animate')
    })
  })

  it('should hydrate locale="auto" with the server locale and use the browser locale afterwards', () => {
    languageGetter.mockReturnValue('en-US')

    const element = (
      <p>
        <Component locale="auto" value={1234.5} />
      </p>
    )

    const windowDescriptor = Object.getOwnPropertyDescriptor(
      globalThis,
      'window'
    )
    let html: string

    try {
      delete globalThis.window
      html = renderToString(element)
    } finally {
      Object.defineProperty(globalThis, 'window', windowDescriptor)
    }

    expect(html).toContain('lang="nb-NO"')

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

    expect(recoverableErrors).toEqual([])
    expect(
      container.querySelector('.dnb-number-format').getAttribute('lang')
    ).toBe('en-US')
    expect(
      container.querySelector('.dnb-number-format__visible').textContent
    ).toBe('1,234.5')

    act(() => root.unmount())
    container.remove()
    languageGetter.mockReturnValue(locale)
  })

  it('should not render again after hydration when locale is not "auto"', () => {
    // On Mac and Windows the screen reader text is updated after hydration
    platformGetter.mockReturnValue('Linux x86_64')
    isMac()
    isWin()

    const onRender = vi.fn()
    const element = (
      <Profiler id="number-format" onRender={onRender}>
        <Component value={1234.5} />
      </Profiler>
    )

    const html = renderToString(element)
    onRender.mockClear()

    const container = document.createElement('div')
    container.innerHTML = html
    document.body.appendChild(container)

    let root: ReturnType<typeof hydrateRoot>
    act(() => {
      root = hydrateRoot(container, element)
    })

    expect(onRender).toHaveBeenCalledTimes(1)

    act(() => root.unmount())
    container.remove()
    platformGetter.mockReturnValue('Mac')
    isMac()
    isWin()
  })

  describe('with server-rendered markup', () => {
    // The server never runs on the platform of the browser
    const hydrate = (element: ReactElement, browserPlatform: string) => {
      platformGetter.mockReturnValue('Linux x86_64')
      isMac()
      isWin()
      const html = renderToString(element)

      platformGetter.mockReturnValue(browserPlatform)
      isMac()
      isWin()

      const container = document.createElement('div')
      container.innerHTML = html
      document.body.appendChild(container)

      const log = vi.spyOn(console, 'error')
      const recoverableErrors = []
      let root: ReturnType<typeof hydrateRoot>
      act(() => {
        root = hydrateRoot(container, element, {
          onRecoverableError: (error) => recoverableErrors.push(error),
        })
      })

      const result = {
        recoverableErrors,
        errorLogs: log.mock.calls,
        srText: container
          .querySelector('.dnb-sr-only')
          .getAttribute('data-text'),
      }

      act(() => root.unmount())
      container.remove()
      log.mockRestore()

      return result
    }

    afterEach(() => {
      platformGetter.mockReturnValue('Mac')
      isMac()
      isWin()
    })

    it('should apply the screen reader text for VoiceOver after hydration', () => {
      const { recoverableErrors, errorLogs, srText } = hydrate(
        <Component value={1234.5} />,
        'MacIntel'
      )

      expect(recoverableErrors).toEqual([])
      expect(errorLogs).toEqual([])
      expect(srText).toBe(formatNumber(1234.5, { returnAria: true }).aria)
    })

    it('should apply the screen reader text for NVDA after hydration', () => {
      const { recoverableErrors, errorLogs, srText } = hydrate(
        <NumberFormat.NationalIdentityNumber value="18089212345" />,
        'Win32'
      )

      expect(recoverableErrors).toEqual([])
      expect(errorLogs).toEqual([])
      expect(srText).toBe('18. 08. 92. 1. 2. 3. 4. 5')
    })
  })

  it('should preserve a formatted negative value when cleaning it', () => {
    const formatted = formatNumber(-1234.5, { locale: 'nb-NO' })

    render(<NumberFormat.Number clean>{formatted}</NumberFormat.Number>)

    expect(document.querySelector(displaySelector).textContent).toBe(
      '−1 234,5'
    )
  })

  it('should support inline styling', () => {
    render(<Component style={{ color: 'red' }} value="12345" />)

    expect(
      document.querySelector('.dnb-number-format').getAttribute('style')
    ).toBe('color: red;')
  })

  it('have to match currency for default locale', () => {
    const { rerender } = render(<Component value={-value} currency />)

    expect(document.querySelector(displaySelector).textContent).toBe(
      '−12 345 678,99 kr'
    )

    expect(
      document.querySelector(ariaSelector).getAttribute('data-text')
    ).toBe('−12 345 678,99 kroner')

    // also check the formatting with one digit less
    rerender(<Component currency decimals={0} value={12345} />)

    expect(document.querySelector(displaySelector).textContent).toBe(
      '12 345 kr'
    )
  })

  it('keeps an explicit currency on NumberFormat.Currency', () => {
    const expected = formatCurrency(12345, { currency: 'EUR' })
    const { aria } = formatCurrency(12345, {
      currency: 'EUR',
      returnAria: true,
    }) as NumberFormatReturnValue

    render(
      <NumberFormat.Currency currency="EUR">12345</NumberFormat.Currency>
    )

    expect(document.querySelector(displaySelector).textContent).toBe(
      expected
    )

    expect(
      document.querySelector(ariaSelector).getAttribute('data-text')
    ).toBe(aria)
  })

  it('have to match currency in en locale', () => {
    const { rerender } = render(
      <Component value={-value} currency locale="en" />
    )

    expect(document.querySelector(displaySelector).textContent).toBe(
      '−NOK 12,345,678.99'
    )

    expect(
      document.querySelector(ariaSelector).getAttribute('data-text')
    ).toBe('−12,345,678.99 kroner')

    // also check the formatting with one digit less
    rerender(<Component currency locale="en" decimals={0} value={12345} />)

    expect(document.querySelector(displaySelector).textContent).toBe(
      'NOK 12,345'
    )
  })

  it('have support valid locale with invalid value', () => {
    const log = vi.spyOn(console, 'log').mockImplementation(() => {})

    render(
      <NumberFormatBase locale="en-GB" decimals={2}>
        invalid
      </NumberFormatBase>
    )

    expect(document.querySelector(displaySelector).textContent).toBe('–')

    expect(
      document.querySelector(ariaSelector).getAttribute('data-text')
    ).toBe(en.notAvailable)

    log.mockRestore()
  })

  it('have support invalid locale with invalid value', () => {
    const log = vi.spyOn(console, 'log').mockImplementation(() => {})

    render(
      <NumberFormatBase locale="else" decimals={2}>
        invalid
      </NumberFormatBase>
    )

    expect(document.querySelector(displaySelector).textContent).toBe(
      'invalid'
    )

    expect(
      document.querySelector(ariaSelector).getAttribute('data-text')
    ).toBe('N/A')

    log.mockRestore()
  })

  it('have to match currency with large decimals', () => {
    render(<Component value="5000.0099" currency />)
    expect(document.querySelector(displaySelector).textContent).toBe(
      '5 000,01 kr'
    )
  })

  it('will show copy advice', () => {
    render(<Component value={-value} currency />)

    expect(document.querySelector('span').classList).not.toContain(
      'dnb-number-format--selected'
    )

    expect(document.querySelector('.dnb-tooltip')).not.toBeInTheDocument()

    fireEvent.click(document.querySelector('.dnb-number-format__visible'))
    fireEvent.copy(document.querySelector('.dnb-number-format__selection'))

    expect(document.querySelector('.dnb-tooltip')).toBeInTheDocument()
  })

  it('announces the copy advice without describing the number with it', async () => {
    render(<Component value={-value} currency />)

    fireEvent.click(document.querySelector('.dnb-number-format__visible'))
    fireEvent.copy(document.querySelector('.dnb-number-format__selection'))

    await waitFor(() => {
      expect(document.querySelector('.dnb-aria-live')).toHaveTextContent(
        'Kopiert'
      )
    })
    expect(
      document
        .querySelector('.dnb-number-format')
        .hasAttribute('aria-describedby')
    ).toBe(false)
  })

  it('passes triggerOffset to the copy tooltip', () => {
    const triggerOffsets: Array<number | undefined> = []
    const originalTooltip = TooltipModule.default
    const spy = vi
      .spyOn(TooltipModule, 'default')
      .mockImplementation((props) => {
        triggerOffsets.push(props.triggerOffset)
        return originalTooltip(props)
      })

    try {
      render(<Component value={-value} currency />)

      expect(document.querySelector('.dnb-tooltip')).toBeNull()

      fireEvent.click(
        document.querySelector('.dnb-number-format__visible')
      )
      fireEvent.copy(
        document.querySelector('.dnb-number-format__selection')
      )

      expect(triggerOffsets).toContain(8)
    } finally {
      spy.mockRestore()
    }
  })

  it('has valid selected number', () => {
    const { rerender } = render(<Component value={-value} currency />)

    expect(document.querySelector('span').classList).not.toContain(
      'dnb-number-format--selected'
    )

    expect(document.activeElement).toBe(document.body)

    fireEvent.click(document.querySelector('.dnb-number-format__visible'))

    expect(document.activeElement).toBe(
      document.querySelector('.dnb-number-format__selection')
    )
    expect(document.querySelector('span').classList).toContain(
      'dnb-number-format--selected'
    )

    const { cleanedValue: noVal } = formatCurrency(-value, {
      returnAria: true,
    }) as NumberFormatReturnValue
    expect(
      document.querySelector('.dnb-number-format__selection').textContent
    ).toBe(noVal)
    expect(window.getSelection().toString()).toBe('1234.56') // Hack! Having there the "cleanedNumber" would be optimal.
    expect(window.getSelection().rangeCount).toBe(1)

    rerender(<Component value={-value} currency locale="en-GB" />)

    const { cleanedValue: enVal } = formatCurrency(-value, {
      locale: 'en-GB',
      returnAria: true,
    }) as NumberFormatReturnValue

    expect(
      document.querySelector('.dnb-number-format__selection').textContent
    ).toBe(enVal)

    fireEvent.blur(document.querySelector('.dnb-number-format__selection'))

    expect(document.querySelector('span').classList).not.toContain(
      'dnb-number-format--selected'
    )
  })

  it('have to match currency with currencyPosition="after"', () => {
    const { rerender } = render(
      <Component value={-value} currency currencyPosition="after" />
    )

    expect(document.querySelector(displaySelector).textContent).toBe(
      '−12 345 678,99 kr'
    )

    expect(
      document.querySelector(ariaSelector).getAttribute('data-text')
    ).toBe('−12 345 678,99 kroner')

    rerender(
      <Component
        value={-value}
        currency
        currencyPosition="after"
        locale="en-GB"
      />
    )

    expect(document.querySelector(displaySelector).textContent).toBe(
      '−12,345,678.99 NOK'
    )

    expect(
      document.querySelector(ariaSelector).getAttribute('data-text')
    ).toBe('−12,345,678.99 kroner')

    rerender(
      <Component
        value={-value}
        currency
        locale="en-GB"
        currencyPosition="after"
        currencyDisplay="code"
      />
    )

    expect(document.querySelector(displaySelector).textContent).toBe(
      '−12,345,678.99 NOK'
    )

    rerender(
      <Component
        value={-value}
        currency
        locale="no"
        currencyPosition="before"
        currencyDisplay="code"
      />
    )

    expect(document.querySelector(displaySelector).textContent).toBe(
      'NOK −12 345 678,99'
    )
  })

  it('have to match currency with currencyPosition="before"', () => {
    const { rerender } = render(
      <Component value={-value} currency currencyPosition="before" />
    )

    expect(document.querySelector(displaySelector).textContent).toBe(
      'kr −12 345 678,99'
    )

    expect(
      document.querySelector(ariaSelector).getAttribute('data-text')
    ).toBe('−12 345 678,99 kroner')

    rerender(
      <Component
        value={-value}
        currency
        currencyPosition="before"
        locale="en-GB"
      />
    )

    expect(document.querySelector(displaySelector).textContent).toBe(
      '−NOK\u00A012,345,678.99'
    )

    expect(
      document.querySelector(ariaSelector).getAttribute('data-text')
    ).toBe('−12,345,678.99 kroner')

    rerender(
      <Component
        value={-value}
        currency
        currencyPosition="before"
        locale="en-GB"
      />
    )

    expect(document.querySelector(displaySelector).textContent).toBe(
      '−NOK\u00A012,345,678.99'
    )

    rerender(
      <Component
        value={-value}
        currency
        currencyPosition="after"
        currencyDisplay="code"
        locale="no"
      />
    )

    expect(document.querySelector(displaySelector).textContent).toBe(
      '−12 345 678,99 NOK'
    )
  })

  it('have to match currency under 100.000', () => {
    render(<Component value={-12345.95} currency />)

    expect(document.querySelector(displaySelector).textContent).toBe(
      '−12 345,95 kr'
    )

    expect(
      document.querySelector(ariaSelector).getAttribute('data-text')
    ).toBe('−12345,95 kroner')
  })

  it('have to match currency with no decimals', () => {
    render(<Component value={-12345.99} currency decimals={0} />)

    expect(document.querySelector(displaySelector).textContent).toBe(
      '−12 346 kr'
    )

    expect(
      document.querySelector(ariaSelector).getAttribute('data-text')
    ).toBe('−12346 kroner')
  })

  it('should yield strict zero when value gets rounded to zero because of decimals=0', () => {
    render(<NumberFormatBase value={-0.2} decimals={0} />)
    expect(document.querySelector('.dnb-number-format').textContent).toBe(
      '0'
    )
  })

  it('should yield strict zero (no minus) currency when value gets rounded to zero because of decimals=0', () => {
    render(<NumberFormatBase value={-0.2} currency decimals={0} />)
    expect(document.querySelector('.dnb-number-format').textContent).toBe(
      '0 kr'
    )
  })

  it('should yield strict zero (no minus) currency when value gets rounded to zero because of decimals=0 and locale is en-GB', () => {
    render(
      <NumberFormatBase
        value={-0.2}
        currency="SEK"
        locale="en-GB"
        decimals={0}
      />
    )
    expect(document.querySelector('.dnb-number-format').textContent).toBe(
      'SEK\u00A00'
    )
  })

  it('should yield strict (no minus) zero percent when value gets rounded to zero because of decimals=0', () => {
    const { rerender } = render(
      <NumberFormat.Percent value={-0.2} decimals={0} />
    )
    expect(document.querySelector('.dnb-number-format').textContent).toBe(
      '0 %'
    )

    rerender(
      <NumberFormat.Percent value={-0.2} decimals={0} locale="en-GB" />
    )
    expect(document.querySelector('.dnb-number-format').textContent).toBe(
      '0%'
    )
  })

  it('should render minus on decimal numbers when value is negative', () => {
    render(<Component value={-0.9} />)
    const element = document.querySelector('.dnb-number-format')
    expect(element.textContent).toBe('−0,9')
  })

  it('should not render minus when value is zero', () => {
    render(<Component value={-0} />)
    const element = document.querySelector('.dnb-number-format')
    expect(element.textContent).toBe('0')
  })

  it('should not render minus when value gets rounded to zero by the default decimals', () => {
    render(<NumberFormat.Currency value={-0.004} />)

    expect(document.querySelector(displaySelector).textContent).toBe(
      '0,00 kr'
    )
    expect(
      document.querySelector(ariaSelector).getAttribute('data-text')
    ).toBe('0,00 kroner')
  })

  it('have to match phone number', () => {
    render(
      <NumberFormat.PhoneNumber>+47 99999999</NumberFormat.PhoneNumber>
    )
    expect(document.querySelector(displaySelector).textContent).toBe(
      '+47 99 99 99 99'
    )
  })

  it('have to render link with tel: href by default', () => {
    render(<NumberFormat.PhoneNumber link value="99999999" />)
    const anchor = document.querySelector('a.dnb-anchor')
    expect(anchor).toBeInTheDocument()
    expect(anchor.getAttribute('href')).toBe('tel:99999999')
  })

  it('have to render link with sms: href when link="sms"', () => {
    render(<NumberFormat.PhoneNumber link="sms" value="99999999" />)
    const anchor = document.querySelector('a.dnb-anchor')
    expect(anchor).toBeInTheDocument()
    expect(anchor.getAttribute('href')).toBe('sms:99999999')
  })

  it('should render phone link with clean digits in href', () => {
    render(<NumberFormat.PhoneNumber link value="+47 99 99 99 99" />)
    const anchor = document.querySelector('a.dnb-anchor')
    expect(anchor).toBeInTheDocument()
    expect(anchor.getAttribute('href')).toBe('tel:+4799999999')
    expect(anchor.textContent).toBe('+47 99 99 99 99')
  })

  it('should sanitize href to only contain digits and +', () => {
    render(<NumberFormat.PhoneNumber link value="+47 12345;ext=1234" />)
    const anchor = document.querySelector('a.dnb-anchor')
    expect(anchor.getAttribute('href')).toBe('tel:+47123451234')
  })

  it('should give the phone link an accessible name', async () => {
    const { container } = render(
      <NumberFormat.PhoneNumber link value="99999999" />
    )
    const anchor = document.querySelector('a.dnb-anchor')
    expect(anchor).toHaveAttribute('aria-label', '99 99 99 99')
    expect(await axeComponent(container)).toHaveNoViolations()
  })

  it('should use the number given as children for the phone link', () => {
    render(
      <NumberFormat.PhoneNumber link>99999999</NumberFormat.PhoneNumber>
    )
    const anchor = document.querySelector('a.dnb-anchor')
    expect(anchor).toHaveAttribute('aria-label', '99 99 99 99')
    expect(anchor.getAttribute('href')).toBe('tel:99999999')
  })

  it('should include srLabel, prefix and suffix in the phone link name', () => {
    render(
      <NumberFormat.PhoneNumber
        link
        value="99999999"
        srLabel="Call"
        prefix="Tel:"
        suffix={() => <i>(mobile)</i>}
      />
    )
    const anchor = document.querySelector('a.dnb-anchor')
    expect(anchor).toHaveAttribute(
      'aria-label',
      'Call Tel: 99 99 99 99 (mobile)'
    )
  })

  it('have to match bank account number', () => {
    const { rerender } = render(
      <NumberFormat.BankAccountNumber>
        20001234567
      </NumberFormat.BankAccountNumber>
    )
    expect(document.querySelector(displaySelector).textContent).toBe(
      '2000 12 34567'
    )
    expect(
      document.querySelector(ariaSelector).getAttribute('data-text')
    ).toBe('2 0 0 0 1 2 3 4 5 6 7')

    // also check the formatting with one digit less
    rerender(<NumberFormat.BankAccountNumber value="2000123456" />)

    expect(document.querySelector(displaySelector).textContent).toBe(
      '2000 12 3456'
    )
    expect(
      document.querySelector(ariaSelector).getAttribute('data-text')
    ).toBe('2 0 0 0 1 2 3 4 5 6')
  })

  it('have to match national identification number', () => {
    render(
      <NumberFormat.NationalIdentityNumber>
        18089212345
      </NumberFormat.NationalIdentityNumber>
    )
    expect(document.querySelector(displaySelector).textContent).toBe(
      '180892 12345'
    )
    expect(
      document.querySelector(ariaSelector).getAttribute('data-text')
    ).toBe('18 08 92 1 2 3 4 5')
  })

  it('have to match organization number', () => {
    render(
      <NumberFormat.OrganizationNumber suffix="MVA">
        123456789
      </NumberFormat.OrganizationNumber>
    )
    expect(document.querySelector(displaySelector).textContent).toBe(
      '123 456 789 MVA'
    )
    expect(
      document.querySelector(ariaSelector).getAttribute('data-text')
    ).toBe('1 2 3 4 5 6 7 8 9 MVA')
  })

  it('have to handle prefix and suffix', () => {
    render(
      <Component prefix={<span>prefix</span>} suffix={<span>suffix</span>}>
        123456789.5
      </Component>
    )
    expect(document.querySelector(displaySelector).textContent).toBe(
      'prefix 123 456 789,5 suffix'
    )
    expect(
      document.querySelector(ariaSelector).getAttribute('data-text')
    ).toBe('prefix 123 456 789,5 suffix')
  })

  it('omits space before suffix when suffix starts with slash', () => {
    render(<Component value={123} suffix="/mnd" />)
    expect(document.querySelector(displaySelector).textContent).toBe(
      '123/mnd'
    )
    expect(
      document.querySelector(ariaSelector).getAttribute('data-text')
    ).toBe('123/mnd')
  })

  it('attaches the helper class names when prefix/suffix are elements', () => {
    render(
      <Component
        prefix={<span className="custom-prefix">custom</span>}
        suffix={<span className="custom-suffix">tail</span>}
        value={value}
      />
    )

    const prefixElement = document.querySelector(
      '.dnb-number-format__prefix'
    )
    expect(prefixElement).toBeTruthy()
    expect(prefixElement.classList).toContain('custom-prefix')

    const suffixElement = document.querySelector(
      '.dnb-number-format__suffix'
    )
    expect(suffixElement).toBeTruthy()
    expect(suffixElement.classList).toContain('custom-suffix')
  })

  it('will prefix aria-label with "srLabel" when given', () => {
    render(<Component value={-value} currency srLabel="Total:" />)
    expect(
      document.querySelector(ariaSelector).getAttribute('data-text')
    ).toBe('Total: −12 345 678,99 kroner')
    expect(
      document.querySelector('.dnb-number-format').textContent
    ).toContain('−12 345 678,99 kr')
  })

  it('will support "srLabel" given in a jsx element', () => {
    render(
      <Component value={-value} currency srLabel={<span>Total:</span>} />
    )
    expect(
      document.querySelector(ariaSelector).getAttribute('data-text')
    ).toBe('Total: −12 345 678,99 kroner')
    expect(
      document.querySelector('.dnb-number-format').textContent
    ).toContain('−12 345 678,99 kr')
  })

  it('will have aria-hidden on the visual element', () => {
    render(<Component value={-value} currency />)
    expect(
      document.querySelector('.dnb-number-format__visible')
    ).toHaveAttribute('aria-hidden', 'true')
  })

  it('will set aria-hidden to false on mouse over', () => {
    render(<Component value={-value} currency />)

    const element = document.querySelector('.dnb-number-format__visible')

    fireEvent.mouseOver(element)
    expect(element).toHaveAttribute('aria-hidden', 'false')

    fireEvent.mouseLeave(element)
    expect(element).toHaveAttribute('aria-hidden', 'true')
  })

  it('will set aria-hidden to false on mouse over when onMouseEnter and onMouseLeave are given', () => {
    const onMouseEnter = vi.fn()
    const onMouseLeave = vi.fn()
    render(
      <Component
        value={-value}
        currency
        onMouseEnter={onMouseEnter}
        onMouseLeave={onMouseLeave}
      />
    )

    const element = document.querySelector('.dnb-number-format__visible')

    fireEvent.mouseOver(element)
    expect(element).toHaveAttribute('aria-hidden', 'false')
    expect(onMouseEnter).toHaveBeenCalledTimes(1)

    fireEvent.mouseLeave(element)
    expect(element).toHaveAttribute('aria-hidden', 'true')
    expect(onMouseLeave).toHaveBeenCalledTimes(1)
  })

  it('will keep its own classes when a tooltip is given', () => {
    render(<Component value={-value} currency tooltip="Tooltip content" />)

    expect(document.querySelector('.dnb-tooltip__wrapper')).toHaveClass(
      'dnb-number-format',
      'dnb-number-format--currency'
    )
  })

  it('will show the tooltip on hover and set the given ref when a ref is given', async () => {
    const ref = createRef<HTMLElement>()
    render(
      <Component value={-value} tooltip="Tooltip content" ref={ref} />
    )

    const element = document.querySelector<HTMLElement>(
      '.dnb-number-format'
    )
    expect(ref.current).toBe(element)

    await userEvent.hover(element)

    await waitFor(() => {
      expect(
        document.querySelector('.dnb-tooltip--active')
      ).toBeInTheDocument()
    })
  })

  it('will render selection value on click event', () => {
    render(<Component value={-value} currency />)

    expect(
      document.querySelector('.dnb-number-format__selection').textContent
    ).toBe('')

    fireEvent.click(document.querySelector('.dnb-number-format__visible'))

    expect(
      document.querySelector('.dnb-number-format__selection').textContent
    ).toBe('-12345678,99 kr')

    fireEvent.blur(document.querySelector('.dnb-number-format__selection'))

    expect(
      document.querySelector('.dnb-number-format__selection').textContent
    ).toBe('')
  })

  it('will not render selection element when copySelection="false"', () => {
    render(<Component value={-value} currency copySelection={false} />)

    expect(
      document.querySelector('.dnb-number-format__selection')
    ).not.toBeInTheDocument()
  })

  it('percent should respect options like maximumFractionDigits', () => {
    const { rerender } = render(
      <NumberFormat.Percent options={{ maximumFractionDigits: 2 }}>
        12.3456
      </NumberFormat.Percent>
    )

    expect(
      document.querySelector('.dnb-number-format__visible').textContent
    ).toBe('12,35 %')

    rerender(
      <NumberFormat.Percent
        rounding="omit"
        options={{ maximumFractionDigits: 2 }}
      >
        12.3456
      </NumberFormat.Percent>
    )

    expect(
      document.querySelector('.dnb-number-format__visible').textContent
    ).toBe('12,34 %')

    rerender(
      <NumberFormat.Percent options={{ maximumFractionDigits: 2 }}>
        12
      </NumberFormat.Percent>
    )

    expect(
      document.querySelector('.dnb-number-format__visible').textContent
    ).toBe('12 %')

    rerender(
      <NumberFormat.Percent
        options={{ minimumFractionDigits: 1, maximumFractionDigits: 2 }}
      >
        12
      </NumberFormat.Percent>
    )

    expect(
      document.querySelector('.dnb-number-format__visible').textContent
    ).toBe('12,0 %')

    rerender(<NumberFormat.Percent>12</NumberFormat.Percent>)

    expect(
      document.querySelector('.dnb-number-format__visible').textContent
    ).toBe('12 %')

    expect(
      document.querySelector('.dnb-number-format__visible').textContent
    ).toBe('12 %')

    rerender(<NumberFormat.Percent decimals={2}>12</NumberFormat.Percent>)

    expect(
      document.querySelector('.dnb-number-format__visible').textContent
    ).toBe('12,00 %')

    rerender(
      <NumberFormat.Percent decimals={2}>12.3456</NumberFormat.Percent>
    )

    expect(
      document.querySelector('.dnb-number-format__visible').textContent
    ).toBe('12,35 %')

    rerender(
      <NumberFormat.Percent rounding="omit" decimals={2}>
        12.3456
      </NumberFormat.Percent>
    )

    expect(
      document.querySelector('.dnb-number-format__visible').textContent
    ).toBe('12,34 %')
  })

  it('currency should respect options like maximumFractionDigits', () => {
    const { rerender } = render(
      <Component currency options={{ maximumFractionDigits: 2 }}>
        12.3456
      </Component>
    )

    expect(
      document.querySelector('.dnb-number-format__visible').textContent
    ).toBe('12,35 kr')

    rerender(
      <Component
        currency
        rounding="omit"
        options={{ maximumFractionDigits: 2 }}
      >
        12.3456
      </Component>
    )

    expect(
      document.querySelector('.dnb-number-format__visible').textContent
    ).toBe('12,34 kr')

    rerender(
      <Component currency options={{ maximumFractionDigits: 2 }}>
        12
      </Component>
    )

    expect(
      document.querySelector('.dnb-number-format__visible').textContent
    ).toBe('12,00 kr')

    rerender(<Component currency>12</Component>)

    expect(
      document.querySelector('.dnb-number-format__visible').textContent
    ).toBe('12,00 kr')

    expect(
      document.querySelector('.dnb-number-format__visible').textContent
    ).toBe('12,00 kr')

    rerender(
      <Component currency decimals={2}>
        12
      </Component>
    )

    expect(
      document.querySelector('.dnb-number-format__visible').textContent
    ).toBe('12,00 kr')

    rerender(
      <Component currency decimals={2}>
        12.3456
      </Component>
    )

    expect(
      document.querySelector('.dnb-number-format__visible').textContent
    ).toBe('12,35 kr')

    rerender(
      <Component currency rounding="omit" decimals={2}>
        12.3456
      </Component>
    )

    expect(
      document.querySelector('.dnb-number-format__visible').textContent
    ).toBe('12,34 kr')
  })

  it('should show dashes when number is invalid', () => {
    const { rerender } = render(<Component currency>invalid</Component>)

    expect(document.querySelector(displaySelector).textContent).toBe(
      '– kr'
    )
    expect(
      document.querySelector(ariaSelector).getAttribute('data-text')
    ).toBe('Ikke tilgjengelig')

    rerender(<NumberFormat.Percent>invalid</NumberFormat.Percent>)

    expect(document.querySelector(displaySelector).textContent).toBe('– %')
    expect(
      document.querySelector(ariaSelector).getAttribute('data-text')
    ).toBe('Ikke tilgjengelig')

    rerender(<Component locale="en-GB">invalid</Component>)

    expect(document.querySelector(displaySelector).textContent).toBe('–')
    expect(
      document.querySelector(ariaSelector).getAttribute('data-text')
    ).toBe('Not available')
  })

  it('should validate with ARIA rules', async () => {
    const Comp = render(
      <Component value={-value} currency srLabel="Total:" />
    )
    expect(await axeComponent(Comp)).toHaveNoViolations()
  })

  describe('skeleton', () => {
    it.each([
      [
        'the skeleton prop',
        <Component
          key="prop"
          value={value}
          selectAll
          tooltip="Tooltip"
          skeleton
        />,
      ],
      [
        'the Provider',
        <Provider key="provider" skeleton>
          <Component value={value} selectAll tooltip="Tooltip" />
        </Provider>,
      ],
    ])(
      'should not be focusable, select or show the tooltip when skeleton is set by %s',
      async (_, jsx) => {
        render(jsx)

        const comp = document.querySelector<HTMLElement>(
          '.dnb-number-format'
        )
        const number = document.querySelector(
          '.dnb-number-format__visible'
        )

        expect(comp).not.toHaveAttribute('tabindex')

        await userEvent.tab()
        expect(document.body).toHaveFocus()

        fireEvent.click(number)
        fireEvent.contextMenu(number)
        expect(comp).not.toHaveClass('dnb-number-format--selected')
        expect(
          document.querySelector('.dnb-number-format__selection')
        ).toHaveTextContent('')

        await userEvent.hover(comp)
        await act(() => new Promise((resolve) => setTimeout(resolve, 400)))
        expect(
          document.querySelector('.dnb-tooltip--active')
        ).not.toBeInTheDocument()
      }
    )

    it('should stay interactive when skeleton is false', () => {
      render(
        <Provider skeleton>
          <Component
            value={value}
            selectAll
            tooltip="Tooltip"
            skeleton={false}
          />
        </Provider>
      )

      const comp = document.querySelector('.dnb-number-format')
      expect(comp).toHaveAttribute('tabindex', '0')

      fireEvent.click(
        document.querySelector('.dnb-number-format__visible')
      )
      expect(comp).toHaveClass('dnb-number-format--selected')
    })

    it('should not put the busy aria-label on the span', async () => {
      const Comp = render(
        <Component value={value} selectAll tooltip="Tooltip" skeleton />
      )

      const comp = document.querySelector('.dnb-number-format')
      expect(comp).not.toHaveAttribute('aria-label')
      expect(comp).toHaveAttribute('aria-disabled', 'true')
      expect(await axeComponent(Comp)).toHaveNoViolations()
    })
  })

  it('should not select all if selectAll is false', async () => {
    render(<NumberFormatBase selectAll={false} value={1234568} />)

    const comp = document.querySelector('.dnb-number-format')
    const number = document.querySelector('.dnb-number-format__visible')
    const selection = document.querySelector(
      '.dnb-number-format__selection'
    )

    expect(comp).not.toHaveClass('dnb-number-format--select-all')

    await userEvent.click(number)

    expect(comp).not.toHaveClass('dnb-number-format--selected')
    expect(selection).toHaveTextContent('')
  })

  it('calls focus with preventScroll when selecting', async () => {
    render(<NumberFormatBase selectAll value={1234568} />)

    const number = document.querySelector('.dnb-number-format__visible')
    const selection = document.querySelector(
      '.dnb-number-format__selection'
    ) as HTMLElement

    // Spy on the selection element's focus method
    const focusSpy = vi.spyOn(selection, 'focus')

    await userEvent.click(number)

    // Wait for the focus to be called (it happens in setState callback)
    await waitFor(() => {
      expect(focusSpy).toHaveBeenCalledWith({ preventScroll: true })
    })

    focusSpy.mockRestore()
  })

  it('removes every outside click listener it adds when copySelection is false', () => {
    const addEventListener = vi.spyOn(document, 'addEventListener')
    const removeEventListener = vi.spyOn(document, 'removeEventListener')
    const countMouseDown = (spy: typeof addEventListener) =>
      spy.mock.calls.filter(([type]) => type === 'mousedown').length

    const { unmount } = render(
      <NumberFormatBase selectAll copySelection={false} value={1234568} />
    )
    const number = document.querySelector('.dnb-number-format__visible')

    for (let i = 0; i < 3; i++) {
      window.getSelection().removeAllRanges()
      fireEvent.click(number)
      fireEvent.mouseDown(document.body)
    }

    unmount()

    expect(countMouseDown(addEventListener)).toBe(3)
    expect(countMouseDown(removeEventListener)).toBe(3)

    addEventListener.mockRestore()
    removeEventListener.mockRestore()
  })

  it('should not call setFocus on touch devices', async () => {
    // Simulate touch device
    document.documentElement.setAttribute('data-whatintent', 'touch')

    render(<NumberFormatBase selectAll value={1234568} />)

    const comp = document.querySelector('.dnb-number-format')
    const number = document.querySelector('.dnb-number-format__visible')
    const selection = document.querySelector(
      '.dnb-number-format__selection'
    ) as HTMLElement

    // Spy on the selection element's focus method
    const focusSpy = vi.spyOn(selection, 'focus')

    await userEvent.click(number)

    // Wait a bit to ensure setFocus would have been called if it was going to be
    await waitFor(
      () => {
        // On touch devices, setFocus should NOT be called
        expect(focusSpy).not.toHaveBeenCalled()
        expect(comp).not.toHaveClass('dnb-number-format--selected')
        expect(selection).toHaveTextContent('')
      },
      { timeout: 100 }
    )

    focusSpy.mockRestore()

    // Clean up
    document.documentElement.removeAttribute('data-whatintent')
  })

  it('should not call setFocus when text is already selected', async () => {
    render(<NumberFormatBase selectAll value={1234568} />)

    const comp = document.querySelector('.dnb-number-format')
    const number = document.querySelector('.dnb-number-format__visible')
    const selection = document.querySelector(
      '.dnb-number-format__selection'
    ) as HTMLElement

    // Spy on the selection element's focus method
    const focusSpy = vi.spyOn(selection, 'focus')

    // Initially, component should not be selected
    expect(comp).not.toHaveClass('dnb-number-format--selected')
    expect(selection).toHaveTextContent('')

    // Create a selection on another element to simulate existing text selection
    const testElement = document.createElement('div')
    testElement.textContent = 'Some selected text'
    document.body.appendChild(testElement)

    try {
      const range = document.createRange()
      range.selectNodeContents(testElement)
      const windowSelection = window.getSelection()
      windowSelection.removeAllRanges()
      windowSelection.addRange(range)

      // Verify that hasSelectedText returns true
      expect(windowSelection.toString().length).toBeGreaterThan(0)

      await userEvent.click(number)

      // When text is already selected, setFocus should NOT be called
      // This test will fail if !hasSelectedText() check is removed from onClickHandler
      await waitFor(() => {
        expect(focusSpy).not.toHaveBeenCalled()
        expect(comp).not.toHaveClass('dnb-number-format--selected')
        expect(selection).toHaveTextContent('')
      })

      focusSpy.mockRestore()
    } finally {
      // Clean up
      window.getSelection().removeAllRanges()
      document.body.removeChild(testElement)
    }
  })

  describe('onContextMenuHandler', () => {
    it('should call setFocus on context menu when no text is selected', async () => {
      render(<NumberFormatBase value={1234568} />)

      const comp = document.querySelector('.dnb-number-format')
      const number = document.querySelector('.dnb-number-format__visible')
      const selection = document.querySelector(
        '.dnb-number-format__selection'
      ) as HTMLElement

      // Spy on the selection element's focus method
      const focusSpy = vi.spyOn(selection, 'focus')

      // Initially, component should not be selected
      expect(comp).not.toHaveClass('dnb-number-format--selected')
      expect(selection).toHaveTextContent('')

      // Trigger context menu (right-click)
      fireEvent.contextMenu(number)

      await waitFor(() => {
        expect(focusSpy).toHaveBeenCalledWith({ preventScroll: true })
        expect(comp).toHaveClass('dnb-number-format--selected')
      })

      focusSpy.mockRestore()
    })

    it('should not call setFocus on context menu when text is already selected', async () => {
      render(<NumberFormatBase value={1234568} />)

      const comp = document.querySelector('.dnb-number-format')
      const number = document.querySelector('.dnb-number-format__visible')
      const selection = document.querySelector(
        '.dnb-number-format__selection'
      ) as HTMLElement

      // Spy on the selection element's focus method
      const focusSpy = vi.spyOn(selection, 'focus')

      // Create a selection on another element to simulate existing text selection
      const testElement = document.createElement('div')
      testElement.textContent = 'Some selected text'
      document.body.appendChild(testElement)

      try {
        const range = document.createRange()
        range.selectNodeContents(testElement)
        const windowSelection = window.getSelection()
        windowSelection.removeAllRanges()
        windowSelection.addRange(range)

        // Verify that hasSelectedText returns true
        expect(windowSelection.toString().length).toBeGreaterThan(0)

        // Trigger context menu (right-click)
        fireEvent.contextMenu(number)

        // When text is already selected, setFocus should NOT be called
        await waitFor(() => {
          expect(focusSpy).not.toHaveBeenCalled()
          expect(comp).not.toHaveClass('dnb-number-format--selected')
          expect(selection).toHaveTextContent('')
        })

        focusSpy.mockRestore()
      } finally {
        // Clean up
        window.getSelection().removeAllRanges()
        document.body.removeChild(testElement)
      }
    })

    it('should clear existing timeout when context menu is triggered multiple times', async () => {
      render(<NumberFormatBase selectAll value={1234568} />)

      const comp = document.querySelector('.dnb-number-format')
      const number = document.querySelector('.dnb-number-format__visible')
      const selection = document.querySelector(
        '.dnb-number-format__selection'
      ) as HTMLElement

      // Spy on the selection element's focus method
      const focusSpy = vi.spyOn(selection, 'focus')

      // Trigger context menu first time
      fireEvent.contextMenu(number)

      // Trigger context menu again - this should clear the previous timeout
      fireEvent.contextMenu(number)

      // Trigger context menu third time - this should clear the previous timeout
      fireEvent.contextMenu(number)

      // Wait for the state to settle
      await waitFor(() => {
        expect(comp).toHaveClass('dnb-number-format--selected')
        // Only the last timeout should have fired, so focus should be called once
        expect(focusSpy).toHaveBeenCalledTimes(1)
        expect(focusSpy).toHaveBeenCalledWith({ preventScroll: true })
      })

      focusSpy.mockRestore()
    })
  })

  describe('rounding', () => {
    it('should support "omit"', () => {
      render(
        <NumberFormatBase
          rounding="omit"
          value={123456.789}
          decimals={2}
        />
      )
      expect(
        document.querySelector('.dnb-number-format')
      ).toHaveTextContent('123 456,78') // without omit it would equal to 123 456,79
    })

    it('should support "half-even"', () => {
      render(<NumberFormatBase rounding="half-even" value={2.5} />)
      expect(
        document.querySelector('.dnb-number-format')
      ).toHaveTextContent('2')
    })
  })

  describe('signDisplay', () => {
    it('should support "auto" (default)', () => {
      const { rerender } = render(<NumberFormatBase value={1234} />)
      expect(
        document.querySelector('.dnb-number-format').textContent
      ).toBe('1\u00A0234')

      rerender(<NumberFormatBase value={-1234} />)
      expect(
        document.querySelector('.dnb-number-format').textContent
      ).toBe('−1\u00A0234')
    })

    it('should support "always"', () => {
      const { rerender } = render(
        <NumberFormatBase signDisplay="always" value={1234} />
      )
      expect(
        document.querySelector('.dnb-number-format').textContent
      ).toBe('+1\u00A0234')

      rerender(<NumberFormatBase signDisplay="always" value={-1234} />)
      expect(
        document.querySelector('.dnb-number-format').textContent
      ).toBe('−1\u00A0234')

      rerender(<NumberFormatBase signDisplay="always" value={0} />)
      expect(
        document.querySelector('.dnb-number-format').textContent
      ).toBe('+0')
    })

    it('should support "exceptZero"', () => {
      const { rerender } = render(
        <NumberFormatBase signDisplay="exceptZero" value={1234} />
      )
      expect(
        document.querySelector('.dnb-number-format').textContent
      ).toBe('+1\u00A0234')

      rerender(<NumberFormatBase signDisplay="exceptZero" value={-1234} />)
      expect(
        document.querySelector('.dnb-number-format').textContent
      ).toBe('−1\u00A0234')

      rerender(<NumberFormatBase signDisplay="exceptZero" value={0} />)
      expect(
        document.querySelector('.dnb-number-format')
      ).toHaveTextContent('0')
    })

    it('should support "never"', () => {
      const { rerender } = render(
        <NumberFormatBase signDisplay="never" value={1234} />
      )
      expect(
        document.querySelector('.dnb-number-format').textContent
      ).toBe('1\u00A0234')

      rerender(<NumberFormatBase signDisplay="never" value={-1234} />)
      expect(
        document.querySelector('.dnb-number-format').textContent
      ).toBe('1\u00A0234')
    })

    it('should work with currency', () => {
      render(
        <NumberFormatBase signDisplay="always" currency value={1234} />
      )
      expect(
        document.querySelector('.dnb-number-format').textContent
      ).toBe('+1\u00A0234,00 kr')
    })

    it('should work with percent', () => {
      render(<NumberFormat.Percent signDisplay="always" value={12.34} />)
      expect(
        document.querySelector('.dnb-number-format').textContent
      ).toBe('+12,34\u00A0%')
    })
  })

  describe('handles absent values', () => {
    it('when default', () => {
      const { rerender } = render(<Component value={''} />)
      expect(document.querySelector(displaySelector).textContent).toBe('–')

      rerender(<Component value={null} />)
      expect(document.querySelector(displaySelector).textContent).toBe('–')

      rerender(<Component value={undefined} />)
      expect(document.querySelector(displaySelector).textContent).toBe('–')

      rerender(<Component>{''}</Component>)
      expect(document.querySelector(displaySelector).textContent).toBe('–')

      rerender(<Component>{null}</Component>)
      expect(document.querySelector(displaySelector).textContent).toBe('–')

      rerender(<Component>{undefined}</Component>)
      expect(document.querySelector(displaySelector).textContent).toBe('–')
    })

    it('when prefix', () => {
      const { rerender } = render(<Component value={''} prefix="prefix" />)
      expect(document.querySelector(displaySelector).textContent).toBe(
        'prefix –'
      )

      rerender(<Component value={null} prefix="prefix" />)
      expect(document.querySelector(displaySelector).textContent).toBe(
        'prefix –'
      )

      rerender(<Component value={undefined} prefix="prefix" />)
      expect(document.querySelector(displaySelector).textContent).toBe(
        'prefix –'
      )

      rerender(<Component prefix="prefix">{''}</Component>)
      expect(document.querySelector(displaySelector).textContent).toBe(
        'prefix –'
      )

      rerender(<Component prefix="prefix">{null}</Component>)
      expect(document.querySelector(displaySelector).textContent).toBe(
        'prefix –'
      )

      rerender(<Component prefix="prefix">{undefined}</Component>)
      expect(document.querySelector(displaySelector).textContent).toBe(
        'prefix –'
      )
    })

    it('when suffix', () => {
      const { rerender } = render(<Component value={''} suffix="suffix" />)
      expect(document.querySelector(displaySelector).textContent).toBe(
        '– suffix'
      )

      rerender(<Component value={null} suffix="suffix" />)
      expect(document.querySelector(displaySelector).textContent).toBe(
        '– suffix'
      )

      rerender(<Component value={undefined} suffix="suffix" />)
      expect(document.querySelector(displaySelector).textContent).toBe(
        '– suffix'
      )

      rerender(<Component suffix="suffix">{''}</Component>)
      expect(document.querySelector(displaySelector).textContent).toBe(
        '– suffix'
      )

      rerender(<Component suffix="suffix">{null}</Component>)
      expect(document.querySelector(displaySelector).textContent).toBe(
        '– suffix'
      )

      rerender(<Component suffix="suffix">{undefined}</Component>)
      expect(document.querySelector(displaySelector).textContent).toBe(
        '– suffix'
      )
    })

    it('when decimals', () => {
      const { rerender } = render(<Component value={''} decimals={2} />)
      expect(document.querySelector(displaySelector).textContent).toBe('–')

      rerender(<Component value={null} decimals={2} />)
      expect(document.querySelector(displaySelector).textContent).toBe('–')

      rerender(<Component value={undefined} decimals={2} />)
      expect(document.querySelector(displaySelector).textContent).toBe('–')

      rerender(<Component decimals={2}>{''}</Component>)
      expect(document.querySelector(displaySelector).textContent).toBe('–')

      rerender(<Component decimals={2}>{null}</Component>)
      expect(document.querySelector(displaySelector).textContent).toBe('–')

      rerender(<Component decimals={2}>{undefined}</Component>)
      expect(document.querySelector(displaySelector).textContent).toBe('–')
    })

    it('when rounding', () => {
      const { rerender } = render(
        <Component value={''} rounding="half-even" />
      )
      expect(document.querySelector(displaySelector).textContent).toBe('–')

      rerender(<Component value={null} rounding="half-even" />)
      expect(document.querySelector(displaySelector).textContent).toBe('–')

      rerender(<Component value={undefined} rounding="half-even" />)
      expect(document.querySelector(displaySelector).textContent).toBe('–')

      rerender(<Component rounding="half-even">{''}</Component>)
      expect(document.querySelector(displaySelector).textContent).toBe('–')

      rerender(<Component rounding="half-even">{null}</Component>)
      expect(document.querySelector(displaySelector).textContent).toBe('–')

      rerender(<Component rounding="half-even">{undefined}</Component>)
      expect(document.querySelector(displaySelector).textContent).toBe('–')
    })

    it('when currency', () => {
      const { rerender } = render(<Component value={''} currency />)
      expect(document.querySelector(displaySelector).textContent).toBe(
        '– kr'
      )

      rerender(<Component value={null} currency />)
      expect(document.querySelector(displaySelector).textContent).toBe(
        '– kr'
      )

      rerender(<Component value={undefined} currency />)
      expect(document.querySelector(displaySelector).textContent).toBe(
        '– kr'
      )

      rerender(<Component currency>{''}</Component>)
      expect(document.querySelector(displaySelector).textContent).toBe(
        '– kr'
      )

      rerender(<Component currency>{null}</Component>)
      expect(document.querySelector(displaySelector).textContent).toBe(
        '– kr'
      )

      rerender(<Component currency>{undefined}</Component>)
      expect(document.querySelector(displaySelector).textContent).toBe(
        '– kr'
      )
    })

    it('when currency and currencyPosition', () => {
      const { rerender } = render(
        <Component value={''} currency currencyPosition="after" />
      )
      expect(document.querySelector(displaySelector).textContent).toBe(
        '– kr'
      )

      rerender(
        <Component value={null} currency currencyPosition="after" />
      )
      expect(document.querySelector(displaySelector).textContent).toBe(
        '– kr'
      )

      rerender(
        <Component value={undefined} currency currencyPosition="after" />
      )
      expect(document.querySelector(displaySelector).textContent).toBe(
        '– kr'
      )

      rerender(
        <Component currency currencyPosition="after">
          {''}
        </Component>
      )
      expect(document.querySelector(displaySelector).textContent).toBe(
        '– kr'
      )

      rerender(
        <Component currency currencyPosition="after">
          {null}
        </Component>
      )
      expect(document.querySelector(displaySelector).textContent).toBe(
        '– kr'
      )

      rerender(
        <Component currency currencyPosition="after">
          {undefined}
        </Component>
      )
      expect(document.querySelector(displaySelector).textContent).toBe(
        '– kr'
      )
    })

    it('when currency and currencyDisplay', () => {
      const { rerender } = render(
        <Component value={''} currency currencyDisplay="code" />
      )
      expect(document.querySelector(displaySelector).textContent).toBe(
        'NOK –'
      )

      rerender(<Component value={null} currency currencyDisplay="code" />)
      expect(document.querySelector(displaySelector).textContent).toBe(
        'NOK –'
      )

      rerender(
        <Component value={undefined} currency currencyDisplay="code" />
      )
      expect(document.querySelector(displaySelector).textContent).toBe(
        'NOK –'
      )

      rerender(
        <Component currency currencyDisplay="code">
          {''}
        </Component>
      )
      expect(document.querySelector(displaySelector).textContent).toBe(
        'NOK –'
      )

      rerender(
        <Component currency currencyDisplay="code">
          {null}
        </Component>
      )
      expect(document.querySelector(displaySelector).textContent).toBe(
        'NOK –'
      )

      rerender(
        <Component currency currencyDisplay="code">
          {undefined}
        </Component>
      )
      expect(document.querySelector(displaySelector).textContent).toBe(
        'NOK –'
      )
    })

    it('when percent', () => {
      const { rerender } = render(<NumberFormat.Percent value={''} />)
      expect(document.querySelector(displaySelector).textContent).toBe(
        '– %'
      )

      rerender(<NumberFormat.Percent value={null} />)
      expect(document.querySelector(displaySelector).textContent).toBe(
        '– %'
      )

      rerender(<NumberFormat.Percent value={undefined} />)
      expect(document.querySelector(displaySelector).textContent).toBe(
        '– %'
      )

      rerender(<NumberFormat.Percent>{''}</NumberFormat.Percent>)
      expect(document.querySelector(displaySelector).textContent).toBe(
        '– %'
      )

      rerender(<NumberFormat.Percent>{null}</NumberFormat.Percent>)
      expect(document.querySelector(displaySelector).textContent).toBe(
        '– %'
      )

      rerender(<NumberFormat.Percent>{undefined}</NumberFormat.Percent>)
      expect(document.querySelector(displaySelector).textContent).toBe(
        '– %'
      )
    })

    it('when ban', () => {
      const { rerender } = render(
        <NumberFormat.BankAccountNumber value={''} />
      )
      expect(document.querySelector(displaySelector).textContent).toBe('–')

      rerender(<NumberFormat.BankAccountNumber value={null} />)
      expect(document.querySelector(displaySelector).textContent).toBe('–')

      rerender(<NumberFormat.BankAccountNumber value={undefined} />)
      expect(document.querySelector(displaySelector).textContent).toBe('–')

      rerender(
        <NumberFormat.BankAccountNumber>
          {''}
        </NumberFormat.BankAccountNumber>
      )
      expect(document.querySelector(displaySelector).textContent).toBe('–')

      rerender(
        <NumberFormat.BankAccountNumber>
          {null}
        </NumberFormat.BankAccountNumber>
      )
      expect(document.querySelector(displaySelector).textContent).toBe('–')

      rerender(
        <NumberFormat.BankAccountNumber>
          {undefined}
        </NumberFormat.BankAccountNumber>
      )
      expect(document.querySelector(displaySelector).textContent).toBe('–')
    })

    it('when nin', () => {
      const { rerender } = render(
        <NumberFormat.NationalIdentityNumber value={''} />
      )
      expect(document.querySelector(displaySelector).textContent).toBe('–')

      rerender(<NumberFormat.NationalIdentityNumber value={null} />)
      expect(document.querySelector(displaySelector).textContent).toBe('–')

      rerender(<NumberFormat.NationalIdentityNumber value={undefined} />)
      expect(document.querySelector(displaySelector).textContent).toBe('–')

      rerender(
        <NumberFormat.NationalIdentityNumber>
          {''}
        </NumberFormat.NationalIdentityNumber>
      )
      expect(document.querySelector(displaySelector).textContent).toBe('–')

      rerender(
        <NumberFormat.NationalIdentityNumber>
          {null}
        </NumberFormat.NationalIdentityNumber>
      )
      expect(document.querySelector(displaySelector).textContent).toBe('–')

      rerender(
        <NumberFormat.NationalIdentityNumber>
          {undefined}
        </NumberFormat.NationalIdentityNumber>
      )
      expect(document.querySelector(displaySelector).textContent).toBe('–')
    })

    it('when org', () => {
      const { rerender } = render(
        <NumberFormat.OrganizationNumber value={''} />
      )
      expect(document.querySelector(displaySelector).textContent).toBe('–')

      rerender(<NumberFormat.OrganizationNumber value={null} />)
      expect(document.querySelector(displaySelector).textContent).toBe('–')

      rerender(<NumberFormat.OrganizationNumber value={undefined} />)
      expect(document.querySelector(displaySelector).textContent).toBe('–')

      rerender(
        <NumberFormat.OrganizationNumber>
          {''}
        </NumberFormat.OrganizationNumber>
      )
      expect(document.querySelector(displaySelector).textContent).toBe('–')

      rerender(
        <NumberFormat.OrganizationNumber>
          {null}
        </NumberFormat.OrganizationNumber>
      )
      expect(document.querySelector(displaySelector).textContent).toBe('–')

      rerender(
        <NumberFormat.OrganizationNumber>
          {undefined}
        </NumberFormat.OrganizationNumber>
      )
      expect(document.querySelector(displaySelector).textContent).toBe('–')
    })

    it('when phone', () => {
      const { rerender } = render(<NumberFormat.PhoneNumber value={''} />)
      expect(document.querySelector(displaySelector).textContent).toBe('–')

      rerender(<NumberFormat.PhoneNumber value={null} />)
      expect(document.querySelector(displaySelector).textContent).toBe('–')

      rerender(<NumberFormat.PhoneNumber value={undefined} />)
      expect(document.querySelector(displaySelector).textContent).toBe('–')

      rerender(<NumberFormat.PhoneNumber>{''}</NumberFormat.PhoneNumber>)
      expect(document.querySelector(displaySelector).textContent).toBe('–')

      rerender(<NumberFormat.PhoneNumber>{null}</NumberFormat.PhoneNumber>)
      expect(document.querySelector(displaySelector).textContent).toBe('–')

      rerender(
        <NumberFormat.PhoneNumber>{undefined}</NumberFormat.PhoneNumber>
      )
      expect(document.querySelector(displaySelector).textContent).toBe('–')
    })

    it('when clean', () => {
      const { rerender } = render(<Component value={''} clean />)
      expect(document.querySelector(displaySelector).textContent).toBe('–')

      rerender(<Component value={null} clean />)
      expect(document.querySelector(displaySelector).textContent).toBe('–')

      rerender(<Component value={undefined} clean />)
      expect(document.querySelector(displaySelector).textContent).toBe('–')

      rerender(<Component clean>{''}</Component>)
      expect(document.querySelector(displaySelector).textContent).toBe('–')

      rerender(<Component clean>{null}</Component>)
      expect(document.querySelector(displaySelector).textContent).toBe('–')

      rerender(<Component clean>{undefined}</Component>)
      expect(document.querySelector(displaySelector).textContent).toBe('–')
    })
  })
})

describe('NumberFormat compact', () => {
  const displaySelector =
    element + '.dnb-number-format .dnb-number-format__visible'
  const ariaSelector = element + '.dnb-number-format .dnb-sr-only'

  it('have to match default compact number', () => {
    render(<Component value={-value} compact decimals={1} />)
    expect(document.querySelector(displaySelector).textContent).toBe(
      '−12,3 mill.'
    )
    expect(
      document.querySelector(ariaSelector).getAttribute('data-text')
    ).toBe('−12,3 millioner')
  })

  it('have to match short compact number', () => {
    render(<Component value={-12345} compact="short" decimals={3} />)
    expect(document.querySelector(displaySelector).textContent).toBe(
      '−12,345k'
    )
    expect(
      document.querySelector(ariaSelector).getAttribute('data-text')
    ).toBe('−12,345 tusen')
  })

  it('have to match long compact number', () => {
    render(<Component value={-value} compact="long" decimals={3} />)
    expect(document.querySelector(displaySelector).textContent).toBe(
      '−12,346 millioner'
    )
    expect(
      document.querySelector(ariaSelector).getAttribute('data-text')
    ).toBe('−12,346 millioner')
  })

  it('have to match currency based compact number', () => {
    render(<Component value={-value} compact currency decimals={2} />)
    expect(document.querySelector(displaySelector).textContent).toBe(
      '−12,35 mill. kr'
    )
    expect(
      document.querySelector(ariaSelector).getAttribute('data-text')
    ).toBe('−12,35 millioner kroner')
  })

  it('have to match currency based compact number with custom currencyDisplay', () => {
    render(
      <Component
        compact="long"
        currency
        value={-value}
        decimals={3}
        currencyDisplay="name"
      />
    )
    expect(document.querySelector(displaySelector).textContent).toBe(
      '−12,346 millioner kroner'
    )
    expect(
      document.querySelector(ariaSelector).getAttribute('data-text')
    ).toBe('−12,346 millioner kroner')
  })

  it('have to hide currency code on falsy currencyDisplay', () => {
    const { rerender } = render(
      <Component currency currencyDisplay={false} value={-1234} />
    )

    expect(document.querySelector(displaySelector).textContent).toBe(
      '−1 234,00'
    )
    expect(
      document.querySelector(ariaSelector).getAttribute('data-text')
    ).toBe('−1234,00 kroner')

    rerender(<Component currency currencyDisplay="" value={-1234567} />)

    expect(document.querySelector(displaySelector).textContent).toBe(
      '−1 234 567,00'
    )

    const element = document.querySelector('.dnb-number-format')
    const attributes = Array.from(element.attributes).map(
      (attr) => attr.name
    )

    expect(attributes).toEqual(['lang', 'class'])
  })

  it('have to match compact number with custom decimals', () => {
    render(<Component value={-value} compact currency decimals={4} />)
    expect(document.querySelector(displaySelector).textContent).toBe(
      '−12,3457 mill. kr'
    )
    expect(
      document.querySelector(ariaSelector).getAttribute('data-text')
    ).toBe('−12,3457 millioner kroner')
  })

  describe('en-GB', () => {
    it('have to match default compact number', () => {
      render(
        <Component value={-value} compact locale="en-GB" decimals="2" />
      )
      expect(document.querySelector(displaySelector).textContent).toBe(
        '−12.35m'
      )
      expect(
        document.querySelector(ariaSelector).getAttribute('data-text')
      ).toBe('−12.35 million')
    })

    it('have to match long compact number', () => {
      render(
        <Component
          value={-value}
          compact="long"
          locale="en-GB"
          decimals="2"
        />
      )
      expect(document.querySelector(displaySelector).textContent).toBe(
        '−12.35 million'
      )
      expect(
        document.querySelector(ariaSelector).getAttribute('data-text')
      ).toBe('−12.35 million')
    })

    it('have to match currency based compact number', () => {
      render(
        <Component
          value={-value}
          compact
          currency
          locale="en-GB"
          decimals="2"
        />
      )
      expect(document.querySelector(displaySelector).textContent).toBe(
        '−NOK\u00A012.35m'
      )
      expect(
        document.querySelector(ariaSelector).getAttribute('data-text')
      ).toBe('−12.35 million kroner')
    })
  })

  const numbersDecimals = [
    {
      value: -123,
      display: '−123,0',
      aria: '−123,0',
    },
    {
      value: -1234,
      display: '−1,2 tusen',
      aria: '−1,2 tusen',
    },
    {
      value: -12345,
      display: '−12,3 tusen',
      aria: '−12,3 tusen',
    },
    {
      value: -123456,
      display: '−123,5 tusen',
      aria: '−123,5 tusen',
    },
    {
      value: -1234567,
      display: '−1,2 mill.',
      aria: '−1,2 millioner',
    },
    {
      value: -12345678,
      display: '−12,3 mill.',
      aria: '−12,3 millioner',
    },
    {
      value: -123456789,
      display: '−123,5 mill.',
      aria: '−123,5 millioner',
    },
    {
      value: -1234567891,
      display: '−1,2 mrd.',
      aria: '−1,2 milliarder',
    },
    {
      value: -12345678912,
      display: '−12,3 mrd.',
      aria: '−12,3 milliarder',
    },
    {
      value: -123456789123,
      display: '−123,5 mrd.',
      aria: '−123,5 milliarder',
    },
    {
      value: -1234567891234,
      display: '−1,2 bill.',
      aria: '−1,2 billioner',
    },
    {
      value: -12345678912345,
      display: '−12,3 bill.',
      aria: '−12,3 billioner',
    },
    {
      value: -123456789123456,
      display: '−123,5 bill.',
      aria: '−123,5 billioner',
    },
  ]

  it.each(numbersDecimals)(
    'have to match compact number %s',
    ({ value, display, aria }) => {
      render(<Component value={value} compact decimals={1} />)

      expect(document.querySelector(displaySelector).textContent).toBe(
        display
      )
      expect(
        document.querySelector(ariaSelector).getAttribute('data-text')
      ).toBe(aria)
    }
  )
})

describe('NumberFormat component with provider', () => {
  const displaySelector =
    element + '.dnb-number-format .dnb-number-format__visible'

  it('have to match inherit properties', () => {
    render(
      <Provider
        locale="en-GB"
        NumberFormat={{ currency: true, currencyDisplay: 'name' }}
      >
        <Component value={value} />
      </Provider>
    )
    expect(document.querySelector(displaySelector).textContent).toBe(
      '12,345,678.99 kroner'
    )
  })
})

describe('NumberFormat scss', () => {
  it('has to match style dependencies css', () => {
    const css = loadScss(require.resolve('../style/deps.scss'))
    expect(css).toMatchSnapshot()
  })
})

describe('NumberFormat copy tooltip', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.runOnlyPendingTimers()
    vi.useRealTimers()
  })

  it('shows the tooltip from the NumberFormat copy handler', async () => {
    const { container } = render(
      <Provider locale="en-GB">
        <Component value={1234} />
      </Provider>
    )
    const selection = container.querySelector<HTMLSpanElement>(
      '.dnb-number-format__selection'
    )

    if (!selection) {
      throw new Error('Selection element is missing')
    }

    fireEvent.copy(selection)

    const tooltip = document.querySelector('.dnb-tooltip')
    expect(tooltip).toBeInTheDocument()
    expect(tooltip).toHaveClass('dnb-tooltip--active')
    expect(
      document.querySelector('.dnb-tooltip__content')?.textContent
    ).toContain(en.clipboardCopy)

    await act(async () => {
      await vi.runAllTimersAsync()
    })

    expect(
      document.querySelector('.dnb-tooltip--active')
    ).not.toBeInTheDocument()
  })
})

describe('NumberFormat options', () => {
  it('keeps the format when components share an options object and re-render', () => {
    const options = { maximumFractionDigits: 1 }
    const Formats = ({ value }: { value: number }) => (
      <>
        <NumberFormat.Number value={value} options={options} />
        <NumberFormat.Percent value={12.5} options={options} />
      </>
    )

    const { rerender } = render(<Formats value={1234.5} />)
    rerender(<Formats value={1235.5} />)

    const visible = Array.from(
      document.querySelectorAll('.dnb-number-format__visible')
    ).map((element) => element.textContent)

    expect(visible).toEqual(['1\u00A0235,5', '12,5\u00A0%'])
    expect(options).toEqual({ maximumFractionDigits: 1 })
  })
})
