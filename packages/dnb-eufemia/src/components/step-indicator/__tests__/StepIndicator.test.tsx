/**
 * StepIndicator Test
 *
 */

import { axeComponent, loadScss } from '../../../core/test-utils/testSetup'
import {
  fireEvent,
  render,
  screen,
  within,
  act,
} from '@testing-library/react'
import type {
  StepIndicatorData,
  StepIndicatorProps,
} from '../StepIndicator'
import StepIndicator from '../StepIndicator'
import Provider from '../../../shared/Provider'
import '../../../core/vitest/mockMatchMediaSetup'
import { setMedia } from 'mock-match-media'

beforeEach(() => {
  setMedia({ width: '61em' })
  document.body.innerHTML = `<div id="root"></div>`
})

function simulateSmallScreen() {
  setMedia({ width: '59em' })
}

const stepIndicatorListData: StepIndicatorData = [
  {
    title: 'Step A',
  },
  {
    title: 'Step B',
  },
  {
    title: 'Step C',
  },
  {
    title: 'Step D',
  },
]

describe('StepIndicator in general', () => {
  it('renders with empty props', () => {
    const stepIndicatorProps = {} as StepIndicatorProps
    render(<StepIndicator {...stepIndicatorProps} />)

    expect(
      document.querySelector('.dnb-step-indicator-wrapper')
    ).toBeInTheDocument()
  })

  it('should set a custom className on the root element', () => {
    render(
      <StepIndicator
        className="custom-class"
        mode="loose"
        data={stepIndicatorListData}
      />
    )

    expect(document.querySelector('.dnb-step-indicator')).toHaveClass(
      'custom-class'
    )
    expect(document.querySelectorAll('.custom-class')).toHaveLength(1)
  })

  it('should support spacing props', () => {
    render(
      <>
        <StepIndicator
          top="large"
          currentStep={1}
          mode="loose"
          data={stepIndicatorListData}
        />
      </>
    )

    const element = document.querySelector('.dnb-step-indicator')

    expect(Array.from(element.classList)).toContain(
      'dnb-space__top--large'
    )
  })

  it('should support spacing props in static mode', () => {
    render(
      <StepIndicator
        top="large"
        mode="static"
        currentStep={1}
        data={stepIndicatorListData}
      />
    )

    const element = document.querySelector('.dnb-step-indicator')

    expect(Array.from(element.classList)).toContain(
      'dnb-space__top--large'
    )
  })

  it('should support aria-labelledby', () => {
    render(
      <>
        <StepIndicator
          top="large"
          currentStep={1}
          mode="loose"
          data={stepIndicatorListData}
          aria-labelledby="element"
        />
      </>
    )

    const element = document.querySelector('.dnb-step-indicator__trigger')

    expect(element.getAttribute('aria-labelledby')).toBe('element')
  })

  it('should support aria-labelledby in static mode', () => {
    render(
      <StepIndicator
        top="large"
        mode="static"
        currentStep={1}
        data={stepIndicatorListData}
        aria-labelledby="element"
      />
    )

    const element = document.querySelector('.dnb-step-indicator__trigger')

    expect(element.getAttribute('aria-labelledby')).toBe('element')
  })
})

