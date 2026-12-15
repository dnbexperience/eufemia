/**
 * ProgressIndicator Test
 *
 */

import { Activity, StrictMode } from 'react'
import { axeComponent, loadScss } from '../../../core/test-utils/testSetup'
import { act, render, screen } from '@testing-library/react'
import ProgressIndicator from '../ProgressIndicator'
import Provider from '../../../shared/Provider'
import type { ProgressIndicatorAllProps } from '../types'
import { formatPercent } from '../../number-format/NumberUtils'

const props: ProgressIndicatorAllProps = {}

describe('Circular ProgressIndicator component', () => {
  it('should have displayName set for production build compatibility', () => {
    expect(ProgressIndicator.displayName).toBe('ProgressIndicator')
  })

  const mainLineSelector =
    'svg.dnb-progress-indicator__circular__line.dark[style]'

  it('should have a stroke-dashoffset of 44 on 50%', () => {
    render(<ProgressIndicator {...props} type="circular" progress={50} />)
    expect(
      document.querySelector(mainLineSelector).getAttribute('style')
    ).toBe(`stroke-dashoffset: ${Math.PI * 50}%;`)
  })

  it('keeps the value when onComplete is given', () => {
    vi.useFakeTimers()
    onTestFinished(() => {
      vi.useRealTimers()
    })

    const { rerender } = render(
      <ProgressIndicator type="circular" onComplete={vi.fn()} />
    )

    vi.advanceTimersByTime(1500)

    rerender(
      <ProgressIndicator
        type="circular"
        progress={40}
        onComplete={vi.fn()}
      />
    )

    vi.advanceTimersByTime(1500)

    expect(
      document.querySelector(mainLineSelector).getAttribute('style')
    ).toBe(`stroke-dashoffset: ${Math.PI * 60}%;`)
  })

  it('keeps animating when rendered in StrictMode', () => {
    vi.useFakeTimers()
    onTestFinished(() => {
      vi.useRealTimers()
    })

    render(
      <StrictMode>
        <ProgressIndicator type="circular" onComplete={vi.fn()} />
      </StrictMode>
    )

    const getOffset = () =>
      document.querySelector(mainLineSelector).getAttribute('style')

    vi.advanceTimersByTime(1000)
    const firstOffset = getOffset()

    vi.advanceTimersByTime(250)

    expect(getOffset()).not.toBe(firstOffset)
  })

  it('calls onComplete once after Activity hides and shows it again', () => {
    vi.useFakeTimers()
    onTestFinished(() => {
      vi.useRealTimers()
    })

    const onComplete = vi.fn()

    const MockComponent = ({
      mode,
      show = true,
    }: {
      mode: 'visible' | 'hidden'
      show?: boolean
    }) => (
      <Activity mode={mode}>
        <ProgressIndicator
          type="circular"
          show={show}
          onComplete={onComplete}
        />
      </Activity>
    )

    const { rerender } = render(<MockComponent mode="visible" />)
    act(() => {
      vi.advanceTimersByTime(1000)
    })

    rerender(<MockComponent mode="hidden" />)
    rerender(<MockComponent mode="visible" />)
    act(() => {
      vi.advanceTimersByTime(2000)
    })

    rerender(<MockComponent mode="visible" show={false} />)
    act(() => {
      vi.advanceTimersByTime(5000)
    })

    expect(onComplete).toHaveBeenCalledTimes(1)
  })

  it('stops updating the line after unmount', () => {
    vi.useFakeTimers()
    onTestFinished(() => {
      vi.useRealTimers()
    })

    const { unmount } = render(
      <ProgressIndicator type="circular" onComplete={vi.fn()} />
    )

    vi.advanceTimersByTime(1000)

    const element = document.querySelector(mainLineSelector)
    unmount()
    const offsetAfterUnmount = element.getAttribute('style')

    vi.advanceTimersByTime(100)

    expect(element.getAttribute('style')).toBe(offsetAfterUnmount)
  })

  it('should have a aria-label with a 50% value', () => {
    render(<ProgressIndicator {...props} type="circular" progress={50} />)
    const indicator = screen.getByRole('progressbar')
    expect(indicator.getAttribute('aria-label')).toBe(
      formatPercent(50, { decimals: 2 })
    )
  })

  it('formats the value label with the locale from Provider', () => {
    const { rerender } = render(
      <Provider locale="en-GB">
        <ProgressIndicator type="circular" progress={40} />
      </Provider>
    )
    const indicator = screen.getByRole('progressbar')
    expect(indicator.getAttribute('aria-label')).toBe('40.00%')
    expect(indicator.getAttribute('title')).toBe('40.00%')

    rerender(
      <Provider locale="nb-NO">
        <ProgressIndicator type="circular" progress={40} />
      </Provider>
    )
    expect(indicator.getAttribute('aria-label')).toBe(
      formatPercent(40, { decimals: 2, locale: 'nb-NO' })
    )
  })

  it('has role of alert or progressbar depending if progress has a value', () => {
    const { rerender } = render(
      <ProgressIndicator {...props} type="circular" progress={undefined} />
    )
    expect(screen.queryByRole('alert')).toBeInTheDocument()

    rerender(
      <ProgressIndicator {...props} type="circular" progress={80} />
    )
    expect(screen.queryByRole('progressbar')).toBeInTheDocument()
  })

  it('should react to a progress value of 80%', () => {
    render(<ProgressIndicator {...props} type="circular" progress={80} />)
    const indicator = screen.getByRole('progressbar')
    expect(indicator.getAttribute('aria-label')).toBe(
      formatPercent(80, { decimals: 2 })
    )
    expect(
      document.querySelector(mainLineSelector).getAttribute('style')
    ).toBe(`stroke-dashoffset: ${Math.PI * 20}%;`)
  })

  it('has aria-label set to the value of progress property when title is default', () => {
    render(<ProgressIndicator {...props} type="circular" progress={1} />)

    const indicator = screen.getByRole('progressbar')
    expect(indicator.getAttribute('aria-label')).toBe(
      formatPercent(1, { decimals: 2 })
    )
  })

  it('has title set to the value of progress property when title is default', () => {
    render(<ProgressIndicator {...props} type="circular" progress={1} />)

    const indicator = screen.getByRole('progressbar')
    expect(indicator.getAttribute('title')).toBe(
      formatPercent(1, { decimals: 2 })
    )
  })

  it('does not have aria-label when progress, and title is both null', () => {
    render(
      <ProgressIndicator
        {...props}
        type="circular"
        progress={null}
        title={null}
      />
    )

    const indicator = screen.getByRole('alert')
    expect(indicator.getAttribute('aria-label')).not.toBeInTheDocument()
  })

  it('does not have title when progress, and title is both null', () => {
    render(
      <ProgressIndicator
        {...props}
        type="circular"
        progress={null}
        title={null}
      />
    )

    const indicator = screen.getByRole('alert')
    expect(indicator.getAttribute('title')).not.toBeInTheDocument()
  })

  it('has aria-label set to the value of title property', () => {
    const title = 'loading'
    render(
      <ProgressIndicator
        {...props}
        type="circular"
        progress={1}
        title={title}
      />
    )

    const indicator = screen.getByRole('progressbar')
    expect(indicator.getAttribute('aria-label')).toBe(title)
  })

  it('has title set to the value of title property', () => {
    const title = 'loading'
    render(
      <ProgressIndicator
        {...props}
        type="circular"
        progress={1}
        title={title}
      />
    )

    const indicator = screen.getByRole('progressbar')
    expect(indicator.getAttribute('title')).toBe(title)
  })

  it('should support spacing props', () => {
    render(
      <ProgressIndicator type="circular" progress={1} top="2rem" hidden />
    )

    const indicator = document.querySelector('.dnb-progress-indicator')
    expect(indicator).toHaveClass(
      'dnb-progress-indicator dnb-progress-indicator--show dnb-progress-indicator--vertical dnb-progress-indicator--default dnb-space__top--large',
      { exact: true }
    )
  })

  it('should support inline styling', () => {
    render(<ProgressIndicator type="circular" style={{ color: 'red' }} />)

    expect(
      document
        .querySelector('.dnb-progress-indicator')
        .getAttribute('style')
    ).toBe('color: red;')
  })

  it('should support custom attributes', () => {
    render(
      <ProgressIndicator type="circular" progress={1} top="2rem" hidden />
    )

    const indicator = document.querySelector('.dnb-progress-indicator')
    const attributes = Array.from(indicator.attributes).map(
      (attr) => attr.name
    )
    expect(attributes).toEqual(['class', 'hidden'])
  })

  it('should use span elements', () => {
    const { container } = render(
      <ProgressIndicator type="circular" progress={1} showDefaultLabel />
    )

    expect(container.querySelectorAll('div')).toHaveLength(0)
    expect(container.querySelectorAll('span')).toHaveLength(6)
  })

  it('should keep inline label content together in one element', () => {
    const { container } = render(
      <ProgressIndicator
        type="circular"
        progress={50}
        label={
          <>
            Read <strong>this</strong> and the <a href="/">terms</a>.
          </>
        }
      />
    )

    const label = container.querySelector('.dnb-progress-indicator__label')

    expect(label.childNodes).toHaveLength(1)
    expect(label.textContent).toBe('Read this and the terms.')
  })

  it('should use span for label element', () => {
    // Because it does not have any advantages over a label element (VoiceOver does not read it as a label)

    const { container } = render(
      <ProgressIndicator type="circular" progress={1} showDefaultLabel />
    )

    expect(
      container.querySelector('.dnb-progress-indicator__label').tagName
    ).toBe('SPAN')
  })

  it('with custom colors', () => {
    const { container } = render(
      <ProgressIndicator
        type="circular"
        customColors={{ line: 'red', shaft: 'green', background: 'blue' }}
      />
    )

    expect(
      container
        .querySelector('.dnb-progress-indicator__circular__background')
        .getAttribute('style')
    ).toBe('background-color: blue;')

    expect(
      container
        .querySelectorAll('.dnb-progress-indicator__circular__circle')[0]
        .getAttribute('style')
    ).toBe('stroke: green;')
    expect(
      container
        .querySelectorAll('.dnb-progress-indicator__circular__circle')[1]
        .getAttribute('style')
    ).toBe('stroke: red;')
    expect(
      container
        .querySelectorAll('.dnb-progress-indicator__circular__circle')[2]
        .getAttribute('style')
    ).toBe('stroke: green;')
  })

  it('with custom size', () => {
    const { container } = render(
      <ProgressIndicator type="circular" size="4.53rem" />
    )

    expect(
      container
        .querySelector('.dnb-progress-indicator')
        .getAttribute('style')
    ).toContain('--progress-indicator-circular-size: 4.53rem;')
    expect(
      container.querySelector('.dnb-progress-indicator__circular')
    ).toHaveClass('dnb-progress-indicator__circular--custom-size')
  })

  it('with custom line width', () => {
    const { container } = render(
      <ProgressIndicator type="circular" customCircleWidth="1.23rem" />
    )

    expect(
      container
        .querySelector('.dnb-progress-indicator')
        .getAttribute('style')
    ).toContain('--progress-indicator-circular-stroke-width: 1.23rem;')

    const circles = container.querySelectorAll(
      'circle.dnb-progress-indicator__circle'
    )
    circles.forEach((circle) =>
      expect(circle.getAttribute('style')).not.toContain(
        '--progress-indicator-circular-stroke-width'
      )
    )
  })

  it('with custom line width in percentage', () => {
    const { container } = render(
      <ProgressIndicator type="circular" customCircleWidth="20%" />
    )

    expect(
      container
        .querySelector('.dnb-progress-indicator')
        .getAttribute('style')
    ).toContain('--progress-indicator-circular-stroke-width: 20%;')

    const circles = container.querySelectorAll(
      'circle.dnb-progress-indicator__circle'
    )
    circles.forEach((circle) =>
      expect(circle.getAttribute('style')).toContain(
        '--progress-indicator-circular-stroke-width: 25%;'
      )
    )
  })
})