describe('StepIndicator redesign', () => {
  it('should set aria-expanded', () => {
    render(
      <>
        <StepIndicator
          mode="loose"
          data={stepIndicatorListData}
          expandedInitially
        />
      </>
    )
    expect(
      document
        .querySelector('.dnb-step-indicator__trigger__button')
        .attributes.getNamedItem('aria-expanded').value
    ).toBe('true')

    act(() => {
      document
        .querySelector<HTMLButtonElement>(
          'button.dnb-step-indicator__trigger__button--expanded'
        )
        ?.click()
    })

    expect(
      document
        .querySelector('.dnb-step-indicator__trigger__button')
        .attributes.getNamedItem('aria-expanded').value
    ).toBe('false')
  })

  it('should not display numbers in list for screen readers', () => {
    render(
      <>
        <StepIndicator
          mode="loose"
          data={stepIndicatorListData}
          expandedInitially
        />
      </>
    )
    expect(
      document.querySelector('.dnb-step-indicator__item-content')
        .textContent
    ).toEqual('1.Step A')
    expect(
      document.querySelector('.dnb-step-indicator__item-content__number')
    ).toHaveAttribute('aria-hidden')
  })

  it('should hide numbers in list', () => {
    render(
      <>
        <StepIndicator
          mode="loose"
          data={stepIndicatorListData}
          hideNumbers
          expandedInitially
        />
      </>
    )
    expect(
      document.querySelector('.dnb-step-indicator__item-content')
        .textContent
    ).toEqual('Step A')
  })

  it('should expand with click', () => {
    render(
      <>
        <StepIndicator mode="loose" data={stepIndicatorListData} />
      </>
    )

    expect(
      document.querySelector('button.dnb-step-indicator__trigger__button')
    ).toHaveClass('dnb-step-indicator__trigger__button--collapsed')
    expect(
      document.querySelectorAll('li.dnb-step-indicator__item')
    ).toHaveLength(0)

    act(() => {
      document
        .querySelector<HTMLButtonElement>(
          'button.dnb-step-indicator__trigger__button--collapsed'
        )
        ?.click()
    })

    expect(
      document.querySelector('button.dnb-step-indicator__trigger__button')
    ).toHaveClass('dnb-step-indicator__trigger__button--expanded')

    expect(
      document.querySelectorAll('li.dnb-step-indicator__item')
    ).toHaveLength(4)
  })

  it('should expand when matching content is found', () => {
    render(
      <StepIndicator
        mode="loose"
        data={stepIndicatorListData}
        openOnFind
      />
    )

    const animation = document.querySelector(
      '.dnb-step-indicator-wrapper .dnb-height-animation[hidden]'
    )
    expect(animation).toHaveAttribute('hidden', 'until-found')

    act(() => {
      animation.dispatchEvent(new Event('beforematch'))
    })

    expect(
      document.querySelector('.dnb-step-indicator__trigger__button')
    ).toHaveAttribute('aria-expanded', 'true')
    expect(
      document.querySelectorAll('.dnb-step-indicator__item')
    ).toHaveLength(4)
  })
})

describe('StepIndicator in loose mode', () => {
  const renderComponent = (props = null) => {
    return render(
      <StepIndicator
        currentStep={1}
        mode="loose"
        data={stepIndicatorListData}
        expandedInitially
        {...props}
      />
    )
  }

  it('has trigger button when mobile', () => {
    simulateSmallScreen()

    renderComponent({ expandedInitially: false })
    expect(screen.queryByRole('button')).toBeInTheDocument()
  })

  it('should keep the current step on re-render', () => {
    const { rerender } = render(
      <StepIndicator
        currentStep={1}
        mode="loose"
        data={stepIndicatorListData}
        expandedInitially
      />
    )

    expect(
      document.querySelectorAll('li.dnb-step-indicator__item')
    ).toHaveLength(4)
    expect(
      document.querySelector('li.dnb-step-indicator__item--current')
        .textContent
    ).toContain('2.Step BSteg 2 av 4')

    simulateSmallScreen()

    rerender(
      <StepIndicator
        currentStep={1}
        mode="loose"
        data={stepIndicatorListData}
      />
    )
    expect(
      document.querySelector('.dnb-step-indicator__trigger').textContent
    ).toContain('Steg 2 av 4: Step B')
  })

  it('has correct states on steps', () => {
    renderComponent()
    const items = document.querySelectorAll('li.dnb-step-indicator__item')

    expect(items.length).toBe(4)
    expect(items[0].classList).toContain(
      'dnb-step-indicator__item--visited'
    )
    expect(items[1].classList).toContain(
      'dnb-step-indicator__item--current'
    )
    expect(items[1].getAttribute('aria-current')).toBe('step')
    expect(screen.queryAllByRole('button')).toHaveLength(5)
  })

  it('has correct state after change', () => {
    const onChange = vi.fn()
    renderComponent({
      onChange,
    })
    const items = document.querySelectorAll('li.dnb-step-indicator__item')

    expect(items.length).toBe(4)
    expect(items[0].classList).toContain(
      'dnb-step-indicator__item--visited'
    )
    expect(items[0].classList).not.toContain(
      'dnb-step-indicator__item--current'
    )

    fireEvent.click(items[0].querySelector('button'))

    expect(onChange).toHaveBeenCalledTimes(1)
    expect(onChange.mock.calls[0][0].currentStep).toBe(0)
    expect(typeof onChange.mock.calls[0][0].event.preventDefault).toBe(
      'function'
    )

    expect(items[0].classList).toContain(
      'dnb-step-indicator__item--current'
    )
    expect(
      document.querySelectorAll('li.dnb-step-indicator__item--current')
    ).toHaveLength(1)
  })

  it('does not call onClick or onChange when the trigger button is clicked', () => {
    const onClick = vi.fn()
    const onChange = vi.fn()
    render(
      <StepIndicator
        mode="loose"
        data={['Step A', 'Step B']}
        onClick={onClick}
        onChange={onChange}
      />
    )

    fireEvent.click(
      document.querySelector('.dnb-step-indicator__trigger__button')
    )
    fireEvent.click(document.querySelector('.dnb-step-indicator__label'))

    expect(onClick).not.toHaveBeenCalled()
    expect(onChange).not.toHaveBeenCalled()
    expect(
      document.querySelector('.dnb-step-indicator__trigger')
    ).not.toHaveAttribute('mode')

    fireEvent.click(
      document.querySelectorAll('.dnb-step-indicator__item button')[1]
    )

    expect(onClick).toHaveBeenCalledTimes(1)
    expect(onClick).toHaveBeenCalledWith(
      expect.objectContaining({
        currentStep: 1,
        item: expect.objectContaining({ title: 'Step B' }),
      })
    )
    expect(onChange).toHaveBeenCalledTimes(1)
  })

  it('should have only one "current" at a time', () => {
    renderComponent({
      currentStep: null,
      data: [
        {
          title: 'Step A',
        },
        {
          title: 'Step B',
        },
        {
          title: 'Step C',
          isCurrent: true,
        },
      ],
    })

    expect(
      screen.queryAllByRole('listitem', { current: 'step' })
    ).toHaveLength(1)
    expect(
      within(screen.getByRole('listitem', { current: 'step' })).getByRole(
        'button',
        { name: 'Step C' }
      )
    ).toBeInTheDocument()

    act(() => {
      // Make state change
      within(screen.queryAllByRole('listitem')[0])
        .getByRole('button')
        .click()
    })

    expect(
      screen.queryAllByRole('listitem', { current: 'step' })
    ).toHaveLength(1)
    expect(
      within(screen.getByRole('listitem', { current: 'step' })).getByRole(
        'button',
        { name: 'Step A' }
      )
    ).toBeInTheDocument()
  })

  it('should react on isCurrent data prop change', () => {
    const TestComp = (props) => {
      return <StepIndicator mode="loose" expandedInitially {...props} />
    }

    const data1 = [
      {
        title: 'Step A',
      },
      {
        title: 'Step B',
      },
      {
        title: 'Step C',
        isCurrent: true,
      },
    ]

    const { rerender } = render(<TestComp data={data1} />)

    expect(
      document.querySelector('li.dnb-step-indicator__item--current')
        .textContent
    ).toContain('3.Step CSteg 3 av 3')

    const data2 = [
      {
        title: 'Step A',
      },
      {
        title: 'Step B',
        isCurrent: true,
      },
      {
        title: 'Step C',
      },
    ]

    rerender(<TestComp data={data2} />)

    expect(
      document.querySelector('li.dnb-step-indicator__item--current')
        .textContent
    ).toContain('2.Step BSteg 2 av 3')
  })

  it('should react on currentStep prop change', () => {
    const TestComp = ({ ...props }) => {
      return (
        <StepIndicator
          currentStep={1}
          mode="loose"
          data={stepIndicatorListData}
          expandedInitially
          {...props}
        />
      )
    }

    const { rerender } = render(<TestComp />)

    rerender(<TestComp currentStep={2} />)

    expect(
      document.querySelector('li.dnb-step-indicator__item--current')
        .textContent
    ).toContain('3.Step CSteg 3 av 4')
  })

  it('should render trigger button', () => {
    const { rerender } = render(
      <StepIndicator
        currentStep={1}
        mode="loose"
        data={stepIndicatorListData}
      />
    )

    expect(
      document.querySelector('span.dnb-step-indicator__label').textContent
    ).toContain('Steg 2 av 4:')
    expect(
      document.querySelector('button.dnb-step-indicator__trigger__button')
        .textContent
    ).toContain('Step B')

    simulateSmallScreen()

    rerender(
      <StepIndicator
        currentStep={1}
        mode="loose"
        data={stepIndicatorListData}
      />
    )
    expect(
      document.querySelector('span.dnb-step-indicator__label').textContent
    ).toContain('Steg 2 av 4:')
    expect(
      document.querySelector('button.dnb-step-indicator__trigger__button')
        .textContent
    ).toContain('Step B')
  })

  it('should have no current if currentStep is not given', () => {
    renderComponent({
      currentStep: null,
    })

    expect(
      screen.queryAllByRole('listitem', { current: 'step' })
    ).toHaveLength(0)
  })

  it('should validate with ARIA rules', async () => {
    const Comp = renderComponent()
    expect(await axeComponent(Comp)).toHaveNoViolations()
  })
})