describe('Linear ProgressIndicator component', () => {
  const mainLineSelector = '.dnb-progress-indicator__linear__bar'

  it('should have a transform of translateX(-50%) on 50%', () => {
    render(<ProgressIndicator {...props} type="linear" progress={50} />)
    expect(
      document.querySelector(mainLineSelector).getAttribute('style')
    ).toBe('transform: translateX(-50%);')
  })

  it('should have a aria-label with a 50% value', () => {
    render(<ProgressIndicator {...props} type="linear" progress={50} />)
    const indicator = screen.getByRole('progressbar')
    expect(indicator.getAttribute('aria-label')).toBe(
      formatPercent(50, { decimals: 2 })
    )
  })

  it('formats the value label with the locale from Provider', () => {
    const { rerender } = render(
      <Provider locale="en-GB">
        <ProgressIndicator type="linear" progress={40} />
      </Provider>
    )
    const indicator = screen.getByRole('progressbar')
    expect(indicator.getAttribute('aria-label')).toBe('40.00%')
    expect(indicator.getAttribute('title')).toBe('40.00%')

    rerender(
      <Provider locale="nb-NO">
        <ProgressIndicator type="linear" progress={40} />
      </Provider>
    )
    expect(indicator.getAttribute('aria-label')).toBe(
      formatPercent(40, { decimals: 2, locale: 'nb-NO' })
    )
  })

  it('should have a title with a 50% value', () => {
    render(<ProgressIndicator {...props} type="linear" progress={50} />)

    const indicator = screen.getByRole('progressbar')
    expect(indicator.getAttribute('title')).toBe(
      formatPercent(50, { decimals: 2 })
    )
  })

  it('has role of alert or progressbar depending if progress has a value', () => {
    const { rerender } = render(
      <ProgressIndicator {...props} type="linear" progress={undefined} />
    )
    expect(screen.queryByRole('alert')).toBeInTheDocument()

    rerender(<ProgressIndicator {...props} type="linear" progress={80} />)
    expect(screen.queryByRole('progressbar')).toBeInTheDocument()
  })

  it('should react to a progress value of 80%', () => {
    render(<ProgressIndicator {...props} type="linear" progress={80} />)
    const indicator = screen.getByRole('progressbar')
    expect(indicator.getAttribute('aria-label')).toBe(
      formatPercent(80, { decimals: 2 })
    )
    expect(
      document.querySelector(mainLineSelector).getAttribute('style')
    ).toBe('transform: translateX(-20%);')
  })

  it('has aria-label set to the value of progress property when title is default', () => {
    render(<ProgressIndicator {...props} type="linear" progress={1} />)

    const indicator = screen.getByRole('progressbar')
    expect(indicator.getAttribute('aria-label')).toBe(
      formatPercent(1, { decimals: 2 })
    )
  })

  it('has title set to the value of progress property when title is default', () => {
    render(<ProgressIndicator {...props} type="linear" progress={1} />)

    const indicator = screen.getByRole('progressbar')
    expect(indicator.getAttribute('title')).toBe(
      formatPercent(1, { decimals: 2 })
    )
  })

  it('does not have aria-label when progress, and title is both null', () => {
    render(
      <ProgressIndicator
        {...props}
        type="linear"
        progress={null}
        title={null}
      />
    )

    const indicator = screen.getByRole('alert')
    expect(indicator.getAttribute('aria-label')).not.toBeInTheDocument()
  })

  it('does not have title when progress, and title is both null', () => {
    render(
      <ProgressIndicator
        {...props}
        type="linear"
        progress={null}
        title={null}
      />
    )

    const indicator = screen.getByRole('alert')
    expect(indicator.getAttribute('title')).not.toBeInTheDocument()
  })

  it('has aria-label set to the value of title property', () => {
    const title = 'loading'
    render(
      <ProgressIndicator
        {...props}
        type="linear"
        progress={1}
        title={title}
      />
    )

    const indicator = screen.getByRole('progressbar')
    expect(indicator.getAttribute('aria-label')).toBe(title)
  })

  it('has title set to the value of title property', () => {
    const title = 'loading'
    render(
      <ProgressIndicator
        {...props}
        type="linear"
        progress={1}
        title={title}
      />
    )

    const indicator = screen.getByRole('progressbar')
    expect(indicator.getAttribute('title')).toBe(title)
  })

  it('should support spacing props', () => {
    render(
      <ProgressIndicator type="linear" progress={1} top="2rem" hidden />
    )

    const indicator = document.querySelector('.dnb-progress-indicator')
    expect(indicator).toHaveClass(
      'dnb-progress-indicator dnb-progress-indicator--show dnb-progress-indicator--vertical dnb-progress-indicator--default dnb-progress-indicator--full-width dnb-space__top--large',
      { exact: true }
    )
  })

  it('should support inline styling', () => {
    render(<ProgressIndicator type="linear" style={{ color: 'red' }} />)

    expect(
      document
        .querySelector('.dnb-progress-indicator')
        .getAttribute('style')
    ).toBe('color: red;')
  })

  it('should support custom attributes', () => {
    render(
      <ProgressIndicator type="linear" progress={1} top="2rem" hidden />
    )

    const indicator = document.querySelector('.dnb-progress-indicator')
    const attributes = Array.from(indicator.attributes).map(
      (attr) => attr.name
    )
    expect(attributes).toEqual(['class', 'hidden'])
  })

  it('should use span elements', () => {
    const { container } = render(
      <ProgressIndicator type="linear" progress={1} showDefaultLabel />
    )

    expect(container.querySelectorAll('div')).toHaveLength(0)
    expect(container.querySelectorAll('span')).toHaveLength(5)
  })

  it('should use span for label element', () => {
    // Because it does not have any advantages over a label element (VoiceOver does not read it as a label)

    const { container } = render(
      <ProgressIndicator type="linear" progress={1} showDefaultLabel />
    )

    expect(
      container.querySelector('.dnb-progress-indicator__label').tagName
    ).toBe('SPAN')
  })

  it('with custom colors', () => {
    const { container } = render(
      <ProgressIndicator
        type="linear"
        customColors={{ line: 'red', shaft: 'green' }}
      />
    )

    expect(
      container
        .querySelector('.dnb-progress-indicator__linear')
        .getAttribute('style')
    ).toBe('background-color: green;')
    expect(
      container
        .querySelectorAll('.dnb-progress-indicator__linear__bar')[0]
        .getAttribute('style')
    ).toBe('background-color: red;')
    expect(
      container
        .querySelectorAll('.dnb-progress-indicator__linear__bar')[1]
        .getAttribute('style')
    ).toBe('background-color: red;')
  })

  it('with custom size', () => {
    const { container } = render(
      <ProgressIndicator type="linear" size="4.53rem" />
    )

    expect(
      container
        .querySelector('.dnb-progress-indicator')
        .getAttribute('style')
    ).toContain('--progress-indicator-linear-size: 4.53rem;')
    expect(
      container.querySelector('.dnb-progress-indicator__linear')
    ).toHaveClass('dnb-progress-indicator__linear--custom-size')
  })
})