describe('StepIndicator in strict mode', () => {
  const renderComponent = (props = null) => {
    return render(
      <StepIndicator
        currentStep={1}
        mode="strict"
        data={stepIndicatorListData}
        expandedInitially
        {...props}
      />
    )
  }

  it('has trigger button when mobile', () => {
    simulateSmallScreen()

    renderComponent({
      expandedInitially: false,
    })
    expect(screen.queryByRole('button')).toBeInTheDocument()
  })

  it('has correct states on steps', () => {
    renderComponent()
    const items = document.querySelectorAll('li.dnb-step-indicator__item')

    expect(items.length).toBe(4)
    expect(items[0].classList).toContain(
      'dnb-step-indicator__item--visited'
    )
    expect(items[1].classList).toContain(
      'dnb-step-indicator__item--current'
    )
    expect(items[1].getAttribute('aria-current')).toBe('step')

    expect(screen.queryAllByRole('button')).toHaveLength(3)
  })

  it('has correct state after change', () => {
    const onChange = vi.fn()
    renderComponent({
      onChange,
    })
    const items = document.querySelectorAll('li.dnb-step-indicator__item')

    expect(items.length).toBe(4)
    expect(items[0].classList).toContain(
      'dnb-step-indicator__item--visited'
    )
    expect(items[0].classList).not.toContain(
      'dnb-step-indicator__item--current'
    )

    act(() => {
      document
        .querySelectorAll<HTMLButtonElement>(
          'button.dnb-step-indicator__button'
        )[0]
        .click()
    })

    expect(onChange).toHaveBeenCalledTimes(1)
    expect(items[0].classList).toContain(
      'dnb-step-indicator__item--current'
    )

    expect(
      screen.queryAllByRole('listitem', { current: 'step' })
    ).toHaveLength(1)
  })
})

describe('StepIndicator in static mode', () => {
  const renderComponent = (props = null) => {
    return render(
      <StepIndicator
        currentStep={1}
        mode="static"
        data={stepIndicatorListData}
        expandedInitially
        {...props}
      />
    )
  }
  it('has trigger button when mobile', () => {
    simulateSmallScreen()

    renderComponent()
    expect(screen.queryByRole('button')).toBeInTheDocument()
  })

  it('has correct states on steps', () => {
    renderComponent()

    const items = document.querySelectorAll('li.dnb-step-indicator__item')

    expect(items.length).toBe(4)
    expect(items[0].classList).toContain(
      'dnb-step-indicator__item--visited'
    )
    expect(items[1].classList).toContain(
      'dnb-step-indicator__item--current'
    )
    expect(items[1].getAttribute('aria-current')).toBe('step')
    expect(screen.queryAllByRole('button')).toHaveLength(1)
  })

  it('should validate with ARIA rules', async () => {
    const Comp = renderComponent()
    expect(await axeComponent(Comp)).toHaveNoViolations()
  })
})

describe('StepIndicator ARIA', () => {
  it('should validate with ARIA rules', async () => {
    const Comp = render(
      <StepIndicator
        currentStep={1}
        mode="loose"
        data={stepIndicatorListData}
      />
    )
    expect(await axeComponent(Comp)).toHaveNoViolations()
  })

  it('should have correct aria-label on trigger section', () => {
    render(
      <StepIndicator
        mode="loose"
        data={stepIndicatorListData}
        overviewTitle="Custom Overview Title"
      />
    )

    // The aria-label is on the section element that contains the trigger
    const triggerSection = document.querySelector(
      'section[aria-label="Custom Overview Title"]'
    )
    expect(triggerSection).toBeInTheDocument()

    // Verify it contains the trigger div
    const triggerDiv = triggerSection.querySelector(
      '.dnb-step-indicator__trigger'
    )
    expect(triggerDiv).toBeInTheDocument()
  })

  it('should have default aria-label when overviewTitle is not provided', () => {
    render(<StepIndicator mode="loose" data={stepIndicatorListData} />)

    // The aria-label is on the section element that contains the trigger
    // The default value gets translated, so we check for any section with an aria-label
    const triggerSection = document.querySelector('section[aria-label]')
    expect(triggerSection).toBeInTheDocument()

    // Verify it contains the trigger div
    const triggerDiv = triggerSection.querySelector(
      '.dnb-step-indicator__trigger'
    )
    expect(triggerDiv).toBeInTheDocument()

    // Verify the aria-label is not empty
    const ariaLabel = triggerSection.getAttribute('aria-label')
    expect(ariaLabel).toBeTruthy()
    expect(ariaLabel.length).toBeGreaterThan(0)
  })

  it('should have aria-hidden on the form label to avoid duplicate information', () => {
    render(<StepIndicator mode="loose" data={stepIndicatorListData} />)

    // Find the form label within the trigger
    const formLabel = document.querySelector('.dnb-step-indicator__label')
    expect(formLabel).toBeInTheDocument()

    // Verify it has aria-hidden attribute
    expect(formLabel).toHaveAttribute('aria-hidden', 'true')

    // Should render as a span, not a label, since it's not associated with a form field
    expect(formLabel.tagName).toBe('SPAN')
  })

  it('should have aria-hidden on step item elements to avoid duplicate information', () => {
    render(
      <StepIndicator
        mode="loose"
        data={stepIndicatorListData}
        expandedInitially
      />
    )

    // Find step items
    const stepItems = document.querySelectorAll(
      'li.dnb-step-indicator__item'
    )
    expect(stepItems.length).toBeGreaterThan(0)

    // Check the first step item for aria-hidden attributes
    const firstStepItem = stepItems[0]

    // Check that the step number has aria-hidden (when numbers are shown)
    const stepNumber = firstStepItem.querySelector(
      '.dnb-step-indicator__item-content__number'
    )
    expect(stepNumber).toBeInTheDocument()
    expect(stepNumber).toHaveAttribute('aria-hidden')

    // Check that the screen reader only span has aria-hidden
    const srOnlySpan = firstStepItem.querySelector('.dnb-sr-only')
    expect(srOnlySpan).toBeInTheDocument()
    expect(srOnlySpan).toHaveAttribute('aria-hidden')
  })

  it('should include the visible step title in the accessible name of the trigger button', () => {
    render(
      <StepIndicator
        mode="loose"
        currentStep={1}
        data={stepIndicatorListData}
      />
    )

    const triggerButton = document.querySelector(
      '.dnb-step-indicator__trigger__button'
    )

    expect(triggerButton).toHaveAccessibleName('Steg 2 av 4: Step B')
    expect(triggerButton).not.toHaveAttribute('aria-label')
  })

  it('should not reference missing elements from the trigger button', () => {
    render(<StepIndicator mode="loose" data={stepIndicatorListData} />)

    const triggerButton = document.querySelector(
      '.dnb-step-indicator__trigger__button'
    )

    expect(triggerButton).not.toHaveAttribute('aria-describedby')
  })

  it('connects a step status message to the step button via aria-describedby', () => {
    render(
      <StepIndicator
        mode="loose"
        expandedInitially
        data={[
          { title: 'Step A', status: 'Step A has an error' },
          { title: 'Step B' },
        ]}
      />
    )

    const firstStepItem = document.querySelectorAll(
      'li.dnb-step-indicator__item'
    )[0]

    // The status message of the first step
    const statusText = firstStepItem.querySelector(
      '.dnb-step-indicator__item-content__status .dnb-form-status__text'
    )
    expect(statusText).toBeInTheDocument()
    expect(statusText).toHaveTextContent('Step A has an error')

    const statusTextId = statusText.getAttribute('id')
    expect(statusTextId).toBeTruthy()

    // The step button must reference both the screen-reader label and the status
    const button = firstStepItem.querySelector(
      '.dnb-step-indicator__button'
    )
    const describedBy = (
      button.getAttribute('aria-describedby') || ''
    ).split(/\s+/)

    const srOnlyId = firstStepItem
      .querySelector('.dnb-sr-only')
      .getAttribute('id')

    expect(describedBy).toContain(srOnlyId)
    expect(describedBy).toContain(statusTextId)
  })

  it('does not reference a status id when the step has no status', () => {
    render(
      <StepIndicator
        mode="loose"
        expandedInitially
        data={[{ title: 'Step A' }, { title: 'Step B' }]}
      />
    )

    const firstStepItem = document.querySelectorAll(
      'li.dnb-step-indicator__item'
    )[0]
    const button = firstStepItem.querySelector(
      '.dnb-step-indicator__button'
    )
    const describedBy = button.getAttribute('aria-describedby') || ''

    // No "-status" reference at all when there is no status
    const statusRefs = describedBy
      .split(/\s+/)
      .filter((refId) => refId.endsWith('-status'))
    expect(statusRefs).toHaveLength(0)
  })
})