describe('ProgressIndicator ARIA', () => {
  it('should validate with ARIA rules on type circular', async () => {
    const Comp = render(
      <ProgressIndicator
        {...props}
        type="circular"
        progress={50}
        showDefaultLabel
      />
    )
    expect(await axeComponent(Comp)).toHaveNoViolations()
  })

  it('should validate with ARIA rules on type linear', async () => {
    const Comp = render(
      <ProgressIndicator
        {...props}
        type="linear"
        progress={50}
        showDefaultLabel
      />
    )
    expect(await axeComponent(Comp)).toHaveNoViolations()
  })
})

describe('ProgressIndicator scss', () => {
  it('should match style dependencies css', () => {
    const css = loadScss(require.resolve('../style/deps.scss'))
    expect(css).toMatchSnapshot()
  })

  it('shows the linear track and bar in forced colors mode', () => {
    const css = loadScss(
      require.resolve('../style/dnb-progress-indicator.scss')
    )

    expect(css).toMatch(
      /@media \(forced-colors: active\) \{\s*\.dnb-progress-indicator__linear \{\s*outline: 1px solid CanvasText;/
    )
    // !important, so that it also wins over the inline customColors.line.
    // No forced-color-adjust: none, as system colors are kept without it.
    expect(css).toMatch(
      /@media \(forced-colors: active\) \{\s*\.dnb-progress-indicator__linear__bar \{\s*background-color: Highlight !important;\s*\}/
    )
  })
})