describe('StepIndicator scss', () => {
  it('should match style dependencies css', () => {
    const css = loadScss(require.resolve('../style/deps.scss'))
    expect(css).toMatchSnapshot()
  })

  it('should color the status icon with its own stylesheet', () => {
    const style = document.createElement('style')
    style.textContent = String(
      loadScss(require.resolve('../style/dnb-step-indicator.scss'))
    )
    document.head.appendChild(style)

    try {
      render(
        <StepIndicator
          mode="loose"
          expandedInitially
          currentStep={1}
          data={[
            { title: 'Step A', status: 'Error', statusState: 'error' },
            { title: 'Step B' },
          ]}
        />
      )

      const path = document.querySelector(
        '.dnb-step-indicator__item__icon .dnb-form-status-icon-path--error'
      )
      const computed = getComputedStyle(path)

      expect(computed.fill).toBe('var(--form-status-icon-color)')
      expect(computed.getPropertyValue('--form-status-icon-color')).toBe(
        'var(--token-color-background-error)'
      )
    } finally {
      style.remove()
    }
  })
})

describe('StepIndicator skeleton', () => {
  it('lets skeleton={false} override a skeleton Provider', () => {
    render(
      <Provider skeleton>
        <StepIndicator skeleton={false} mode="static" data={['A', 'B']} />
      </Provider>
    )

    expect(document.querySelector('.dnb-skeleton')).toBeNull()
  })

  it('inherits the skeleton from the Provider', () => {
    render(
      <Provider skeleton>
        <StepIndicator mode="static" data={['A', 'B']} />
      </Provider>
    )

    expect(
      document.querySelector('.dnb-step-indicator__trigger__button')
    ).toHaveClass('dnb-skeleton')
  })
})
