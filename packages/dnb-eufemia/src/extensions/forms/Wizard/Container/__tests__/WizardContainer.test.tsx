import {
  StrictMode,
  useContext,
  useEffect,
  useState,
  useSyncExternalStore,
} from 'react'
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { renderToString } from 'react-dom/server'
import { hydrateRoot } from 'react-dom/client'
import '../../../../../core/vitest/mockMatchMediaSetup'
import { setMedia } from 'mock-match-media'
import {
  spyOnEufemiaWarn,
  wait,
} from '../../../../../core/test-utils/testSetup'
import { Translation } from '../../../../../shared'
import type { OnSubmit, OnSubmitRequest } from '../../..'
import { Field, Form, Iterate, Wizard, makeAjvInstance } from '../../..'
import DataContext from '../../../DataContext/Context'
import WizardContext from '../../Context'

import nbNO from '../../../constants/locales/nb-NO'
const nb = nbNO['nb-NO']

beforeEach(() => {
  setMedia({ width: '61em' })
  globalThis.IS_TEST = true
})

function simulateSmallScreen() {
  setMedia({ width: '59em' })
}

const expandStepIndicator = async () => {
  await fireEvent.click(
    document.querySelector(
      'button.dnb-step-indicator__trigger__button--collapsed'
    )
  )
}

const log = global.console.log
beforeEach(() => {
  global.console.log = vi.fn((...args) => {
    if (
      !String(args[1]).includes(
        'You may wrap Wizard.Container in Form.Handler'
      ) &&
      !String(args[1]).includes('initialActiveIndex=')
    ) {
      log(...args)
    }
  })
})
afterEach(() => {
  global.console.log = log
  vi.resetAllMocks()
})

describe('Wizard.Container', () => {
  // Increase timeout for all tests in this suite due to async operations
  vi.setConfig({ testTimeout: 30000 })
  // Add a shadow, so we can spy on the scrollIntoView method
  window.HTMLElement.prototype.scrollIntoView = () => null

  const previousButton = () => {
    return document.querySelector('.dnb-forms-previous-button')
  }
  const nextButton = () => {
    return document.querySelector('.dnb-forms-next-button')
  }
  const submitButton = () => {
    return document.querySelector('.dnb-forms-submit-button')
  }
  const output = () => {
    return document.querySelector('output')
  }
  const content = () =>
    document.querySelector('.dnb-forms-wizard-layout__contents section')

  it('should have "strict" mode as the default mode', async () => {
    render(
      <Wizard.Container>
        <Wizard.Step title="Step 1">
          <Wizard.NextButton />
        </Wizard.Step>
        <Wizard.Step title="Step 2">
          <Wizard.PreviousButton />
        </Wizard.Step>
      </Wizard.Container>
    )

    await expandStepIndicator()

    const [firstStep, secondStep] = Array.from(
      document.querySelectorAll('.dnb-step-indicator__item')
    )

    expect(firstStep.querySelector('.dnb-anchor').tagName).toBe('BUTTON')
    expect(secondStep.querySelector('.dnb-anchor').tagName).toBe('SPAN')
  })

  it('should call event listener "onStepChange"', async () => {
    const onStepChange = vi.fn()

    render(
      <Wizard.Container onStepChange={onStepChange} mode="loose">
        <Wizard.Step title="Step 1">
          <output>Step 1</output>
          <Wizard.Buttons />
        </Wizard.Step>

        <Wizard.Step title="Step 2">
          <output>Step 2</output>
          <Wizard.Buttons />
        </Wizard.Step>
      </Wizard.Container>
    )

    await expandStepIndicator()
    const [firstStep, secondStep] = Array.from(
      document.querySelectorAll('.dnb-step-indicator__item')
    )

    await userEvent.click(secondStep.querySelector('.dnb-anchor'))
    expect(output()).toHaveTextContent('Step 2')
    expect(onStepChange).toHaveBeenCalledTimes(1)
    expect(onStepChange).toHaveBeenLastCalledWith(
      1,
      'next',
      expect.anything()
    )

    await userEvent.click(firstStep.querySelector('.dnb-anchor'))
    expect(output()).toHaveTextContent('Step 1')
    expect(onStepChange).toHaveBeenCalledTimes(2)
    expect(onStepChange).toHaveBeenLastCalledWith(
      0,
      'previous',
      expect.anything()
    )

    await userEvent.click(nextButton())

    expect(onStepChange).toHaveBeenCalledTimes(3)
    expect(onStepChange).toHaveBeenLastCalledWith(
      1,
      'next',
      expect.anything()
    )

    // Use fireEvent to trigger the event fast
    fireEvent.click(previousButton())

    await waitFor(() => {
      expect(previousButton()).toBeNull()
      expect(onStepChange).toHaveBeenCalledTimes(4)
      expect(onStepChange).toHaveBeenLastCalledWith(
        0,
        'previous',
        expect.anything()
      )
      expect(previousButton()).not.toBeInTheDocument()
    })
  })

  it('should have previousStep in "onStepChange" when navigating back and forth', async () => {
    const onStepChange = vi.fn()

    render(
      <Wizard.Container onStepChange={onStepChange} mode="loose">
        <Wizard.Step title="Step 1">
          <output>Step 1</output>
          <Wizard.Buttons />
        </Wizard.Step>

        <Wizard.Step title="Step 2">
          <output>Step 2</output>
          <Wizard.Buttons />
        </Wizard.Step>
      </Wizard.Container>
    )

    await userEvent.click(nextButton())

    expect(onStepChange).toHaveBeenCalledTimes(1)
    expect(onStepChange).toHaveBeenLastCalledWith(1, 'next', {
      preventNavigation: expect.any(Function),
      totalSteps: 2,
      previousStep: { index: 0 },
    })

    await userEvent.click(previousButton())

    expect(onStepChange).toHaveBeenCalledTimes(2)
    expect(onStepChange).toHaveBeenLastCalledWith(0, 'previous', {
      preventNavigation: expect.any(Function),
      totalSteps: 2,
      previousStep: { index: 1 },
    })

    await userEvent.click(nextButton())

    expect(onStepChange).toHaveBeenCalledTimes(3)
    expect(onStepChange).toHaveBeenLastCalledWith(1, 'next', {
      preventNavigation: expect.any(Function),
      totalSteps: 2,
      previousStep: { index: 0 },
    })
  })

  it('should provide id prop in "onStepChange"', async () => {
    const onStepChange = vi.fn()

    render(
      <Wizard.Container onStepChange={onStepChange} mode="loose">
        <Wizard.Step title="Step 1" id="step-1">
          <output>Step 1</output>
          <Wizard.Buttons />
        </Wizard.Step>

        <Wizard.Step title="Step 2" id="step-2">
          <output>Step 2</output>
          <Wizard.Buttons />
        </Wizard.Step>
      </Wizard.Container>
    )

    await expandStepIndicator()
    const [firstStep, secondStep] = Array.from(
      document.querySelectorAll('.dnb-step-indicator__item')
    )

    await userEvent.click(secondStep.querySelector('.dnb-anchor'))
    expect(output()).toHaveTextContent('Step 2')
    expect(onStepChange).toHaveBeenCalledTimes(1)
    expect(onStepChange).toHaveBeenLastCalledWith(1, 'next', {
      id: 'step-2',
      previousStep: { index: 0, id: 'step-1' },
      preventNavigation: expect.any(Function),
      totalSteps: 2,
    })

    await userEvent.click(firstStep.querySelector('.dnb-anchor'))
    expect(output()).toHaveTextContent('Step 1')
    expect(onStepChange).toHaveBeenCalledTimes(2)
    expect(onStepChange).toHaveBeenLastCalledWith(0, 'previous', {
      id: 'step-1',
      previousStep: { index: 1, id: 'step-2' },
      preventNavigation: expect.any(Function),
      totalSteps: 2,
    })

    await userEvent.click(nextButton())

    expect(onStepChange).toHaveBeenCalledTimes(3)
    expect(onStepChange).toHaveBeenLastCalledWith(1, 'next', {
      id: 'step-2',
      previousStep: { index: 0, id: 'step-1' },
      preventNavigation: expect.any(Function),
      totalSteps: 2,
    })
  })

  it('should support navigating back and forth and only show one step at a time', async () => {
    const Step1 = () => (
      <Wizard.Step title="Step 1">
        <output>Step 1</output>
        <Wizard.Buttons />
      </Wizard.Step>
    )

    const Step2 = () => (
      <Wizard.Step title="Step 2">
        <output>Step 2</output>
        <Wizard.Buttons />
      </Wizard.Step>
    )

    const Summary = () => {
      const { summaryTitle } = Form.useTranslation().Step
      return (
        <Wizard.Step title={summaryTitle}>
          <output>Summary</output>
          <Wizard.Buttons />
        </Wizard.Step>
      )
    }

    const onStepChange = async (step, mode) => {
      if (mode === 'next') {
        await wait(100)
      }
    }

    render(
      <Form.Handler>
        <Wizard.Container onStepChange={onStepChange}>
          <Step1 />
          <Step2 />
          <Summary />
        </Wizard.Container>
      </Form.Handler>
    )

    expect(output()).toHaveTextContent('Step 1')
    expect(document.querySelectorAll('output')).toHaveLength(1)

    await userEvent.click(nextButton())

    expect(document.querySelectorAll('output')).toHaveLength(1)

    await waitFor(() => {
      expect(output()).toHaveTextContent('Step 2')
      expect(document.querySelectorAll('output')).toHaveLength(1)
    })

    await userEvent.click(nextButton())

    expect(document.querySelectorAll('output')).toHaveLength(1)

    await waitFor(() => {
      expect(output()).toHaveTextContent('Summary')
      expect(document.querySelectorAll('output')).toHaveLength(1)
    })

    await userEvent.click(previousButton())

    expect(document.querySelectorAll('output')).toHaveLength(1)

    await waitFor(() => {
      expect(output()).toHaveTextContent('Step 2')
      expect(document.querySelectorAll('output')).toHaveLength(1)
    })

    await userEvent.click(previousButton())

    expect(document.querySelectorAll('output')).toHaveLength(1)

    await waitFor(() => {
      expect(output()).toHaveTextContent('Step 1')
      expect(document.querySelectorAll('output')).toHaveLength(1)
    })
  })

  describe('StrictMode', () => {
    it('should update a wrapped step without id and title when its own hook changes', async () => {
      let value = 0
      const listeners = new Set<() => void>()
      const store = {
        get: () => value,
        set: (next: number) => {
          value = next
          listeners.forEach((listener) => listener())
        },
        subscribe: (listener: () => void) => {
          listeners.add(listener)
          return () => listeners.delete(listener)
        },
      }

      const Step2 = () => {
        const storeValue = useSyncExternalStore(
          store.subscribe,
          store.get,
          store.get
        )
        return (
          <Wizard.Step>
            <output>Value {storeValue}</output>
          </Wizard.Step>
        )
      }

      render(
        <StrictMode>
          <Form.Handler>
            <Wizard.Container initialActiveIndex={1}>
              <Wizard.Step>
                <output>Step 1</output>
              </Wizard.Step>
              <Step2 />
            </Wizard.Container>
          </Form.Handler>
        </StrictMode>
      )

      expect(output()).toHaveTextContent('Value 0')

      await act(async () => {
        store.set(7)
      })

      expect(output()).toHaveTextContent('Value 7')
    })

    it('should keep the state of a wrapped step without id and title when another wrapped step is shown or hidden', async () => {
      const Step1 = () => {
        const [state, setState] = useState('initial')
        useEffect(() => {
          const timeout = setTimeout(() => setState('loaded'), 1)
          return () => clearTimeout(timeout)
        }, [])
        return (
          <Wizard.Step>
            <output>Step 1 {state}</output>
          </Wizard.Step>
        )
      }
      const Step2 = () => <Wizard.Step>Step 2</Wizard.Step>

      let toggle: () => void
      const MyWizard = () => {
        const [show, setShow] = useState(false)
        toggle = () => setShow((show) => !show)
        return (
          <Form.Handler>
            <Wizard.Container>
              <Step1 />
              {show && <Step2 />}
              <Wizard.Step>Step 3</Wizard.Step>
            </Wizard.Container>
          </Form.Handler>
        )
      }

      render(
        <StrictMode>
          <MyWizard />
        </StrictMode>
      )

      await waitFor(() => {
        expect(output()).toHaveTextContent('Step 1 loaded')
      })

      act(() => toggle())
      expect(output()).toHaveTextContent('Step 1 loaded')

      act(() => toggle())
      expect(output()).toHaveTextContent('Step 1 loaded')
    })

    it('should support rendering without id and title', async () => {
      const Step1 = () => (
        <Wizard.Step>
          <output>Step 1</output>
          <Wizard.Buttons />
        </Wizard.Step>
      )

      const Step2 = () => (
        <Wizard.Step>
          <output>Step 2</output>
          <Wizard.Buttons />
        </Wizard.Step>
      )

      const Summary = () => {
        return (
          <Wizard.Step>
            <output>Summary</output>
            <Wizard.Buttons />
          </Wizard.Step>
        )
      }

      const onStepChange = async (step, mode) => {
        if (mode === 'next') {
          await wait(100)
        }
      }

      render(
        <StrictMode>
          <Form.Handler>
            <Wizard.Container onStepChange={onStepChange}>
              <Step1 />
              <Step2 />
              <Summary />
            </Wizard.Container>
          </Form.Handler>
        </StrictMode>
      )

      expect(output()).toHaveTextContent('Step 1')
      expect(document.querySelectorAll('output')).toHaveLength(1)

      await userEvent.click(nextButton())

      expect(document.querySelectorAll('output')).toHaveLength(1)

      await waitFor(() => {
        expect(output()).toHaveTextContent('Step 2')
        expect(document.querySelectorAll('output')).toHaveLength(1)
      })

      await userEvent.click(nextButton())

      expect(document.querySelectorAll('output')).toHaveLength(1)

      await waitFor(() => {
        expect(output()).toHaveTextContent('Summary')
        expect(document.querySelectorAll('output')).toHaveLength(1)
      })

      await userEvent.click(previousButton())

      expect(document.querySelectorAll('output')).toHaveLength(1)

      await waitFor(() => {
        expect(output()).toHaveTextContent('Step 2')
        expect(document.querySelectorAll('output')).toHaveLength(1)
      })

      await userEvent.click(previousButton())

      expect(document.querySelectorAll('output')).toHaveLength(1)

      await waitFor(() => {
        expect(output()).toHaveTextContent('Step 1')
        expect(document.querySelectorAll('output')).toHaveLength(1)
      })
    })

    it('should support navigating back and forth and only show one step at a time', async () => {
      const Step1 = () => (
        <Wizard.Step title="Step 1">
          <output>Step 1</output>
          <Wizard.Buttons />
        </Wizard.Step>
      )

      const Step2 = () => (
        <Wizard.Step title="Step 2">
          <output>Step 2</output>
          <Wizard.Buttons />
        </Wizard.Step>
      )

      const Summary = () => {
        const { summaryTitle } = Form.useTranslation().Step
        return (
          <Wizard.Step title={summaryTitle}>
            <output>Summary</output>
            <Wizard.Buttons />
          </Wizard.Step>
        )
      }

      const onStepChange = async (step, mode) => {
        if (mode === 'next') {
          await wait(100)
        }
      }

      render(
        <StrictMode>
          <Form.Handler>
            <Wizard.Container onStepChange={onStepChange}>
              <Step1 />
              <Step2 />
              <Summary />
            </Wizard.Container>
          </Form.Handler>
        </StrictMode>
      )

      expect(output()).toHaveTextContent('Step 1')
      expect(document.querySelectorAll('output')).toHaveLength(1)

      await userEvent.click(nextButton())

      expect(document.querySelectorAll('output')).toHaveLength(1)

      await waitFor(() => {
        expect(output()).toHaveTextContent('Step 2')
        expect(document.querySelectorAll('output')).toHaveLength(1)
      })

      await userEvent.click(nextButton())

      expect(document.querySelectorAll('output')).toHaveLength(1)

      await waitFor(() => {
        expect(output()).toHaveTextContent('Summary')
        expect(document.querySelectorAll('output')).toHaveLength(1)
      })

      await userEvent.click(previousButton())

      expect(document.querySelectorAll('output')).toHaveLength(1)

      await waitFor(() => {
        expect(output()).toHaveTextContent('Step 2')
        expect(document.querySelectorAll('output')).toHaveLength(1)
      })

      await userEvent.click(previousButton())

      expect(document.querySelectorAll('output')).toHaveLength(1)

      await waitFor(() => {
        expect(output()).toHaveTextContent('Step 1')
        expect(document.querySelectorAll('output')).toHaveLength(1)
      })
    })

    it('should support the Translation component for titles', async () => {
      const Step1 = () => (
        <Wizard.Step title={<Translation id="Modal.dialogTitle" />}>
          <output>Step 1</output>
          <Wizard.Buttons />
        </Wizard.Step>
      )

      const Step2 = () => (
        <Wizard.Step title={<Translation id="HelpButton.title" />}>
          <output>Step 2</output>
          <Wizard.Buttons />
        </Wizard.Step>
      )

      const Summary = () => {
        const { summaryTitle } = Form.useTranslation().Step
        return (
          <Wizard.Step title={summaryTitle}>
            <output>Summary</output>
            <Wizard.Buttons />
          </Wizard.Step>
        )
      }

      const onStepChange = async (step, mode) => {
        if (mode === 'next') {
          await wait(100)
        }
      }

      render(
        <StrictMode>
          <Form.Handler>
            <Wizard.Container
              expandedInitially
              onStepChange={onStepChange}
            >
              <Step1 />
              <Step2 />
              <Summary />
            </Wizard.Container>
          </Form.Handler>
        </StrictMode>
      )

      expect(screen.getAllByText('Separat vindu')).toHaveLength(2)
      expect(screen.getByText('Hjelpetekst')).toBeInTheDocument()

      expect(output()).toHaveTextContent('Step 1')
      expect(document.querySelectorAll('output')).toHaveLength(1)

      await userEvent.click(nextButton())

      expect(document.querySelectorAll('output')).toHaveLength(1)

      await waitFor(() => {
        expect(output()).toHaveTextContent('Step 2')
        expect(document.querySelectorAll('output')).toHaveLength(1)
      })

      await userEvent.click(nextButton())

      expect(document.querySelectorAll('output')).toHaveLength(1)

      await waitFor(() => {
        expect(output()).toHaveTextContent('Summary')
        expect(document.querySelectorAll('output')).toHaveLength(1)
      })

      await userEvent.click(previousButton())

      expect(document.querySelectorAll('output')).toHaveLength(1)

      await waitFor(() => {
        expect(output()).toHaveTextContent('Step 2')
        expect(document.querySelectorAll('output')).toHaveLength(1)
      })

      await userEvent.click(previousButton())

      expect(document.querySelectorAll('output')).toHaveLength(1)

      await waitFor(() => {
        expect(output()).toHaveTextContent('Step 1')
        expect(document.querySelectorAll('output')).toHaveLength(1)
      })
    })
  })

  it('should support navigating back and forth with async validators', async () => {
    const onChangeValidator = async (value: string) => {
      if (value !== 'valid') {
        return new Error('onChangeValidator-error')
      }

      return undefined
    }

    const onBlurValidator = async (value: string) => {
      if (value !== 'valid') {
        return new Error('onBlurValidator-error')
      }

      return undefined
    }

    render(
      <Wizard.Container omitFocusManagement expandedInitially>
        <Wizard.Step title="Step 1">
          <output>Step 1</output>
          <Field.String
            path="/foo"
            required
            onChangeValidator={onChangeValidator}
            onBlurValidator={onBlurValidator}
          />
          <Wizard.PreviousButton />
          <Wizard.NextButton />
        </Wizard.Step>

        <Wizard.Step title="Step 2">
          <output>Step 2</output>
          <Field.String path="/bar" required />
          <Wizard.PreviousButton />
          <Wizard.NextButton />
        </Wizard.Step>

        <Wizard.Step title="Step 3">
          <Wizard.PreviousButton />
        </Wizard.Step>
      </Wizard.Container>
    )

    const input = () => document.querySelector('input')

    const [, secondStep] = Array.from(
      document.querySelectorAll('.dnb-step-indicator__item')
    )
    expect(output()).toHaveTextContent('Step 1')
    expect(document.querySelector('.dnb-form-status')).toBeNull()

    await userEvent.click(nextButton())

    expect(output()).toHaveTextContent('Step 1')
    expect(document.querySelector('.dnb-form-status')).toHaveTextContent(
      nb.Field.errorRequired
    )

    await userEvent.type(input(), 'invalid')
    fireEvent.click(nextButton())

    expect(output()).toHaveTextContent('Step 1')
    expect(document.querySelector('.dnb-form-status')).toHaveTextContent(
      'onChangeValidator-error'
    )

    fireEvent.blur(input())

    await waitFor(() => {
      expect(output()).toHaveTextContent('Step 1')
      expect(document.querySelector('.dnb-form-status')).toHaveTextContent(
        'onBlurValidator-error'
      )
    })

    fireEvent.change(input(), { target: { value: 'valid' } })
    await userEvent.click(nextButton())

    expect(output()).toHaveTextContent('Step 2')
    expect(document.querySelector('.dnb-form-status')).toBeNull()

    await userEvent.click(nextButton())

    expect(output()).toHaveTextContent('Step 2')
    expect(document.querySelector('.dnb-form-status')).toHaveTextContent(
      nb.Field.errorRequired
    )

    await userEvent.click(previousButton())

    expect(output()).toHaveTextContent('Step 1')
    expect(document.querySelectorAll('.dnb-form-status')).toHaveLength(1)
    expect(secondStep.querySelector('.dnb-form-status')).toHaveTextContent(
      nb.Step.stepHasError
    )

    await userEvent.type(input(), '{Backspace>8}invalid')
    fireEvent.click(nextButton())

    expect(output()).toHaveTextContent('Step 1')
    expect(document.querySelectorAll('.dnb-form-status')).toHaveLength(2)
    expect(secondStep.querySelector('.dnb-form-status')).toHaveTextContent(
      nb.Step.stepHasError
    )
    expect(content().querySelector('.dnb-form-status')).toHaveTextContent(
      'onChangeValidator-error'
    )

    fireEvent.blur(input())

    await waitFor(() => {
      expect(output()).toHaveTextContent('Step 1')
      expect(
        content().querySelector('.dnb-form-status')
      ).toHaveTextContent('onBlurValidator-error')
    })

    fireEvent.change(input(), { target: { value: 'valid' } })
    await userEvent.click(nextButton())

    expect(output()).toHaveTextContent('Step 2')
    expect(document.querySelectorAll('.dnb-form-status')).toHaveLength(1)
    expect(document.querySelector('.dnb-form-status')).toHaveTextContent(
      nb.Field.errorRequired
    )
  }, 20000)

  it('should set initialActiveIndex initially but not react on changes', () => {
    const { rerender } = render(
      <Wizard.Container initialActiveIndex={1}>
        <Wizard.Step title="Step 1">
          <output>Step 1</output>
        </Wizard.Step>

        <Wizard.Step title="Step 2">
          <output>Step 2</output>
        </Wizard.Step>

        <Wizard.Step title="Step 3">
          <output>Step 3</output>
        </Wizard.Step>
      </Wizard.Container>
    )

    expect(output()).toHaveTextContent('Step 2')

    rerender(
      <Wizard.Container initialActiveIndex={2}>
        <Wizard.Step title="Step 1">
          <output>Step 1</output>
        </Wizard.Step>

        <Wizard.Step title="Step 2">
          <output>Step 2</output>
        </Wizard.Step>

        <Wizard.Step title="Step 3">
          <output>Step 3</output>
        </Wizard.Step>
      </Wizard.Container>
    )

    expect(output()).toHaveTextContent('Step 2')
  })

  it('supports wizard layout to be in their own components', async () => {
    let context = null

    const Step1 = () => {
      context = Wizard.useStep()
      return (
        <Wizard.Step title="Step 1">
          <output>Step 1</output>
          <Wizard.Buttons />
        </Wizard.Step>
      )
    }

    const Step2 = () => {
      return (
        <Wizard.Step title="Step 2">
          <output>Step 2</output>
          <Wizard.Buttons />
        </Wizard.Step>
      )
    }
    const Step3 = () => {
      return (
        <Wizard.Step title="Step 3">
          <output>Step 3</output>
          <Wizard.Buttons />
        </Wizard.Step>
      )
    }

    const { rerender } = render(
      <Wizard.Container aria-label="step 1">
        <Step1 />
        <Step2 />
        <Step3 />
      </Wizard.Container>
    )

    expect(output()).toHaveTextContent('Step 1')
    expect(context.activeIndex).toBe(0)

    rerender(
      <Wizard.Container aria-label="step 2">
        <Step1 />
        <Step2 />
        <Step3 />
      </Wizard.Container>
    )
    await userEvent.click(nextButton())

    expect(output()).toHaveTextContent('Step 2')
    expect(context.activeIndex).toBe(1)

    rerender(
      <Wizard.Container aria-label="step 3">
        <Step1 />
        <Step2 />
        <Step3 />
      </Wizard.Container>
    )
    await userEvent.click(nextButton())

    expect(output()).toHaveTextContent('Step 3')
    expect(context.activeIndex).toBe(2)
  })

  it('should trigger next step when submitting the form', async () => {
    const onSubmit: OnSubmit = vi.fn()
    const onStepChange = vi.fn()

    render(
      <Form.Handler onSubmit={onSubmit}>
        <Wizard.Container onStepChange={onStepChange} mode="loose">
          <Wizard.Step title="Step 1">
            <output>Step 1</output>
            <Wizard.NextButton />
          </Wizard.Step>

          <Wizard.Step title="Step 2">
            <output>Step 2</output>
            <Wizard.PreviousButton />
            <Wizard.NextButton />
          </Wizard.Step>

          <Wizard.Step title="Step 3">
            <output>Step 3</output>
            <Form.SubmitButton />
          </Wizard.Step>
        </Wizard.Container>
      </Form.Handler>
    )

    expect(output()).toHaveTextContent('Step 1')

    const form = document.querySelector('form')

    fireEvent.submit(form)

    expect(onSubmit).toHaveBeenCalledTimes(0)
    expect(onStepChange).toHaveBeenCalledTimes(1)
    await waitFor(() => {
      expect(output()).toHaveTextContent('Step 2')
    })

    fireEvent.submit(form)

    expect(onSubmit).toHaveBeenCalledTimes(0)
    expect(onStepChange).toHaveBeenCalledTimes(2)
    await waitFor(() => {
      expect(output()).toHaveTextContent('Step 3')
    })

    fireEvent.submit(form)

    expect(onSubmit).toHaveBeenCalledTimes(1)
    expect(onStepChange).toHaveBeenCalledTimes(2)
    expect(output()).toHaveTextContent('Step 3')
  })

  it('should submit after correcting an onChangeValidator error when returning to a step', async () => {
    const onSubmit: OnSubmit = vi.fn()
    const onChangeValidator = vi.fn((value: boolean) =>
      value === true ? undefined : new Error('Consent required')
    )

    render(
      <Form.Handler onSubmit={onSubmit}>
        <Wizard.Container>
          <Wizard.Step title="Step 1">
            <output>Step 1</output>
            <Wizard.Buttons />
          </Wizard.Step>

          <Wizard.Step title="Step 2">
            <output>Step 2</output>
            <Field.Boolean
              label="Consent"
              path="/consent"
              variant="checkbox"
              required
              onChangeValidator={onChangeValidator}
            />
            <Wizard.Buttons />
            <Form.SubmitButton />
          </Wizard.Step>
        </Wizard.Container>
      </Form.Handler>
    )

    await userEvent.click(nextButton())
    await userEvent.click(document.querySelector('input'))
    await userEvent.click(document.querySelector('input'))

    expect(document.querySelector('.dnb-form-status')).toHaveTextContent(
      'Consent required'
    )

    await userEvent.click(previousButton())
    await userEvent.click(nextButton())
    await userEvent.click(document.querySelector('input'))

    await waitFor(() => {
      expect(document.querySelector('.dnb-form-status')).toBeNull()
    })

    await userEvent.click(submitButton())

    expect(onSubmit).toHaveBeenCalledTimes(1)
  })

  it('should submit after correcting a checkbox error following step navigation', async () => {
    const onSubmit: OnSubmit = vi.fn()

    render(
      <Form.Handler id="wizard-checkbox-error" onSubmit={onSubmit}>
        <Wizard.Container>
          <Wizard.Step title="Step 1">
            <Wizard.Buttons />
          </Wizard.Step>
          <Wizard.Step title="Step 2">
            <Field.Boolean
              path="/test"
              variant="checkbox"
              onChangeValidator={(value) =>
                value === true ? undefined : Error('test error')
              }
            />
            <Wizard.Buttons />
            <Form.SubmitButton />
          </Wizard.Step>
        </Wizard.Container>
      </Form.Handler>
    )

    await userEvent.click(nextButton())
    await userEvent.click(document.querySelector('input'))
    await userEvent.click(document.querySelector('input'))
    await userEvent.click(previousButton())
    await userEvent.click(nextButton())
    await userEvent.click(document.querySelector('input'))
    await userEvent.click(submitButton())

    expect(onSubmit).toHaveBeenCalledTimes(1)
  })

  it('should keep current step on rerender', async () => {
    const onStepChange = vi.fn()

    render(
      <Form.Handler>
        <Wizard.Container mode="loose" onStepChange={onStepChange}>
          <Wizard.Step title="Step 1">
            <output>Step 1</output>
            <button
              type="button" // needed in order to not submit the form
              id="not-submit"
            >
              not-submit
            </button>
            <button
              // no type is defined
              id="submit"
            >
              submit
            </button>
          </Wizard.Step>

          <Wizard.Step title="Step 2">
            <output>Step 2</output>
          </Wizard.Step>
        </Wizard.Container>
      </Form.Handler>
    )

    expect(output()).toHaveTextContent('Step 1')

    await userEvent.click(document.querySelector('#not-submit'))

    expect(output()).toHaveTextContent('Step 1')
    expect(onStepChange).toHaveBeenCalledTimes(0)

    await userEvent.click(document.querySelector('#submit'))

    expect(output()).toHaveTextContent('Step 2')
    expect(onStepChange).toHaveBeenCalledTimes(1)
  })

  describe('dynamic steps', () => {
    it('should not render excluded steps', async () => {
      render(
        <Wizard.Container mode="loose">
          <Wizard.Step title="Step 1" include={false}>
            <output>Step 1</output>
          </Wizard.Step>

          <Wizard.Step title="Step 2">
            <output>Step 2</output>
          </Wizard.Step>
        </Wizard.Container>
      )

      expect(output()).toHaveTextContent('Step 2')

      await expandStepIndicator()

      expect(
        document.querySelectorAll('.dnb-step-indicator__item')
      ).toHaveLength(1)
    })

    it('should render dynamically enabled steps', async () => {
      const { rerender } = render(
        <Wizard.Container mode="loose">
          <Wizard.Step title="Step 1" include={false}>
            <output>Step 1</output>
          </Wizard.Step>

          <Wizard.Step title="Step 2">
            <output>Step 2</output>
          </Wizard.Step>
        </Wizard.Container>
      )

      expect(output()).toHaveTextContent('Step 2')
      expect(
        document.querySelector('.dnb-step-indicator')
      ).toHaveTextContent('Steg 1 av 1')
      expect(
        document.querySelector('.dnb-step-indicator__trigger__button')
      ).toHaveTextContent('Step 2')

      await expandStepIndicator()
      expect(
        document.querySelectorAll('.dnb-step-indicator__item')
      ).toHaveLength(1)

      rerender(
        <Wizard.Container mode="loose">
          <Wizard.Step title="Step 1">
            <output>Step 1</output>
            <Field.String path="/something" />
          </Wizard.Step>

          <Wizard.Step title="Step 2">
            <output>Step 2</output>
          </Wizard.Step>
        </Wizard.Container>
      )

      expect(output()).toHaveTextContent('Step 1')
      expect(
        document.querySelector('.dnb-step-indicator')
      ).toHaveTextContent('Steg 2 av 2')
      expect(
        document.querySelector('.dnb-step-indicator__trigger__button')
      ).toHaveTextContent('Step 1')

      expect(
        document.querySelectorAll('.dnb-step-indicator__item')
      ).toHaveLength(2)

      rerender(
        <Wizard.Container mode="loose">
          <Wizard.Step title="Step 1" include={false}>
            <output>Step 1</output>
            <Field.String path="/something" />
          </Wizard.Step>

          <Wizard.Step title="Step 2">
            <output>Step 2</output>
          </Wizard.Step>
        </Wizard.Container>
      )

      expect(output()).toHaveTextContent('Step 2')
      expect(
        document.querySelector('.dnb-step-indicator')
      ).toHaveTextContent('Steg 1 av 1')
      expect(
        document.querySelector('.dnb-step-indicator__trigger__button')
      ).toHaveTextContent('Step 2')

      expect(
        document.querySelectorAll('.dnb-step-indicator__item')
      ).toHaveLength(1)

      rerender(
        <Wizard.Container mode="loose">
          <Wizard.Step title="Step 1" include={false}>
            <output>Step 1</output>
            <Field.String path="/something" />
          </Wizard.Step>

          <Wizard.Step title="Step 2" include={false}>
            <output>Step 2</output>
          </Wizard.Step>
        </Wizard.Container>
      )

      expect(output()).toBeNull()
      expect(
        document.querySelector('.dnb-step-indicator')
      ).toHaveTextContent('Steg 1 av 1')
      expect(
        document.querySelector('.dnb-step-indicator__trigger__button')
      ).toHaveTextContent(/^Steg 1 av 1:$/)
      expect(
        document.querySelectorAll('.dnb-step-indicator__item')
      ).toHaveLength(0)
    })

    it('should update include steps without rerendering', async () => {
      const initialData = {
        showStep1: true,
        showStep2: true,
      }

      const Step1 = () => {
        const { data } = Form.useData<typeof initialData>()
        return (
          <Wizard.Step title="Step 1" include={data?.showStep1}>
            <output>Step 1</output>
            <Field.Boolean id="toggleStep2" path="/showStep2" />
            <Wizard.Buttons />
          </Wizard.Step>
        )
      }

      const Step2 = () => {
        const { data } = Form.useData<typeof initialData>()
        return (
          <Wizard.Step title="Step 2" include={data?.showStep2}>
            <output>Step 2</output>
            <Field.Boolean id="toggleStep1" path="/showStep1" />
            <Wizard.Buttons />
          </Wizard.Step>
        )
      }

      const MyForm = () => {
        return (
          <Form.Handler defaultData={initialData}>
            <Wizard.Container>
              <Step1 />
              <Step2 />
            </Wizard.Container>
          </Form.Handler>
        )
      }

      render(<MyForm />)

      expect(output()).toHaveTextContent('Step 1')
      await expandStepIndicator()
      expect(
        document.querySelectorAll('.dnb-step-indicator__item')
      ).toHaveLength(2)
      expect(previousButton()).toBeNull()
      expect(nextButton()).toBeInTheDocument()

      await userEvent.click(document.querySelector('#toggleStep2'))

      expect(output()).toHaveTextContent('Step 1')
      expect(
        document.querySelectorAll('.dnb-step-indicator__item')
      ).toHaveLength(1)
      expect(previousButton()).toBeNull()
      expect(nextButton()).not.toBeInTheDocument()

      await userEvent.click(document.querySelector('#toggleStep2'))

      expect(
        document.querySelectorAll('.dnb-step-indicator__item')
      ).toHaveLength(2)
      expect(previousButton()).toBeNull()
      expect(nextButton()).toBeInTheDocument()
    })

    it('should not render excluded steps based on paths and includeWhen', async () => {
      render(
        <Form.Handler
          data={{
            enabledStep: 'does not match',
          }}
        >
          <Wizard.Container mode="loose">
            <Wizard.Step
              title="Step 1"
              includeWhen={{ path: '/enabledStep', hasValue: 'match me' }}
            >
              <output>Step 1</output>
            </Wizard.Step>

            <Wizard.Step title="Step 2">
              <output>Step 2</output>
            </Wizard.Step>
          </Wizard.Container>
        </Form.Handler>
      )
      await expandStepIndicator()
      expect(output()).toHaveTextContent('Step 2')
      expect(
        document.querySelectorAll('.dnb-step-indicator__item')
      ).toHaveLength(1)
    })

    it('should render excluded steps based on paths and includeWhen with hasValue', async () => {
      render(
        <Form.Handler defaultData={{ enabledStep: 'group-1' }}>
          <Wizard.Container mode="loose">
            <Wizard.Step
              title="Step 1"
              includeWhen={{
                path: '/enabledStep',
                hasValue: (value) => {
                  return value === 'group-1'
                },
              }}
            >
              <output>Step 1</output>
            </Wizard.Step>

            <Wizard.Step title="Step 2">
              <output>Step 2</output>
            </Wizard.Step>
          </Wizard.Container>
        </Form.Handler>
      )

      await expandStepIndicator()
      expect(output()).toHaveTextContent('Step 1')
      expect(
        document.querySelectorAll('.dnb-step-indicator__item')
      ).toHaveLength(2)
    })

    it('should render dynamically enabled steps based on paths and includeWhen', async () => {
      render(
        <Form.Handler defaultData={{ enabledStep: 'group-2' }}>
          <Field.Selection path="/enabledStep" variant="button">
            <Field.Option value="group-1" title="1" />
            <Field.Option value="group-2" title="2" />
            <Field.Option value="invalid" title="invalid" />
          </Field.Selection>

          <Wizard.Container mode="loose">
            <Wizard.Step
              title="Step 1"
              includeWhen={{ path: '/enabledStep', hasValue: 'group-1' }}
            >
              <output>Step 1</output>
              <Wizard.Buttons />
            </Wizard.Step>

            <Wizard.Step
              title="Step 2"
              includeWhen={{ path: '/enabledStep', hasValue: 'group-2' }}
            >
              <output>Step 2</output>
              <Wizard.Buttons />
            </Wizard.Step>

            <Wizard.Step
              title="Step 3"
              includeWhen={{
                path: '/enabledStep',
                hasValue: (value) => {
                  return value === 'group-1'
                },
              }}
            >
              <output>Step 3</output>
              <Wizard.Buttons />
            </Wizard.Step>
          </Wizard.Container>
        </Form.Handler>
      )

      await expandStepIndicator()
      const [groupOne, groupTwo] = Array.from(
        document.querySelectorAll('.dnb-chip input')
      )

      expect(output()).toHaveTextContent('Step 2')
      expect(
        document.querySelector('.dnb-step-indicator')
      ).toHaveTextContent('Steg 1 av 1')
      expect(
        document.querySelectorAll('.dnb-step-indicator__item')
      ).toHaveLength(1)
      expect(previousButton()).toBeNull()
      expect(nextButton()).toBeNull()

      await userEvent.click(groupOne)

      expect(output()).toHaveTextContent('Step 1')
      expect(
        document.querySelector('.dnb-step-indicator')
      ).toHaveTextContent('Steg 1 av 2')
      expect(
        document.querySelectorAll('.dnb-step-indicator__item')
      ).toHaveLength(2)
      expect(previousButton()).toBeNull()
      expect(nextButton()).toBeInTheDocument()

      await userEvent.click(groupTwo)

      expect(output()).toHaveTextContent('Step 2')
      expect(
        document.querySelector('.dnb-step-indicator')
      ).toHaveTextContent('Steg 1 av 1')
      expect(
        document.querySelectorAll('.dnb-step-indicator__item')
      ).toHaveLength(1)
      expect(previousButton()).toBeNull()
      expect(nextButton()).toBeNull()

      await userEvent.click(
        document.querySelectorAll('.dnb-chip input')[2]
      )

      expect(output()).toBeNull()
      expect(
        document.querySelector('.dnb-step-indicator__trigger__button')
      ).toHaveTextContent(/^Steg 1 av 1:$/)
      expect(
        document.querySelectorAll('.dnb-step-indicator__item')
      ).toHaveLength(0)
      expect(previousButton()).toBeNull()
      expect(nextButton()).toBeNull()
    })

    it('should render dynamically enabled steps based on includeWhen with isValid', async () => {
      render(
        <Form.Handler>
          <Field.Boolean id="enableStep" path="/enabledStep" required />

          <Wizard.Container mode="loose">
            <Wizard.Step
              title="Step 1"
              includeWhen={{ path: '/enabledStep', isValid: true }}
            >
              <output>Step 1</output>
              <Wizard.Buttons />
            </Wizard.Step>

            <Wizard.Step title="Step 2">
              <output>Step 2</output>
              <Wizard.Buttons />
            </Wizard.Step>
          </Wizard.Container>
        </Form.Handler>
      )

      await expandStepIndicator()

      expect(output()).toHaveTextContent('Step 2')
      expect(
        document.querySelector('.dnb-step-indicator')
      ).toHaveTextContent('Steg 1 av 1')
      expect(
        document.querySelectorAll('.dnb-step-indicator__item')
      ).toHaveLength(1)

      await userEvent.click(document.querySelector('#enableStep'))

      await waitFor(() => {
        expect(output()).toHaveTextContent('Step 1')
      })
      expect(
        document.querySelector('.dnb-step-indicator')
      ).toHaveTextContent('Steg 1 av 2')
      expect(
        document.querySelectorAll('.dnb-step-indicator__item')
      ).toHaveLength(2)
    })

    it('should render dynamically enabled wrapped steps based on includeWhen', async () => {
      const Step1 = () => {
        return (
          <Wizard.Step
            title="Step 1"
            includeWhen={{ path: '/enabledStep', hasValue: 'group-1' }}
          >
            <output>Step 1</output>
            <Wizard.Buttons />
          </Wizard.Step>
        )
      }

      render(
        <Form.Handler defaultData={{ enabledStep: 'group-2' }}>
          <Field.Selection path="/enabledStep" variant="button">
            <Field.Option value="group-1" title="1" />
            <Field.Option value="group-2" title="2" />
          </Field.Selection>

          <Wizard.Container mode="loose">
            <Step1 />

            <Wizard.Step title="Step 2">
              <output>Step 2</output>
              <Wizard.Buttons />
            </Wizard.Step>
          </Wizard.Container>
        </Form.Handler>
      )

      await expandStepIndicator()
      const [groupOne] = Array.from(
        document.querySelectorAll('.dnb-chip input')
      )

      expect(output()).toHaveTextContent('Step 2')
      expect(
        document.querySelector('.dnb-step-indicator')
      ).toHaveTextContent('Steg 1 av 1')
      expect(
        document.querySelectorAll('.dnb-step-indicator__item')
      ).toHaveLength(1)

      await userEvent.click(groupOne)

      await waitFor(() => {
        expect(output()).toHaveTextContent('Step 1')
      })
      expect(
        document.querySelector('.dnb-step-indicator')
      ).toHaveTextContent('Steg 1 av 2')
      expect(
        document.querySelectorAll('.dnb-step-indicator__item')
      ).toHaveLength(2)
    })

    it('should show and hide a wrapped step that uses hooks', async () => {
      const Step2 = () => {
        const { totalSteps } = Wizard.useStep()
        return (
          <Wizard.Step title="Step 2">
            <output>Step 2 of {totalSteps}</output>
            <Wizard.Buttons />
          </Wizard.Step>
        )
      }

      const MyWizard = () => {
        const { data } = Form.useData<{ showStep2?: boolean }>()
        return (
          <Wizard.Container mode="loose">
            <Wizard.Step title="Step 1">
              <Field.Boolean path="/showStep2" label="Show step 2" />
              <Wizard.Buttons />
            </Wizard.Step>

            {data?.showStep2 && <Step2 />}

            <Wizard.Step title="Step 3">
              <output>Step 3</output>
              <Wizard.Buttons />
            </Wizard.Step>
          </Wizard.Container>
        )
      }

      render(
        <Form.Handler>
          <MyWizard />
        </Form.Handler>
      )

      await expandStepIndicator()
      expect(
        document.querySelectorAll('.dnb-step-indicator__item')
      ).toHaveLength(2)

      const checkbox = document.querySelector('input[type="checkbox"]')

      await userEvent.click(checkbox)
      expect(
        document.querySelectorAll('.dnb-step-indicator__item')
      ).toHaveLength(3)

      await userEvent.click(checkbox)
      expect(
        document.querySelectorAll('.dnb-step-indicator__item')
      ).toHaveLength(2)

      // The active step is not mounted again, so the field keeps its focus
      expect(document.querySelector('input[type="checkbox"]')).toBe(
        checkbox
      )
      expect(checkbox).toHaveFocus()
    })

    it('should keep the title of a wrapped step when another wrapped step is shown or hidden', async () => {
      const Step2 = () => <Wizard.Step title="Step 2">Step 2</Wizard.Step>
      const Step3 = () => {
        const [loaded, setLoaded] = useState(false)
        useEffect(() => {
          const timeout = setTimeout(() => setLoaded(true), 1)
          return () => clearTimeout(timeout)
        }, [])
        return (
          <Wizard.Step title={loaded ? 'Step 3 loaded' : 'Step 3 initial'}>
            Step 3
          </Wizard.Step>
        )
      }

      let toggle: () => void
      const MyWizard = () => {
        const [show, setShow] = useState(false)
        toggle = () => setShow((show) => !show)
        return (
          <Wizard.Container mode="loose">
            <Wizard.Step title="Step 1">Step 1</Wizard.Step>
            {show && <Step2 />}
            <Step3 />
          </Wizard.Container>
        )
      }

      render(
        <Form.Handler>
          <MyWizard />
        </Form.Handler>
      )

      await expandStepIndicator()

      const titles = () =>
        Array.from(
          document.querySelectorAll(
            '.dnb-step-indicator__item-content__wrapper'
          )
        ).map((element) => element.textContent)

      // Wait for the state to load, then show and hide once,
      // so the step list gets the loaded title
      await act(async () => {
        await wait(10)
      })
      act(() => toggle())
      act(() => toggle())
      expect(titles()).toEqual(['Step 1', 'Step 3 loaded'])

      act(() => toggle())
      expect(titles()).toEqual(['Step 1', 'Step 2', 'Step 3 loaded'])

      act(() => toggle())
      expect(titles()).toEqual(['Step 1', 'Step 3 loaded'])
    })

    it('should keep the active wrapped step when its title changes from its own hook', async () => {
      let value = 'Loading'
      const listeners = new Set<() => void>()
      const store = {
        get: () => value,
        set: (next: string) => {
          value = next
          listeners.forEach((listener) => listener())
        },
        subscribe: (listener: () => void) => {
          listeners.add(listener)
          return () => listeners.delete(listener)
        },
      }

      const Address = () => {
        const name = useSyncExternalStore(
          store.subscribe,
          store.get,
          store.get
        )
        return (
          <Wizard.Step title={'Address ' + name}>
            <output>Address</output>
          </Wizard.Step>
        )
      }

      render(
        <Form.Handler>
          <Wizard.Container initialActiveIndex={1}>
            <Wizard.Step title="Start">
              <output>Start</output>
            </Wizard.Step>
            <Address />
          </Wizard.Container>
        </Form.Handler>
      )

      expect(output()).toHaveTextContent('Address')

      await act(async () => {
        store.set('Oslo')
      })

      expect(output()).toHaveTextContent('Address')
      expect(document.querySelectorAll('output')).toHaveLength(1)
    })

    it('should give each wrapped step of the same component its own state', async () => {
      const Person = ({ name }: { name: string }) => {
        const [title] = useState('Person ' + name)
        return <Wizard.Step title={title}>{title}</Wizard.Step>
      }

      let toggle: () => void
      const MyWizard = () => {
        const [show, setShow] = useState(false)
        toggle = () => setShow((show) => !show)
        return (
          <Wizard.Container mode="loose">
            <Wizard.Step title="Step 1">Step 1</Wizard.Step>
            {show && <Person name="co-applicant" />}
            <Person name="applicant" />
            {[<Person key="a" name="first list" />]}
            {[<Person key="a" name="second list" />]}
          </Wizard.Container>
        )
      }

      render(
        <Form.Handler>
          <MyWizard />
        </Form.Handler>
      )

      await expandStepIndicator()

      const titles = () =>
        Array.from(
          document.querySelectorAll(
            '.dnb-step-indicator__item-content__wrapper'
          )
        ).map((element) => element.textContent)

      expect(titles()).toEqual([
        'Step 1',
        'Person applicant',
        'Person first list',
        'Person second list',
      ])

      act(() => toggle())

      expect(titles()).toEqual([
        'Step 1',
        'Person co-applicant',
        'Person applicant',
        'Person first list',
        'Person second list',
      ])
    })

    it('should provide "id" prop and "same" mode in "onStepChange"', async () => {
      const onStepChange = vi.fn(async () => null)

      render(
        <Form.Handler defaultData={{ enabledStep: 'group-2' }}>
          <Field.Selection path="/enabledStep" variant="button">
            <Field.Option value="group-1" title="1" />
            <Field.Option value="group-2" title="2" />
          </Field.Selection>

          <Wizard.Container mode="loose" onStepChange={onStepChange}>
            <Wizard.Step
              title="Step 1"
              id="step-1"
              includeWhen={{ path: '/enabledStep', hasValue: 'group-1' }}
            >
              <output>Step 1</output>
              <Wizard.Buttons />
            </Wizard.Step>

            <Wizard.Step
              title="Step 2"
              id="step-2"
              includeWhen={{ path: '/enabledStep', hasValue: 'group-2' }}
            >
              <output>Step 2</output>
              <Wizard.Buttons />
            </Wizard.Step>

            <Wizard.Step
              title="Step 3"
              id="step-3"
              includeWhen={{ path: '/enabledStep', hasValue: 'group-1' }}
            >
              <output>Step 3</output>
              <Wizard.Buttons />
            </Wizard.Step>
          </Wizard.Container>
        </Form.Handler>
      )

      expect(output()).toHaveTextContent('Step 2')
      expect(onStepChange).toHaveBeenCalledTimes(0)

      const [groupOne, groupTwo] = Array.from(
        document.querySelectorAll('.dnb-chip input')
      )

      await userEvent.click(groupOne)

      expect(output()).toHaveTextContent('Step 1')
      expect(onStepChange).toHaveBeenCalledTimes(1)
      expect(onStepChange).toHaveBeenLastCalledWith(
        0,
        'stepListModified',
        {
          id: 'step-1',
          previousStep: { index: 0, id: 'step-1' },
          preventNavigation: expect.any(Function),
          totalSteps: 2,
        }
      )

      await userEvent.click(groupTwo)

      expect(output()).toHaveTextContent('Step 2')
      expect(onStepChange).toHaveBeenCalledTimes(2)
      expect(onStepChange).toHaveBeenLastCalledWith(
        0,
        'stepListModified',
        {
          id: 'step-2',
          previousStep: { index: 0, id: 'step-2' },
          preventNavigation: expect.any(Function),
          totalSteps: 1,
        }
      )

      await userEvent.click(groupOne)

      expect(output()).toHaveTextContent('Step 1')
      expect(onStepChange).toHaveBeenCalledTimes(3)
      expect(onStepChange).toHaveBeenLastCalledWith(
        0,
        'stepListModified',
        {
          id: 'step-1',
          previousStep: { index: 0, id: 'step-1' },
          preventNavigation: expect.any(Function),
          totalSteps: 2,
        }
      )

      await userEvent.click(nextButton())

      expect(output()).toHaveTextContent('Step 3')
      expect(onStepChange).toHaveBeenCalledTimes(4)
      expect(onStepChange).toHaveBeenLastCalledWith(1, 'next', {
        id: 'step-3',
        previousStep: { index: 0, id: 'step-1' },
        preventNavigation: expect.any(Function),
        totalSteps: 2,
      })

      await userEvent.click(groupTwo)

      expect(output()).toHaveTextContent('Step 2')
      expect(onStepChange).toHaveBeenCalledTimes(5)
      expect(onStepChange).toHaveBeenLastCalledWith(
        0,
        'stepListModified',
        {
          id: 'step-2',
          previousStep: { index: 0, id: 'step-2' },
          preventNavigation: expect.any(Function),
          totalSteps: 1,
        }
      )

      await userEvent.click(groupOne)

      expect(output()).toHaveTextContent('Step 1')
      expect(onStepChange).toHaveBeenCalledTimes(6)
      expect(onStepChange).toHaveBeenLastCalledWith(
        0,
        'stepListModified',
        {
          id: 'step-1',
          previousStep: { index: 0, id: 'step-1' },
          preventNavigation: expect.any(Function),
          totalSteps: 2,
        }
      )

      await userEvent.click(nextButton())

      expect(output()).toHaveTextContent('Step 3')
      expect(onStepChange).toHaveBeenCalledTimes(7)
      expect(onStepChange).toHaveBeenLastCalledWith(1, 'next', {
        id: 'step-3',
        previousStep: { index: 0, id: 'step-1' },
        preventNavigation: expect.any(Function),
        totalSteps: 2,
      })

      await userEvent.click(previousButton())

      expect(output()).toHaveTextContent('Step 1')
      expect(onStepChange).toHaveBeenCalledTimes(8)
      expect(onStepChange).toHaveBeenLastCalledWith(0, 'previous', {
        id: 'step-1',
        previousStep: { index: 1, id: 'step-3' },
        preventNavigation: expect.any(Function),
        totalSteps: 2,
      })
    })

    it('should animate when navigating to the next step', async () => {
      render(
        <Wizard.Container>
          <Wizard.Step title="Step 1">
            <output>Step 1</output>
            <Wizard.Buttons />
          </Wizard.Step>

          <Wizard.Step title="Step 2">
            <output>Step 2</output>
            <Wizard.Buttons />
          </Wizard.Step>
        </Wizard.Container>
      )

      await wait(50)
      expect(document.querySelector('.appear-fx')).toBeNull()

      await userEvent.click(nextButton())

      expect(output()).toHaveTextContent('Step 2')
      await waitFor(() => {
        expect(document.querySelector('.appear-fx')).toBeInTheDocument()
      })
    })

    it('should not animate the active step when another step is added or removed', async () => {
      const onStepChange = vi.fn()

      render(
        <Form.Handler defaultData={{ showStep: 'no' }}>
          <Wizard.Container onStepChange={onStepChange}>
            <Wizard.Step title="Step 1">
              <Field.Selection path="/showStep" variant="button">
                <Field.Option value="no" title="Hide" />
                <Field.Option value="yes" title="Show" />
              </Field.Selection>
              <Wizard.Buttons />
            </Wizard.Step>

            <Wizard.Step
              title="Step 2"
              includeWhen={{ path: '/showStep', hasValue: 'yes' }}
            >
              <output>Step 2</output>
              <Wizard.Buttons />
            </Wizard.Step>

            <Wizard.Step title="Step 3">
              <output>Step 3</output>
              <Wizard.Buttons />
            </Wizard.Step>
          </Wizard.Container>
        </Form.Handler>
      )

      const [hideButton, showButton] = Array.from(
        document.querySelectorAll('.dnb-chip input')
      )

      await userEvent.click(showButton)
      await wait(50)

      expect(onStepChange).toHaveBeenLastCalledWith(
        0,
        'stepListModified',
        expect.objectContaining({ totalSteps: 3 })
      )
      expect(document.querySelector('.appear-fx')).toBeNull()

      await userEvent.click(hideButton)
      await wait(50)

      expect(onStepChange).toHaveBeenLastCalledWith(
        0,
        'stepListModified',
        expect.objectContaining({ totalSteps: 2 })
      )
      expect(document.querySelector('.appear-fx')).toBeNull()
    })

    it('should not animate the last step when a step before it is removed', async () => {
      const onStepChange = vi.fn()

      render(
        <Form.Handler defaultData={{ showStep: 'yes' }}>
          <Wizard.Container
            initialActiveIndex={2}
            onStepChange={onStepChange}
          >
            <Wizard.Step title="Step 1">
              <output>Step 1</output>
            </Wizard.Step>

            <Wizard.Step
              title="Step 2"
              includeWhen={{ path: '/showStep', hasValue: 'yes' }}
            >
              <output>Step 2</output>
            </Wizard.Step>

            <Wizard.Step title="Step 3">
              <output>Step 3</output>
              <Field.Selection path="/showStep" variant="button">
                <Field.Option value="no" title="Hide" />
                <Field.Option value="yes" title="Show" />
              </Field.Selection>
            </Wizard.Step>
          </Wizard.Container>
        </Form.Handler>
      )

      const [hideButton] = Array.from(
        document.querySelectorAll('.dnb-chip input')
      )

      await userEvent.click(hideButton)
      await wait(50)

      expect(output()).toHaveTextContent('Step 3')
      expect(onStepChange).toHaveBeenLastCalledWith(
        1,
        'stepListModified',
        expect.objectContaining({ totalSteps: 2 })
      )
      expect(document.querySelector('.appear-fx')).toBeNull()
    })

    it('should not animate the last step when a step before it is filtered out of the steps array', async () => {
      const FilteredSteps = () => {
        const { data } = Form.useData<{ showStep: string }>()
        const titles = [
          'Step 1',
          data.showStep === 'yes' && 'Step 2',
          'Step 3',
        ].filter(Boolean)

        return (
          <Wizard.Container initialActiveIndex={2}>
            {titles.map((title) => (
              <Wizard.Step key={title} title={title}>
                <output>{title}</output>
                <Field.Selection path="/showStep" variant="button">
                  <Field.Option value="no" title="Hide" />
                  <Field.Option value="yes" title="Show" />
                </Field.Selection>
              </Wizard.Step>
            ))}
          </Wizard.Container>
        )
      }

      render(
        <Form.Handler defaultData={{ showStep: 'yes' }}>
          <FilteredSteps />
        </Form.Handler>
      )

      const [hideButton] = Array.from(
        document.querySelectorAll('.dnb-chip input')
      )

      await userEvent.click(hideButton)
      await wait(50)

      expect(output()).toHaveTextContent('Step 3')
      expect(document.querySelector('.appear-fx')).toBeNull()
    })

    const TitleA = () => <>Title A</>
    const TitleB = () => <>Title B</>

    it.each([
      ['title', { title: 'Step 1' }, { title: 'Step 2' }],
      [
        'id',
        { title: 'Step', id: 'step-1' },
        { title: 'Step', id: 'step-2' },
      ],
      [
        'translation id',
        { title: <Translation id="Modal.dialogTitle" /> },
        { title: <Translation id="HelpButton.title" /> },
      ],
      ['component title', { title: <TitleA /> }, { title: <TitleB /> }],
    ])(
      'should animate when the active step gets replaced by a step with another %s',
      async (difference, firstStep, secondStep) => {
        render(
          <Form.Handler defaultData={{ enabledStep: 'group-2' }}>
            <Field.Selection path="/enabledStep" variant="button">
              <Field.Option value="group-1" title="1" />
              <Field.Option value="group-2" title="2" />
            </Field.Selection>

            <Wizard.Container>
              <Wizard.Step
                {...firstStep}
                includeWhen={{ path: '/enabledStep', hasValue: 'group-1' }}
              >
                <output>Step 1</output>
                <Wizard.Buttons />
              </Wizard.Step>

              <Wizard.Step
                {...secondStep}
                includeWhen={{ path: '/enabledStep', hasValue: 'group-2' }}
              >
                <output>Step 2</output>
                <Wizard.Buttons />
              </Wizard.Step>

              <Wizard.Step
                title="Step 3"
                includeWhen={{ path: '/enabledStep', hasValue: 'group-1' }}
              >
                <output>Step 3</output>
                <Wizard.Buttons />
              </Wizard.Step>
            </Wizard.Container>
          </Form.Handler>
        )

        const [groupOne] = Array.from(
          document.querySelectorAll('.dnb-chip input')
        )

        await userEvent.click(groupOne)

        expect(output()).toHaveTextContent('Step 1')
        await waitFor(() => {
          expect(document.querySelector('.appear-fx')).toBeInTheDocument()
        })
      }
    )
  })

  describe('onStepEnter', () => {
    it('should be called for the initial step and each step the user goes to', async () => {
      const onStepEnter = vi.fn()

      render(
        <Wizard.Container onStepEnter={onStepEnter}>
          <Wizard.Step title="Step 1" id="step-1">
            <Wizard.Buttons />
          </Wizard.Step>
          <Wizard.Step title="Step 2" id="step-2">
            <Wizard.Buttons />
          </Wizard.Step>
          <Wizard.Step title="Step 3">
            <Wizard.Buttons />
          </Wizard.Step>
        </Wizard.Container>
      )

      expect(onStepEnter).toHaveBeenCalledTimes(1)
      expect(onStepEnter).toHaveBeenLastCalledWith(0, {
        id: 'step-1',
        totalSteps: 3,
      })

      await userEvent.click(nextButton())
      expect(onStepEnter).toHaveBeenCalledTimes(2)
      expect(onStepEnter).toHaveBeenLastCalledWith(1, {
        id: 'step-2',
        totalSteps: 3,
      })

      await userEvent.click(previousButton())
      expect(onStepEnter).toHaveBeenCalledTimes(3)
      expect(onStepEnter).toHaveBeenLastCalledWith(0, {
        id: 'step-1',
        totalSteps: 3,
      })

      await userEvent.click(nextButton())
      await userEvent.click(nextButton())
      expect(onStepEnter).toHaveBeenCalledTimes(5)
      expect(onStepEnter).toHaveBeenLastCalledWith(2, {
        totalSteps: 3,
      })
    })

    it('should be called once for the step given by "initialActiveIndex"', async () => {
      const onStepEnter = vi.fn()

      render(
        <Wizard.Container initialActiveIndex={1} onStepEnter={onStepEnter}>
          <Wizard.Step title="Step 1" id="step-1">
            <Wizard.Buttons />
          </Wizard.Step>
          <Wizard.Step title="Step 2" id="step-2">
            <Wizard.Buttons />
          </Wizard.Step>
        </Wizard.Container>
      )

      await wait(10)

      expect(onStepEnter).toHaveBeenCalledTimes(1)
      expect(onStepEnter).toHaveBeenLastCalledWith(1, {
        id: 'step-2',
        totalSteps: 2,
      })
    })

    it('should not be called when the navigation is stopped', async () => {
      const onStepEnter = vi.fn()

      render(
        <Form.Handler>
          <Wizard.Container
            onStepEnter={onStepEnter}
            onStepChange={(index, mode, { preventNavigation }) => {
              if (index === 2) {
                preventNavigation()
              }
            }}
          >
            <Wizard.Step title="Step 1">
              <Field.String path="/name" required />
              <Wizard.Buttons />
            </Wizard.Step>
            <Wizard.Step title="Step 2">
              <output>Step 2</output>
              <Wizard.Buttons />
            </Wizard.Step>
            <Wizard.Step title="Step 3">
              <Wizard.Buttons />
            </Wizard.Step>
          </Wizard.Container>
        </Form.Handler>
      )

      expect(onStepEnter).toHaveBeenCalledTimes(1)

      // The required field has an error
      await userEvent.click(nextButton())
      expect(
        document.querySelector('.dnb-form-status')
      ).toBeInTheDocument()
      expect(onStepEnter).toHaveBeenCalledTimes(1)

      await userEvent.type(document.querySelector('input'), 'x')
      expect(onStepEnter).toHaveBeenCalledTimes(1)

      await userEvent.click(nextButton())
      expect(output()).toHaveTextContent('Step 2')
      expect(onStepEnter).toHaveBeenCalledTimes(2)

      // onStepChange prevents the navigation
      await userEvent.click(nextButton())
      expect(output()).toHaveTextContent('Step 2')
      expect(onStepEnter).toHaveBeenCalledTimes(2)
    })

    it('should be called when the active step gets replaced', async () => {
      const onStepEnter = vi.fn()

      render(
        <Form.Handler>
          <Wizard.Container onStepEnter={onStepEnter}>
            <Wizard.Step title="Step 1" id="step-1">
              <Wizard.Buttons />
            </Wizard.Step>
            <Wizard.Step
              title="Extra"
              id="extra"
              includeWhen={{ path: '/showExtra', hasValue: true }}
            >
              <output>Extra</output>
              <Wizard.Buttons />
            </Wizard.Step>
            <Wizard.Step title="Step 2" id="step-2">
              <output>Step 2</output>
              <Field.Boolean path="/showExtra" label="Show extra step" />
              <Wizard.Buttons />
            </Wizard.Step>
          </Wizard.Container>
        </Form.Handler>
      )

      await userEvent.click(nextButton())
      expect(output()).toHaveTextContent('Step 2')
      expect(onStepEnter).toHaveBeenCalledTimes(2)
      expect(onStepEnter).toHaveBeenLastCalledWith(1, {
        id: 'step-2',
        totalSteps: 2,
      })

      // The extra step gets included before the active step, at the same index
      await userEvent.click(
        document.querySelector('input[type="checkbox"]')
      )
      expect(output()).toHaveTextContent('Extra')
      expect(onStepEnter).toHaveBeenCalledTimes(3)
      expect(onStepEnter).toHaveBeenLastCalledWith(1, {
        id: 'extra',
        totalSteps: 3,
      })
    })

    it('should be called when the active step gets replaced by a step with another id at the same position', async () => {
      const onStepEnter = vi.fn()
      const MyForm = () => {
        const { data } = Form.useData<{ isCompany?: boolean }>(
          'replace-in-place'
        )
        return (
          <Wizard.Container
            onStepEnter={onStepEnter}
            initialActiveIndex={1}
          >
            <Wizard.Step title="Step 1" id="step-1">
              <output>Step 1</output>
            </Wizard.Step>
            {data?.isCompany ? (
              <Wizard.Step title="Company" id="company">
                <output>Company</output>
                <Field.Boolean path="/isCompany" label="Company" />
              </Wizard.Step>
            ) : (
              <Wizard.Step title="Person" id="person">
                <output>Person</output>
                <Field.Boolean path="/isCompany" label="Company" />
              </Wizard.Step>
            )}
          </Wizard.Container>
        )
      }

      render(
        <Form.Handler id="replace-in-place">
          <MyForm />
        </Form.Handler>
      )

      expect(onStepEnter).toHaveBeenCalledTimes(1)
      expect(onStepEnter).toHaveBeenLastCalledWith(1, {
        id: 'person',
        totalSteps: 2,
      })

      await userEvent.click(
        document.querySelector('input[type="checkbox"]')
      )

      expect(output()).toHaveTextContent('Company')
      expect(onStepEnter).toHaveBeenCalledTimes(2)
      expect(onStepEnter).toHaveBeenLastCalledWith(1, {
        id: 'company',
        totalSteps: 2,
      })
    })

    it('should be called after the new step is shown when the user navigates', async () => {
      const shownSteps: Array<string> = []
      const onStepEnter = vi.fn(() => {
        shownSteps.push(output()?.textContent)
      })

      render(
        <Form.Handler>
          <Wizard.Container onStepEnter={onStepEnter}>
            <Wizard.Step title="Step 1">
              <output>Step 1</output>
              <Wizard.Buttons />
            </Wizard.Step>
            <Wizard.Step title="Step 2">
              <output>Step 2</output>
              <Wizard.Buttons />
            </Wizard.Step>
          </Wizard.Container>
        </Form.Handler>
      )

      await userEvent.click(nextButton())
      await userEvent.click(previousButton())

      expect(shownSteps).toEqual(['Step 1', 'Step 2', 'Step 1'])
    })

    it('should not be called when a step after the active step gets included or removed', async () => {
      const onStepEnter = vi.fn()

      render(
        <Form.Handler>
          <Wizard.Container onStepEnter={onStepEnter}>
            <Wizard.Step title="Step 1" id="step-1">
              <Field.Boolean path="/showExtra" label="Show extra step" />
              <Wizard.Buttons />
            </Wizard.Step>
            <Wizard.Step
              title="Extra"
              id="extra"
              includeWhen={{ path: '/showExtra', hasValue: true }}
            >
              <Wizard.Buttons />
            </Wizard.Step>
            <Wizard.Step title="Step 2" id="step-2">
              <Wizard.Buttons />
            </Wizard.Step>
          </Wizard.Container>
        </Form.Handler>
      )

      expect(onStepEnter).toHaveBeenCalledTimes(1)

      const checkbox = document.querySelector('input[type="checkbox"]')
      await userEvent.click(checkbox)
      await userEvent.click(checkbox)

      expect(onStepEnter).toHaveBeenCalledTimes(1)
    })

    it('should be called when the new active step is shown, after the last step got removed', async () => {
      const shownSteps: Array<string> = []
      const onStepEnter = vi.fn(() => {
        shownSteps.push(output()?.textContent)
      })

      render(
        <Form.Handler defaultData={{ showExtra: true }}>
          <Wizard.Container
            initialActiveIndex={2}
            onStepEnter={onStepEnter}
          >
            <Wizard.Step title="Step 1" id="step-1">
              <output>Step 1</output>
            </Wizard.Step>
            <Wizard.Step title="Summary" id="summary">
              <output>Summary</output>
            </Wizard.Step>
            <Wizard.Step
              title="Extra"
              id="extra"
              includeWhen={{ path: '/showExtra', hasValue: true }}
            >
              <output>Extra</output>
              <Field.Boolean path="/showExtra" label="Show extra step" />
            </Wizard.Step>
          </Wizard.Container>
        </Form.Handler>
      )

      expect(output()).toHaveTextContent('Extra')

      await userEvent.click(
        document.querySelector('input[type="checkbox"]')
      )

      expect(output()).toHaveTextContent('Summary')
      expect(onStepEnter).toHaveBeenCalledTimes(2)
      expect(onStepEnter).toHaveBeenLastCalledWith(1, {
        id: 'summary',
        totalSteps: 2,
      })
      expect(shownSteps).toEqual(['Extra', 'Summary'])
    })

    it('should not be called again when the form gets submitted', async () => {
      const onStepEnter = vi.fn()
      const onSubmit = vi.fn()

      render(
        <Form.Handler onSubmit={onSubmit}>
          <Wizard.Container onStepEnter={onStepEnter}>
            <Wizard.Step title="Step 1" id="step-1">
              <Field.String path="/name" />
              <Wizard.Buttons />
            </Wizard.Step>
            <Wizard.Step title="Step 2" id="step-2">
              <Form.SubmitButton />
            </Wizard.Step>
          </Wizard.Container>
        </Form.Handler>
      )

      await userEvent.click(nextButton())
      expect(onStepEnter).toHaveBeenCalledTimes(2)

      await userEvent.click(submitButton())
      await waitFor(() => {
        expect(onSubmit).toHaveBeenCalledTimes(1)
      })
      expect(onStepEnter).toHaveBeenCalledTimes(2)
    })

    it('should be called once per step in StrictMode', async () => {
      const onStepEnter = vi.fn()

      render(
        <StrictMode>
          <Wizard.Container onStepEnter={onStepEnter}>
            <Wizard.Step title="Step 1">
              <Wizard.Buttons />
            </Wizard.Step>
            <Wizard.Step title="Step 2">
              <Wizard.Buttons />
            </Wizard.Step>
          </Wizard.Container>
        </StrictMode>
      )

      expect(onStepEnter).toHaveBeenCalledTimes(1)

      await userEvent.click(nextButton())
      expect(onStepEnter).toHaveBeenCalledTimes(2)
      expect(onStepEnter).toHaveBeenLastCalledWith(1, { totalSteps: 2 })
    })
  })

  describe('async step change', () => {
    it('should disable and enable buttons', async () => {
      const onStepChange = async () => null

      render(
        <Wizard.Container onStepChange={onStepChange}>
          <Wizard.Step title="Step 1">
            <output>Step 1</output>
            <Form.ButtonRow>
              <Wizard.PreviousButton />
              <Wizard.NextButton />
            </Form.ButtonRow>
          </Wizard.Step>

          <Wizard.Step title="Step 2">
            <output>Step 2</output>
            <Form.ButtonRow>
              <Wizard.PreviousButton />
              <Wizard.NextButton />
            </Form.ButtonRow>
          </Wizard.Step>
        </Wizard.Container>
      )

      expect(output()).toHaveTextContent('Step 1')
      expect(previousButton()).toBeDisabled()
      expect(nextButton()).not.toBeDisabled()

      fireEvent.click(nextButton())

      expect(output()).toHaveTextContent('Step 1')
      expect(previousButton()).toBeDisabled()
      expect(nextButton()).toBeDisabled()

      await waitFor(() => {
        expect(output()).toHaveTextContent('Step 2')
        expect(previousButton()).not.toBeDisabled()
        expect(nextButton()).not.toBeDisabled()
      })

      fireEvent.click(previousButton())

      expect(output()).toHaveTextContent('Step 2')
      expect(previousButton()).toBeDisabled()
      expect(nextButton()).toBeDisabled()

      await waitFor(() => {
        expect(output()).toHaveTextContent('Step 1')
        expect(previousButton()).toBeDisabled()
        expect(nextButton()).not.toBeDisabled()
      })
    })

    it('should stay disabled until an async onStepChange is done when an async validator finishes first', async () => {
      let resolveStepChange: () => void
      const onStepChange = vi.fn(async () => {
        await new Promise<void>((resolve) => {
          resolveStepChange = resolve
        })
      })
      const asyncValidator = async () => {
        await wait(10)
        return undefined
      }

      render(
        <Form.Handler minimumAsyncBehaviorTime={10}>
          <Wizard.Container onStepChange={onStepChange}>
            <Wizard.Step title="Step 1">
              <output>Step 1</output>
              <Field.String
                value="bar"
                path="/foo"
                onChangeValidator={asyncValidator}
              />
              <Wizard.Buttons />
            </Wizard.Step>

            <Wizard.Step title="Step 2">
              <output>Step 2</output>
            </Wizard.Step>
          </Wizard.Container>
        </Form.Handler>
      )

      fireEvent.click(nextButton())

      await waitFor(() => {
        expect(onStepChange).toHaveBeenCalledTimes(1)
      })
      await wait(100)

      expect(output()).toHaveTextContent('Step 1')
      expect(nextButton()).toBeDisabled()
      expect(
        document.querySelector(
          '.dnb-forms-submit-indicator--state-pending'
        )
      ).toBeInTheDocument()

      resolveStepChange()

      await waitFor(() => {
        expect(output()).toHaveTextContent('Step 2')
      })
    })

    it('should provide id prop in "onStepChange"', async () => {
      const onStepChange = vi.fn(async () => null)

      render(
        <Wizard.Container onStepChange={onStepChange} mode="loose">
          <Wizard.Step title="Step 1" id="step-1">
            <output>Step 1</output>
            <Wizard.Buttons />
          </Wizard.Step>

          <Wizard.Step title="Step 2" id="step-2">
            <output>Step 2</output>
            <Wizard.Buttons />
          </Wizard.Step>
        </Wizard.Container>
      )

      await expandStepIndicator()

      const [firstStep, secondStep] = Array.from(
        document.querySelectorAll('.dnb-step-indicator__item')
      )
      await userEvent.click(secondStep.querySelector('.dnb-anchor'))
      expect(output()).toHaveTextContent('Step 2')
      expect(onStepChange).toHaveBeenCalledTimes(1)
      expect(onStepChange).toHaveBeenLastCalledWith(1, 'next', {
        id: 'step-2',
        previousStep: { index: 0, id: 'step-1' },
        preventNavigation: expect.any(Function),
        totalSteps: 2,
      })

      await userEvent.click(firstStep.querySelector('.dnb-anchor'))
      expect(output()).toHaveTextContent('Step 1')
      expect(onStepChange).toHaveBeenCalledTimes(2)
      expect(onStepChange).toHaveBeenLastCalledWith(0, 'previous', {
        id: 'step-1',
        previousStep: { index: 1, id: 'step-2' },
        preventNavigation: expect.any(Function),
        totalSteps: 2,
      })

      await userEvent.click(nextButton())

      expect(onStepChange).toHaveBeenCalledTimes(3)
      expect(onStepChange).toHaveBeenLastCalledWith(1, 'next', {
        id: 'step-2',
        previousStep: { index: 0, id: 'step-1' },
        preventNavigation: expect.any(Function),
        totalSteps: 2,
      })
    })

    it('should call an onStepChange that throws only once', async () => {
      const onStepChange = vi.fn(async () => {
        throw new Error('Request failed')
      })

      render(
        <Form.Handler>
          <Wizard.Container onStepChange={onStepChange}>
            <Wizard.Step title="Step 1">
              <output>Step 1</output>
              <Wizard.Buttons />
            </Wizard.Step>

            <Wizard.Step title="Step 2">
              <output>Step 2</output>
              <Wizard.Buttons />
            </Wizard.Step>
          </Wizard.Container>
        </Form.Handler>
      )

      fireEvent.click(nextButton())

      await waitFor(() => {
        expect(
          document.querySelector('.dnb-form-status')
        ).toHaveTextContent('Request failed')
        expect(nextButton()).not.toBeDisabled()
      })
      expect(onStepChange).toHaveBeenCalledTimes(1)
      expect(output()).toHaveTextContent('Step 1')
    })

    it('should go to the next step on the next click after an onStepChange that prevented navigation and threw', async () => {
      let shouldFail = true
      const onStepChange = vi.fn(
        async (step, mode, { preventNavigation }) => {
          if (shouldFail) {
            shouldFail = false
            preventNavigation()
            throw new Error('Request failed')
          }
        }
      )

      render(
        <Form.Handler>
          <Wizard.Container onStepChange={onStepChange}>
            <Wizard.Step title="Step 1">
              <output>Step 1</output>
              <Wizard.Buttons />
            </Wizard.Step>

            <Wizard.Step title="Step 2">
              <output>Step 2</output>
              <Wizard.Buttons />
            </Wizard.Step>
          </Wizard.Container>
        </Form.Handler>
      )

      fireEvent.click(nextButton())

      await waitFor(() => {
        expect(
          document.querySelector('.dnb-form-status')
        ).toHaveTextContent('Request failed')
        expect(nextButton()).not.toBeDisabled()
      })

      fireEvent.click(nextButton())

      await waitFor(() => {
        expect(output()).toHaveTextContent('Step 2')
      })
      expect(onStepChange).toHaveBeenCalledTimes(2)
    })

    it('should handle async onSubmit', async () => {
      const onSubmit = async () => null

      render(
        <Form.Handler onSubmit={onSubmit}>
          <Wizard.Container>
            <Wizard.Step title="Step 1">
              <output>Step 1</output>
              <Form.ButtonRow>
                <Wizard.PreviousButton />
                <Wizard.NextButton />
              </Form.ButtonRow>
            </Wizard.Step>

            <Wizard.Step title="Step 2">
              <output>Step 2</output>
              <Form.ButtonRow>
                <Wizard.PreviousButton />
                <Form.SubmitButton />
              </Form.ButtonRow>
            </Wizard.Step>
          </Wizard.Container>
        </Form.Handler>
      )

      expect(output()).toHaveTextContent('Step 1')
      expect(previousButton()).toBeDisabled()
      expect(nextButton()).not.toBeDisabled()

      fireEvent.click(nextButton())

      expect(output()).toHaveTextContent('Step 1')
      expect(previousButton()).toBeDisabled()
      expect(nextButton()).not.toBeDisabled()

      await waitFor(() => {
        expect(output()).toHaveTextContent('Step 2')
        expect(previousButton()).not.toBeDisabled()
        expect(submitButton()).not.toBeDisabled()
      })

      fireEvent.click(previousButton())

      expect(output()).toHaveTextContent('Step 2')
      expect(previousButton()).not.toBeDisabled()
      expect(submitButton()).not.toBeDisabled()

      await waitFor(() => {
        expect(output()).toHaveTextContent('Step 1')
        expect(previousButton()).toBeDisabled()
        expect(nextButton()).not.toBeDisabled()
      })

      fireEvent.click(nextButton())

      await waitFor(() => {
        expect(output()).toHaveTextContent('Step 2')
      })

      fireEvent.click(submitButton())

      expect(output()).toHaveTextContent('Step 2')
      expect(previousButton()).toBeDisabled()
      expect(submitButton()).toBeDisabled()

      await waitFor(() => {
        expect(output()).toHaveTextContent('Step 2')
        expect(previousButton()).not.toBeDisabled()
        expect(submitButton()).not.toBeDisabled()
      })
    })

    it('should show required error when another async onChangeValidator is pending', async () => {
      const asyncValidator = async () => undefined

      render(
        <Form.Handler>
          <Wizard.Container>
            <Wizard.Step title="Step 1">
              <output>Step 1</output>
              <Field.String
                path="/field1"
                label="Required field with async validator"
                required
                onChangeValidator={asyncValidator}
              />
              <Field.String
                path="/field2"
                label="Field with async validator"
                onChangeValidator={asyncValidator}
              />
              <Form.ButtonRow>
                <Wizard.PreviousButton />
                <Wizard.NextButton />
              </Form.ButtonRow>
            </Wizard.Step>

            <Wizard.Step title="Step 2">
              <output>Step 2</output>
              <Form.ButtonRow>
                <Wizard.PreviousButton />
                <Wizard.NextButton />
              </Form.ButtonRow>
            </Wizard.Step>
          </Wizard.Container>
        </Form.Handler>
      )

      const [, fieldWithAsyncValidator] = Array.from(
        document.querySelectorAll('input')
      )

      expect(output()).toHaveTextContent('Step 1')
      expect(screen.queryAllByRole('alert')).toHaveLength(0)

      await wait(1)

      fireEvent.change(fieldWithAsyncValidator, {
        target: { value: 'value' },
      })
      fireEvent.click(nextButton())

      await waitFor(() => {
        expect(output()).toHaveTextContent('Step 1')
        expect(
          screen.queryByText(nb.Field.errorRequired)
        ).toBeInTheDocument()
      })
    })

    it('should show required error and prevent navigation when a required Field.Upload has validateInitially={false} (issue #4989)', async () => {
      render(
        <Form.Handler>
          <Wizard.Container omitFocusManagement expandedInitially>
            <Wizard.Step title="Step 1">
              <output>Step 1</output>
              <Field.Upload
                required
                validateInitially={false}
                path="/myFiles"
              />
              <Wizard.NextButton />
            </Wizard.Step>

            <Wizard.Step title="Step 2">
              <output>Step 2</output>
            </Wizard.Step>
          </Wizard.Container>
        </Form.Handler>
      )

      expect(output()).toHaveTextContent('Step 1')

      await userEvent.click(nextButton())

      // Navigation is prevented and the required error is shown to the user
      expect(output()).toHaveTextContent('Step 1')
      expect(document.querySelector('.dnb-form-status')).toHaveTextContent(
        nb.Upload.errorRequired
      )
    })

    it('should handle async onChangeValidator', async () => {
      const asyncValidator = async () => null

      render(
        <Wizard.Container>
          <Wizard.Step title="Step 1">
            <output>Step 1</output>
            <Field.String
              value="Value"
              onChangeValidator={asyncValidator}
            />
            <Form.ButtonRow>
              <Wizard.PreviousButton />
              <Wizard.NextButton />
            </Form.ButtonRow>
          </Wizard.Step>

          <Wizard.Step title="Step 2">
            <output>Step 2</output>
            <Field.String required />
            <Form.ButtonRow>
              <Wizard.PreviousButton />
              <Wizard.NextButton />
            </Form.ButtonRow>
          </Wizard.Step>
        </Wizard.Container>
      )

      expect(output()).toHaveTextContent('Step 1')
      expect(previousButton()).toBeDisabled()
      expect(nextButton()).not.toBeDisabled()

      fireEvent.click(nextButton())

      expect(previousButton()).toBeDisabled()
      expect(nextButton()).toBeDisabled()

      await waitFor(() => {
        expect(output()).toHaveTextContent('Step 2')
        expect(previousButton()).not.toBeDisabled()
        expect(nextButton()).not.toBeDisabled()
      })

      fireEvent.click(previousButton())

      expect(output()).toHaveTextContent('Step 2')
      expect(previousButton()).not.toBeDisabled()
      expect(nextButton()).not.toBeDisabled()

      await waitFor(() => {
        expect(output()).toHaveTextContent('Step 1')
        expect(previousButton()).toBeDisabled()
        expect(nextButton()).not.toBeDisabled()
      })
    })

    it('should handle async onChangeValidator with error', async () => {
      const asyncValidator = async (value: string) => {
        if (value !== 'valid') {
          return new Error('Error message')
        }

        return undefined
      }

      render(
        <Wizard.Container expandedInitially>
          <Wizard.Step title="Step 1">
            <output>Step 1</output>
            <Field.String onChangeValidator={asyncValidator} />
            <Form.ButtonRow>
              <Wizard.PreviousButton />
              <Wizard.NextButton />
            </Form.ButtonRow>
          </Wizard.Step>

          <Wizard.Step title="Step 2">
            <output>Step 2</output>
            <Field.String required />
            <Form.ButtonRow>
              <Wizard.PreviousButton />
              <Wizard.NextButton />
            </Form.ButtonRow>
          </Wizard.Step>
        </Wizard.Container>
      )

      expect(output()).toHaveTextContent('Step 1')
      expect(screen.queryAllByRole('alert')).toHaveLength(0)
      expect(previousButton()).toBeDisabled()
      expect(nextButton()).not.toBeDisabled()

      fireEvent.click(nextButton())

      expect(previousButton()).toBeDisabled()
      expect(nextButton()).toBeDisabled()

      await waitFor(() => {
        expect(output()).toHaveTextContent('Step 1')
        expect(screen.queryAllByRole('alert')).toHaveLength(1)
        expect(
          document.querySelector('.dnb-form-status')
        ).toHaveTextContent('Error message')
        expect(previousButton()).toBeDisabled()
        expect(nextButton()).not.toBeDisabled()
      })

      await userEvent.type(document.querySelector('input'), 'valid')

      fireEvent.click(nextButton())

      expect(output()).toHaveTextContent('Step 1')
      expect(screen.queryAllByRole('alert')).toHaveLength(0)
      expect(previousButton()).toBeDisabled()
      expect(nextButton()).toBeDisabled()

      await waitFor(() => {
        expect(output()).toHaveTextContent('Step 2')
        expect(screen.queryAllByRole('alert')).toHaveLength(0)
        expect(previousButton()).not.toBeDisabled()
        expect(nextButton()).not.toBeDisabled()
      })
    })

    it('should handle async onBlurValidator', async () => {
      const onBlurValidator = async () => null

      render(
        <Wizard.Container>
          <Wizard.Step title="Step 1">
            <output>Step 1</output>
            <Field.String
              value="Value"
              onBlurValidator={onBlurValidator}
            />
            <Form.ButtonRow>
              <Wizard.PreviousButton />
              <Wizard.NextButton />
            </Form.ButtonRow>
          </Wizard.Step>

          <Wizard.Step title="Step 2">
            <output>Step 2</output>
            <Field.String required />
            <Form.ButtonRow>
              <Wizard.PreviousButton />
              <Wizard.NextButton />
            </Form.ButtonRow>
          </Wizard.Step>
        </Wizard.Container>
      )

      expect(output()).toHaveTextContent('Step 1')
      expect(previousButton()).toBeDisabled()
      expect(nextButton()).not.toBeDisabled()

      fireEvent.click(nextButton())

      expect(previousButton()).toBeDisabled()
      expect(nextButton()).toBeDisabled()

      await waitFor(() => {
        expect(output()).toHaveTextContent('Step 2')
        expect(previousButton()).not.toBeDisabled()
        expect(nextButton()).not.toBeDisabled()
      })

      fireEvent.click(previousButton())

      expect(output()).toHaveTextContent('Step 2')
      expect(previousButton()).not.toBeDisabled()
      expect(nextButton()).not.toBeDisabled()

      await waitFor(() => {
        expect(output()).toHaveTextContent('Step 1')
        expect(previousButton()).toBeDisabled()
        expect(nextButton()).not.toBeDisabled()
      })
    })

    it('should handle async onBlurValidator with error', async () => {
      const onBlurValidator = async (value: string) => {
        if (value !== 'valid') {
          return new Error('Error message')
        }

        return undefined
      }

      render(
        <Wizard.Container expandedInitially>
          <Wizard.Step title="Step 1">
            <output>Step 1</output>
            <Field.String onBlurValidator={onBlurValidator} />
            <Form.ButtonRow>
              <Wizard.PreviousButton />
              <Wizard.NextButton />
            </Form.ButtonRow>
          </Wizard.Step>

          <Wizard.Step title="Step 2">
            <output>Step 2</output>
            <Field.String required />
            <Form.ButtonRow>
              <Wizard.PreviousButton />
              <Wizard.NextButton />
            </Form.ButtonRow>
          </Wizard.Step>
        </Wizard.Container>
      )

      expect(output()).toHaveTextContent('Step 1')
      expect(screen.queryAllByRole('alert')).toHaveLength(0)
      expect(previousButton()).toBeDisabled()
      expect(nextButton()).not.toBeDisabled()

      fireEvent.click(nextButton())

      expect(previousButton()).toBeDisabled()
      expect(nextButton()).toBeDisabled()

      await waitFor(() => {
        expect(output()).toHaveTextContent('Step 1')
        expect(screen.queryAllByRole('alert')).toHaveLength(1)
        expect(
          document.querySelector('.dnb-form-status')
        ).toHaveTextContent('Error message')
        expect(previousButton()).toBeDisabled()
        expect(nextButton()).not.toBeDisabled()
      })

      await userEvent.type(document.querySelector('input'), 'valid')

      fireEvent.click(nextButton())

      await waitFor(() => {
        expect(output()).toHaveTextContent('Step 2')
        expect(screen.queryByText('Error message')).not.toBeInTheDocument()
        expect(previousButton()).not.toBeDisabled()
        expect(nextButton()).not.toBeDisabled()
      })
    })
  })

  it('should scroll to top on step change', async () => {
    const scrollIntoViewMock = vi.fn()

    render(
      <Wizard.Container>
        <Wizard.Step title="Step 1">
          <output>Step 1</output>
          <Wizard.PreviousButton />
          <Wizard.NextButton />
        </Wizard.Step>

        <Wizard.Step title="Step 2">
          <output>Step 2</output>
          <Wizard.PreviousButton />
          <Wizard.NextButton />
        </Wizard.Step>
      </Wizard.Container>
    )

    const scrollMock = vi
      .spyOn(
        document.querySelector('.dnb-forms-wizard-layout'),
        'scrollIntoView'
      )
      .mockImplementation(scrollIntoViewMock)

    expect(scrollIntoViewMock).toHaveBeenCalledTimes(0)

    await wait(10) // wait for the isInteractionRef to be set

    fireEvent.click(nextButton())
    await waitFor(() => {
      expect(scrollIntoViewMock).toHaveBeenCalledTimes(1)
    })

    fireEvent.click(previousButton())
    await waitFor(() => {
      expect(scrollIntoViewMock).toHaveBeenCalledTimes(2)
    })
    await expandStepIndicator()
    const secondStep = Array.from(
      document.querySelectorAll('.dnb-step-indicator__item')
    )[1]

    await userEvent.click(secondStep.querySelector('.dnb-anchor'))
    expect(output()).toHaveTextContent('Step 2')
    await waitFor(() => {
      expect(scrollIntoViewMock).toHaveBeenCalledTimes(3)
    })

    const firstStep = Array.from(
      document.querySelectorAll('.dnb-step-indicator__item')
    )[0]
    await userEvent.click(firstStep.querySelector('.dnb-anchor'))
    expect(output()).toHaveTextContent('Step 1')
    await waitFor(() => {
      expect(scrollIntoViewMock).toHaveBeenCalledTimes(4)
    })

    scrollMock.mockRestore()
  })

  it('should not scroll to top on step change when omitScrollManagement is true', async () => {
    const scrollIntoViewMock = vi.fn()
    const scrollMock = vi
      .spyOn(window.HTMLElement.prototype, 'scrollIntoView')
      .mockImplementation(scrollIntoViewMock)

    render(
      <Wizard.Container omitScrollManagement={true}>
        <Wizard.Step title="Step 1">
          <output>Step 1</output>
          <Wizard.PreviousButton />
          <Wizard.NextButton />
        </Wizard.Step>

        <Wizard.Step title="Step 2">
          <output>Step 2</output>
          <Wizard.PreviousButton />
          <Wizard.NextButton />
        </Wizard.Step>
      </Wizard.Container>
    )

    fireEvent.click(nextButton())

    await waitFor(() => {
      expect(scrollIntoViewMock).toHaveBeenCalledTimes(0)
    })

    fireEvent.click(previousButton())

    await waitFor(() => {
      expect(scrollIntoViewMock).toHaveBeenCalledTimes(0)
    })
    await expandStepIndicator()

    const [firstStep, secondStep] = Array.from(
      document.querySelectorAll('.dnb-step-indicator__item')
    )
    await userEvent.click(secondStep.querySelector('.dnb-anchor'))
    expect(output()).toHaveTextContent('Step 2')
    expect(scrollIntoViewMock).toHaveBeenCalledTimes(0)

    await userEvent.click(firstStep.querySelector('.dnb-anchor'))
    expect(output()).toHaveTextContent('Step 1')
    expect(scrollIntoViewMock).toHaveBeenCalledTimes(0)

    scrollMock.mockRestore()
  })

  it('should show remaining errors on step change', () => {
    render(
      <Wizard.Container mode="loose">
        <Wizard.Step title="Step 1">
          <output>Step 1</output>
          <Field.String required />
          <Wizard.PreviousButton />
          <Wizard.NextButton />
        </Wizard.Step>

        <Wizard.Step title="Step 2">
          <output>Step 2</output>
          <Wizard.PreviousButton />
          <Wizard.NextButton />
        </Wizard.Step>
      </Wizard.Container>
    )

    expect(output()).toHaveTextContent('Step 1')
    expect(document.querySelector('.dnb-form-status')).toBeNull()

    fireEvent.click(nextButton())

    expect(output()).toHaveTextContent('Step 1')
    expect(document.querySelector('.dnb-form-status')).toBeInTheDocument()
  })

  it('should keep inactive steps in DOM when using keepInDOM', async () => {
    let currentIndex = null

    render(
      <Wizard.Container mode="loose" keepInDOM>
        <Wizard.Step title="Step 1">
          <Field.String />
          <Wizard.Buttons />
        </Wizard.Step>

        <Wizard.Step title="Step 2">
          <Wizard.Buttons />
        </Wizard.Step>

        <WizardContext.Consumer>
          {(context) => {
            currentIndex = context.activeIndex
            return null
          }}
        </WizardContext.Consumer>
      </Wizard.Container>
    )

    const getHiddenSteps = () =>
      Array.from(
        document.querySelectorAll('div[title="Wizard Step"][hidden]')
      )

    expect(currentIndex).toBe(0)

    await userEvent.click(nextButton())

    expect(currentIndex).toBe(1)
    // Inactive step remains mounted but hidden
    expect(getHiddenSteps().length).toBeGreaterThan(0)

    await userEvent.click(previousButton())

    expect(currentIndex).toBe(0)
    expect(getHiddenSteps().length).toBeGreaterThan(0)

    await userEvent.click(nextButton())

    expect(currentIndex).toBe(1)
    expect(getHiddenSteps().length).toBeGreaterThan(0)
  })

  it('should set focus on step change', async () => {
    render(
      <Wizard.Container mode="loose">
        <Wizard.Step title="Step 1">
          <output>Step 1</output>
          <Field.String />
          <Wizard.Buttons />
        </Wizard.Step>

        <Wizard.Step title="Step 2">
          <output>Step 2</output>
          <Wizard.Buttons />
        </Wizard.Step>
      </Wizard.Container>
    )

    expect(output()).toHaveTextContent('Step 1')
    expect(document.querySelector('body')).toHaveFocus()

    await userEvent.click(nextButton())

    expect(output()).toHaveTextContent('Step 2')
    await waitFor(() => {
      expect(document.querySelector('.dnb-forms-step')).toHaveFocus()
    })

    await userEvent.click(previousButton())

    expect(output()).toHaveTextContent('Step 1')
    await waitFor(() => {
      expect(document.querySelector('.dnb-forms-step')).toHaveFocus()
    })

    // Replace the focus method in every HTML element
    const focusMock = vi
      .spyOn(window.HTMLElement.prototype, 'focus')
      .mockImplementation(() => undefined)

    await userEvent.click(nextButton())

    expect(output()).toHaveTextContent('Step 2')
    await waitFor(() => {
      expect(focusMock).toHaveBeenCalledTimes(2)
      expect(focusMock).toHaveBeenLastCalledWith({ preventScroll: true })
    })

    focusMock.mockRestore()
  })

  it('should omit setting focus if omitFocusManagement is true', async () => {
    render(
      <Wizard.Container mode="loose">
        <Wizard.Step title="Step 1">
          <output>Step 1</output>
          <Field.String />
          <Wizard.Buttons />
        </Wizard.Step>

        <Wizard.Step title="Step 2">
          <output>Step 2</output>
          <Wizard.Buttons />
        </Wizard.Step>
      </Wizard.Container>
    )

    expect(output()).toHaveTextContent('Step 1')
    expect(document.querySelector('body')).toHaveFocus()

    await userEvent.click(nextButton())

    expect(output()).toHaveTextContent('Step 2')
    await waitFor(() => {
      expect(document.querySelector('.dnb-forms-step')).not.toHaveFocus()
    })
  })

  it('should have fallback title when no title was given', () => {
    render(
      <Wizard.Container>
        <Wizard.Step>
          <output>Step 1</output>
        </Wizard.Step>
      </Wizard.Container>
    )

    expect(
      document.querySelector('.dnb-step-indicator__trigger__button')
    ).toHaveTextContent('Title missing')

    expandStepIndicator()

    expect(
      document.querySelector('.dnb-step-indicator__button')
    ).toHaveTextContent('Title missing')
  })

  it('should warn when not wrapped in Form.Handler', () => {
    const log = vi.spyOn(console, 'log').mockImplementation(() => {})

    render(
      <Wizard.Container>
        <Wizard.Step title="Step 1">
          <output>Step 1</output>
        </Wizard.Step>
      </Wizard.Container>
    )

    expect(log).toHaveBeenCalledTimes(1)
    expect(log).toHaveBeenCalledWith(
      expect.anything(),
      'You may wrap Wizard.Container in Form.Handler'
    )

    log.mockRestore()
  })

  it('should support schema', async () => {
    const schema = {
      type: 'object',
      properties: {
        foo: {
          type: 'string',
        },
        bar: {
          type: 'string',
        },
      },
      required: ['foo', 'bar'],
    } as const

    render(
      <Form.Handler schema={schema} ajvInstance={makeAjvInstance()}>
        <Wizard.Container>
          <Wizard.Step title="Step 1">
            <output>Step 1</output>
            <Field.String path="/foo" />
            <Wizard.Buttons />
          </Wizard.Step>
          <Wizard.Step title="Step 2">
            <output>Step 2</output>
            <Field.String path="/bar" />
            <Wizard.Buttons />
          </Wizard.Step>
        </Wizard.Container>
        <Form.SubmitButton />
      </Form.Handler>
    )

    expect(output()).toHaveTextContent('Step 1')
    expect(document.querySelector('.dnb-form-status')).toBeNull()

    fireEvent.click(nextButton())

    expect(output()).toHaveTextContent('Step 1')
    expect(document.querySelector('.dnb-form-status')).toBeInTheDocument()

    await userEvent.type(document.querySelector('input'), 'valid')
    expect(document.querySelector('.dnb-form-status')).toBeNull()

    await userEvent.click(nextButton())

    expect(output()).toHaveTextContent('Step 2')
    expect(document.querySelector('.dnb-form-status')).toBeNull()

    await userEvent.click(submitButton())

    expect(output()).toHaveTextContent('Step 2')
    expect(document.querySelector('.dnb-form-status')).toBeInTheDocument()
  })

  it('should prevent navigation if `preventNavigation` is called', async () => {
    render(
      <Form.Handler>
        <Wizard.Container
          onStepChange={(step, mode, { preventNavigation }) => {
            // Stop navigation of user presses the next button on step 2 (B)
            if (step === 2 && mode === 'next') {
              preventNavigation()
            }
          }}
        >
          <Wizard.Step title="Step A">
            <p>Step A</p>
            <Wizard.Buttons />
          </Wizard.Step>
          <Wizard.Step title="Step B">
            <p>Step B</p>
            <Wizard.Buttons />
          </Wizard.Step>
          <Wizard.Step title="Step C">
            <p>Step C</p>
            <Wizard.Buttons />
          </Wizard.Step>
        </Wizard.Container>
      </Form.Handler>
    )

    await expandStepIndicator()
    const [stepA, stepB, stepC] = Array.from(
      document.querySelectorAll('.dnb-step-indicator__item')
    )

    expect(stepA).toHaveClass('dnb-step-indicator__item--current')
    expect(stepB).not.toHaveClass('dnb-step-indicator__item--current')
    expect(stepC).not.toHaveClass('dnb-step-indicator__item--current')

    await userEvent.click(screen.getByText('Neste'))

    expect(stepA).not.toHaveClass('dnb-step-indicator__item--current')
    expect(stepB).toHaveClass('dnb-step-indicator__item--current')
    expect(stepC).not.toHaveClass('dnb-step-indicator__item--current')

    await userEvent.click(screen.getByText('Neste'))

    // Stay on Step B

    expect(stepA).not.toHaveClass('dnb-step-indicator__item--current')
    expect(stepB).toHaveClass('dnb-step-indicator__item--current')
    expect(stepC).not.toHaveClass('dnb-step-indicator__item--current')

    await userEvent.click(screen.getByText('Tilbake'))

    expect(stepA).toHaveClass('dnb-step-indicator__item--current')
    expect(stepB).not.toHaveClass('dnb-step-indicator__item--current')
    expect(stepC).not.toHaveClass('dnb-step-indicator__item--current')
  })

  it('should prevent navigation when field has pending state', async () => {
    let clearPendingState: (() => void) | null = null

    const AsyncField = () => {
      const dataContext = useContext(DataContext)
      const identifier = '/async-field'

      useEffect(() => {
        if (!dataContext?.setFieldInternals) {
          return undefined
        }
        dataContext.setFieldInternals(identifier, {
          enableAsyncMode: true,
        })
      }, [dataContext])

      useEffect(() => {
        if (!dataContext?.setFieldEventListener) {
          return undefined
        }

        const onSubmitCall = async () => {
          dataContext?.setFieldState?.(identifier, 'pending')
        }

        // Expose a way to clear pending state from outside
        clearPendingState = () => {
          dataContext?.setFieldState?.(identifier, undefined)
        }

        dataContext.setFieldEventListener(
          identifier,
          'onSubmitCall',
          onSubmitCall
        )

        return () => {
          dataContext.setFieldEventListener(
            identifier,
            'onSubmitCall',
            onSubmitCall,
            { remove: true }
          )
        }
      }, [dataContext])

      return <Field.String path={identifier} />
    }

    render(
      <Form.Handler>
        <Wizard.Container>
          <Wizard.Step title="Step 1">
            <output>Step 1</output>
            <AsyncField />
            <Wizard.Buttons />
          </Wizard.Step>
          <Wizard.Step title="Step 2">
            <output>Step 2</output>
            <Wizard.Buttons />
          </Wizard.Step>
        </Wizard.Container>
      </Form.Handler>
    )

    // Verify we start on Step 1
    expect(output()).toHaveTextContent('Step 1')

    await userEvent.click(nextButton())

    // Wait a bit to ensure async operations have completed
    await act(() => wait(100))

    expect(output()).toHaveTextContent('Step 1')

    // Now clear the pending state - this should trigger the onSubmitContinueRef mechanism
    // which will retry the submit and allow navigation
    act(() => {
      clearPendingState?.()
    })

    // Wait for navigation to complete after pending state is cleared
    // The onSubmitContinueRef mechanism should retry the submit
    await waitFor(() => {
      expect(output()).toHaveTextContent('Step 2')
    })
  })

  it('should run validation before `preventNavigation` result is evaluated', async () => {
    const onStepChange = vi.fn((step, mode, { preventNavigation }) => {
      if (step === 1 && mode === 'next') {
        preventNavigation()
      }
    })

    render(
      <Form.Handler>
        <Wizard.Container onStepChange={onStepChange}>
          <Wizard.Step title="Step 1">
            <Field.String required />
            <output>Step 1</output>
            <Wizard.Buttons />
          </Wizard.Step>
          <Wizard.Step title="Step 2">
            <output>Step 2</output>
            <Wizard.Buttons />
          </Wizard.Step>
        </Wizard.Container>
      </Form.Handler>
    )

    expect(output()).toHaveTextContent('Step 1')

    await userEvent.click(nextButton())

    await waitFor(() => {
      expect(
        document.querySelector('.dnb-form-status')
      ).toBeInTheDocument()
    })

    expect(output()).toHaveTextContent('Step 1')

    await userEvent.type(document.querySelector('input'), 'valid')

    await waitFor(() => {
      expect(document.querySelector('.dnb-form-status')).toBeNull()
    })

    await userEvent.click(nextButton())

    expect(output()).toHaveTextContent('Step 1')
    expect(onStepChange).toHaveBeenCalledTimes(1)
    expect(onStepChange).toHaveBeenLastCalledWith(1, 'next', {
      previousStep: { index: 0 },
      preventNavigation: expect.any(Function),
      totalSteps: 2,
    })
  })

  it('should bypass validation on every step when validationMode is bypassOnNavigation', async () => {
    const onStepChange = vi.fn()

    render(
      <Form.Handler>
        <Wizard.Container
          mode="loose"
          validationMode="bypassOnNavigation"
          onStepChange={onStepChange}
          expandedInitially
        >
          <Wizard.Step title="Step 1">
            <Field.String path="/foo" required />
            <output>Step 1</output>
            <Wizard.Buttons />
          </Wizard.Step>
          <Wizard.Step title="Step 2">
            <Field.String path="/bar" required />
            <output>Step 2</output>
            <Wizard.Buttons />
          </Wizard.Step>
        </Wizard.Container>
      </Form.Handler>
    )

    const [firstStep, secondStep] = Array.from(
      document.querySelectorAll('.dnb-step-indicator__item')
    )

    expect(output()).toHaveTextContent('Step 1')

    // Go to Step 2
    await userEvent.click(secondStep.querySelector('.dnb-anchor'))

    expect(output()).toHaveTextContent('Step 2')
    expect(document.querySelector('.dnb-form-status')).toBeNull()
    expect(onStepChange).toHaveBeenCalledTimes(1)
    expect(onStepChange).toHaveBeenLastCalledWith(1, 'next', {
      previousStep: { index: 0 },
      preventNavigation: expect.any(Function),
      totalSteps: 2,
    })

    // Go to Step 1
    await userEvent.click(firstStep.querySelector('.dnb-anchor'))

    expect(output()).toHaveTextContent('Step 1')
    expect(document.querySelector('.dnb-form-status')).toBeNull()

    await userEvent.type(document.querySelector('input'), '{Backspace>3}')

    // Go to Step 2
    await userEvent.click(nextButton())

    expect(output()).toHaveTextContent('Step 2')
    expect(document.querySelectorAll('.dnb-form-status')).toHaveLength(1)
    expect(firstStep.querySelector('.dnb-form-status')).toBeInTheDocument()

    // Go to Step 1
    await userEvent.click(previousButton())

    expect(output()).toHaveTextContent('Step 1')
    expect(document.querySelector('.dnb-form-status')).toBeNull()

    // Go to Step 2
    await userEvent.click(nextButton())

    expect(output()).toHaveTextContent('Step 2')
    expect(document.querySelectorAll('.dnb-form-status')).toHaveLength(1)
    expect(firstStep.querySelector('.dnb-form-status')).toBeInTheDocument()
  })

  describe('validation', () => {
    it('should show error on navigating back and forth', async () => {
      render(
        <Wizard.Container expandedInitially>
          <Wizard.Step title="Step 1">
            <output>Step 1</output>
            <Field.String path="/something" />
            <Wizard.PreviousButton />
            <Wizard.NextButton />
          </Wizard.Step>

          <Wizard.Step title="Step 2">
            <output>Step 2</output>
            <Field.String path="/foo" required />
            <Wizard.PreviousButton />
            <Wizard.NextButton />
          </Wizard.Step>

          <Wizard.Step title="Step 3">
            <output>Step 3</output>
            <Wizard.PreviousButton />
            <Wizard.NextButton />
          </Wizard.Step>
        </Wizard.Container>
      )
      const [, secondStep] = Array.from(
        document.querySelectorAll('.dnb-step-indicator__item')
      )
      expect(output()).toHaveTextContent('Step 1')
      expect(document.querySelector('.dnb-form-status')).toBeNull()

      await userEvent.click(nextButton())

      expect(output()).toHaveTextContent('Step 2')

      await waitFor(() => {
        expect(document.querySelector('.dnb-form-status')).toBeNull()
      })

      await userEvent.click(nextButton())

      expect(output()).toHaveTextContent('Step 2')

      await waitFor(() => {
        expect(
          content().querySelector('.dnb-form-status')
        ).toBeInTheDocument()
        expect(secondStep.querySelector('.dnb-form-status')).toBeNull()
      })

      await userEvent.click(previousButton())

      expect(output()).toHaveTextContent('Step 1')

      await waitFor(() => {
        expect(content().querySelector('.dnb-form-status')).toBeNull()
        expect(
          secondStep.querySelector('.dnb-form-status')
        ).toBeInTheDocument()
      })

      await userEvent.click(nextButton())

      expect(output()).toHaveTextContent('Step 2')

      await waitFor(() => {
        expect(
          content().querySelector('.dnb-form-status')
        ).toBeInTheDocument()
        expect(secondStep.querySelector('.dnb-form-status')).toBeNull()
      })

      await wait(100)
      await userEvent.type(document.querySelector('input'), 'foo')

      await waitFor(() => {
        expect(content().querySelector('.dnb-form-status')).toBeNull()
      })

      await userEvent.click(nextButton())

      expect(output()).toHaveTextContent('Step 3')

      expect(document.querySelector('.dnb-form-status')).toBeNull()
    })

    it('should show error on navigating back and forth in loose mode', async () => {
      render(
        <Wizard.Container mode="loose" expandedInitially>
          <Wizard.Step title="Step 1">
            <output>Step 1</output>
            <Field.String path="/something" />
            <Wizard.NextButton />
          </Wizard.Step>

          <Wizard.Step title="Step 2">
            <output>Step 2</output>
            <Field.String path="/foo" required />
            <Wizard.NextButton />
          </Wizard.Step>
        </Wizard.Container>
      )

      const [firstStep, secondStep] = Array.from(
        document.querySelectorAll('.dnb-step-indicator__item')
      )

      expect(output()).toHaveTextContent('Step 1')
      expect(document.querySelector('.dnb-form-status')).toBeNull()

      await userEvent.click(secondStep.querySelector('button'))

      await waitFor(() => {
        expect(output()).toHaveTextContent('Step 2')
        expect(document.querySelector('.dnb-form-status')).toBeNull()
      })

      // Show the error message
      await userEvent.click(nextButton())

      await waitFor(() => {
        expect(output()).toHaveTextContent('Step 2')
        expect(
          content().querySelector('.dnb-form-status')
        ).toBeInTheDocument()
      })
      await userEvent.click(firstStep.querySelector('button'))

      await waitFor(() => {
        expect(output()).toHaveTextContent('Step 1')
        expect(content().querySelector('.dnb-form-status')).toBeNull()
        expect(
          secondStep.querySelector('.dnb-form-status')
        ).toBeInTheDocument()
      })

      await userEvent.click(secondStep.querySelector('button'))

      await waitFor(() => {
        expect(output()).toHaveTextContent('Step 2')
        expect(
          content().querySelector('.dnb-form-status')
        ).toBeInTheDocument()
        expect(secondStep.querySelector('.dnb-form-status')).toBeNull()
      })
    })

    it('should be able to navigate forth with NextButton even if there are errors in other steps', async () => {
      render(
        <Wizard.Container
          mode="strict"
          initialActiveIndex={2}
          expandedInitially
        >
          <Wizard.Step title="Step 1">
            <output>Step 1</output>
            <Field.String path="/foo" required />
            <Wizard.Buttons />
          </Wizard.Step>

          <Wizard.Step title="Step 2">
            <output>Step 2</output>
            <Field.String path="/bar" required />
            <Wizard.Buttons />
          </Wizard.Step>

          <Wizard.Step title="Step 3">
            <output>Step 3</output>
            <Wizard.Buttons />
          </Wizard.Step>
        </Wizard.Container>
      )

      const [firstStep] = Array.from(
        document.querySelectorAll('.dnb-step-indicator__item')
      )

      expect(output()).toHaveTextContent('Step 3')

      fireEvent.submit(document.querySelector('form'))

      await waitFor(() => {
        expect(screen.getAllByText(nb.Step.stepHasError)).toHaveLength(2)
      })

      // Go to Step 1
      await userEvent.click(firstStep.querySelector('button'))

      expect(output()).toHaveTextContent('Step 1')

      // Set the input value directly using fireEvent for reliability
      const input = document.querySelector('input')
      fireEvent.change(input, { target: { value: 'foo' } })

      // Verify the value was set
      expect(input).toHaveValue('foo')

      // Wait for the inline field error to be resolved before navigating
      await waitFor(
        () => {
          expect(content().querySelector('.dnb-form-status')).toBeNull()
        },
        { timeout: 10000, interval: 100 }
      )

      // Go to Step 2
      await userEvent.click(nextButton())

      await waitFor(
        () => {
          expect(output()).toHaveTextContent('Step 2')
        },
        { timeout: 10000, interval: 100 }
      )
    })

    it('should remove the prerendered steps from the DOM after submitting the form', async () => {
      render(
        <Wizard.Container initialActiveIndex={2} expandedInitially>
          <Wizard.Step title="Step 1">
            <Field.String path="/foo" required />
            <Wizard.Buttons />
          </Wizard.Step>

          <Wizard.Step title="Step 2">
            <Field.String path="/bar" required />
            <Wizard.Buttons />
          </Wizard.Step>

          <Wizard.Step title="Step 3">
            <Wizard.Buttons />
          </Wizard.Step>
        </Wizard.Container>
      )

      const addedNodes = []
      const removedNodes = []

      const observer = new MutationObserver((mutationsList) => {
        for (const mutation of mutationsList) {
          if (mutation.type === 'childList') {
            if (mutation.removedNodes?.length) {
              removedNodes.push(mutation.removedNodes)
            }
            if (mutation.addedNodes?.length) {
              addedNodes.push(mutation.addedNodes)
            }
          }
        }
      })

      observer.observe(document.body, {
        childList: true,
        subtree: true,
      })

      fireEvent.submit(document.querySelector('form'))

      await waitFor(() => {
        expect(screen.getAllByText(nb.Step.stepHasError)).toHaveLength(2)
      })

      expect(document.querySelector('iframe').innerHTML).toBe('')

      expect(addedNodes.length).toBeGreaterThanOrEqual(4)
      expect(removedNodes.length).toBeGreaterThanOrEqual(2)
    })

    it('should prevent navigation if field inside Visibility with keepInDOM is invalid', async () => {
      let currentIndex = null

      render(
        <Wizard.Container>
          <Wizard.Step title="Step 1">
            <Form.Visibility visible={false} keepInDOM>
              <Field.String path="/foo" required />
            </Form.Visibility>
            <Wizard.Buttons />
          </Wizard.Step>

          <Wizard.Step title="Step 2">
            <Form.Visibility visible={false}>
              <Field.String path="/bar" required />
            </Form.Visibility>
            <Wizard.Buttons />
          </Wizard.Step>

          <Wizard.Step title="Step 3">
            <Wizard.Buttons />
          </Wizard.Step>

          <WizardContext.Consumer>
            {(context) => {
              currentIndex = context.activeIndex
              return null
            }}
          </WizardContext.Consumer>
        </Wizard.Container>
      )

      expect(currentIndex).toBe(0)

      // Try Step 2
      await userEvent.click(nextButton())

      expect(currentIndex).toBe(0)

      // The hidden field can't get focus, so set its value without typing
      fireEvent.change(document.querySelector('input'), {
        target: { value: 'foo' },
      })

      // Go to Step 2
      await userEvent.click(nextButton())

      expect(currentIndex).toBe(1)

      // Go to Step 3
      await userEvent.click(nextButton())

      expect(currentIndex).toBe(2)
    })

    it('should not show a status when Iterate.PushContainer is closed', async () => {
      render(
        <Form.Handler>
          <Wizard.Container mode="loose">
            <Wizard.Step title="Step 1">
              <output>Step 1</output>
              <Iterate.PushContainer
                path="/does-not-matter"
                showOpenButtonWhen={() => true}
                bubbleValidation
              >
                <Field.String required itemPath="/initiateError" />
              </Iterate.PushContainer>
              <Wizard.Buttons />
            </Wizard.Step>
            <Wizard.Step title="Step 2">
              <output>Step 2</output>
              <Wizard.Buttons />
            </Wizard.Step>
          </Wizard.Container>
        </Form.Handler>
      )

      expect(output()).toHaveTextContent('Step 1')
      expect(
        document.querySelector('.dnb-step-indicator__item-content__status')
      ).toBeNull()

      await userEvent.click(nextButton())

      expect(output()).toHaveTextContent('Step 2')
      expect(
        document.querySelector('.dnb-step-indicator__item-content__status')
      ).toBeNull()
    })

    it('should show a warning beneath the trigger button when the step status has an error and the screen width is small', async () => {
      simulateSmallScreen()

      const onStepChange = vi.fn()
      const onSubmit = vi.fn()

      render(
        <Form.Handler onSubmit={onSubmit}>
          <Wizard.Container
            mode="loose"
            initialActiveIndex={2}
            onStepChange={onStepChange}
          >
            <Wizard.Step title="Step 1">
              <Field.String path="/foo" required />
              <output>Step 1</output>
              <Wizard.Buttons />
            </Wizard.Step>
            <Wizard.Step title="Step 2">
              <Field.String path="/bar" required />
              <output>Step 2</output>
              <Wizard.Buttons />
            </Wizard.Step>
            <Wizard.Step title="Step 3">
              <Field.String path="/baz" />
              <output>Step 3</output>
              <Wizard.Buttons />
            </Wizard.Step>
          </Wizard.Container>
        </Form.Handler>
      )

      expect(
        document.querySelectorAll('.dnb-step-indicator__item')
      ).toHaveLength(0)
      expect(output()).toHaveTextContent('Step 3')

      // Try submit while on Step 3
      fireEvent.submit(document.querySelector('form'))

      expect(output()).toHaveTextContent('Step 3')
      expect(document.querySelector('.dnb-form-status')).toHaveTextContent(
        nb.Step.stepHasError
      )
      expect(
        document.querySelectorAll(
          '.dnb-step-indicator__item-content__status.dnb-form-status--error'
        )
      ).toHaveLength(0)
      expect(
        document.querySelectorAll(
          '.dnb-step-indicator__item-content__status.dnb-form-status--error'
        )
      ).toHaveLength(0)
    })

    it('should not submit when steps have an error status', async () => {
      const onStepChange = vi.fn()
      const onSubmit = vi.fn()

      render(
        <Form.Handler onSubmit={onSubmit}>
          <Wizard.Container
            mode="loose"
            initialActiveIndex={2}
            onStepChange={onStepChange}
            expandedInitially
          >
            <Wizard.Step title="Step 1">
              <Field.String path="/foo" required />
              <output>Step 1</output>
              <Wizard.Buttons />
            </Wizard.Step>
            <Wizard.Step title="Step 2">
              <Field.String path="/bar" required />
              <output>Step 2</output>
              <Wizard.Buttons />
            </Wizard.Step>
            <Wizard.Step title="Step 3">
              <Field.String path="/baz" />
              <output>Step 3</output>
              <Wizard.Buttons />
            </Wizard.Step>
          </Wizard.Container>
        </Form.Handler>
      )

      expect(output()).toHaveTextContent('Step 3')

      // Try submit while on Step 3
      fireEvent.submit(document.querySelector('form'))

      expect(output()).toHaveTextContent('Step 3')

      // Go to Step 2
      await userEvent.click(previousButton())

      expect(output()).toHaveTextContent('Step 2')

      // Try Step 3
      await userEvent.click(nextButton())

      expect(output()).toHaveTextContent('Step 2')

      // Go to Step 1
      await userEvent.click(previousButton())

      expect(output()).toHaveTextContent('Step 1')

      // Try Step 2
      await userEvent.click(nextButton())

      expect(output()).toHaveTextContent('Step 1')

      await userEvent.type(document.querySelector('input'), 'foo')

      // Go to Step 2
      await userEvent.click(nextButton())

      expect(output()).toHaveTextContent('Step 2')

      // Set the input value directly using fireEvent for reliability
      const input = document.querySelector('input')
      fireEvent.change(input, { target: { value: 'bar' } })

      // Verify the value was set
      expect(input).toHaveValue('bar')

      // Go to Step 3 using Next button instead of form submission
      await userEvent.click(nextButton())

      await waitFor(
        () => {
          expect(output()).toHaveTextContent('Step 3')
        },
        { timeout: 10000, interval: 100 }
      )

      expect(onSubmit).toHaveBeenCalledTimes(0)

      // Make the submit
      fireEvent.submit(document.querySelector('form'))

      expect(onSubmit).toHaveBeenCalledTimes(1)
    })

    it('should not submit when steps have a schema error status', async () => {
      const onSubmit = vi.fn()

      const schema = {
        type: 'object',
        required: ['isThisTrue'],
      }

      render(
        <Form.Handler
          schema={schema}
          ajvInstance={makeAjvInstance()}
          onSubmit={onSubmit}
        >
          <Wizard.Container initialActiveIndex={1}>
            <Wizard.Step title="Step 1">
              <output>Step 1</output>
              <Field.Boolean path="/isThisTrue" variant="buttons" />
              <Wizard.Buttons />
            </Wizard.Step>
            <Wizard.Step title="Step 2">
              <output>Step 2</output>
              <Wizard.Buttons />
            </Wizard.Step>
          </Wizard.Container>
        </Form.Handler>
      )

      expect(output()).toHaveTextContent('Step 2')

      // Try submit while on Step 2
      fireEvent.submit(document.querySelector('form'))

      await expect(() => {
        expect(onSubmit).toHaveBeenCalledTimes(1)
      }).toNeverResolve()
      expect(onSubmit).toHaveBeenCalledTimes(0)
      expect(
        document.querySelector('.dnb-form-status')
      ).toBeInTheDocument()
      expect(document.querySelector('.dnb-form-status')).toHaveTextContent(
        nb.Step.stepHasError
      )
      expect(output()).toHaveTextContent('Step 2')

      // Go to Step 1
      await userEvent.click(previousButton())

      expect(output()).toHaveTextContent('Step 1')

      // Try Step 2
      await userEvent.click(nextButton())

      expect(output()).toHaveTextContent('Step 1')

      // Make a choice
      await userEvent.click(screen.getByText('Nei'))

      // Try Step 2
      await userEvent.click(nextButton())

      expect(output()).toHaveTextContent('Step 2')

      // Try submit while on Step 2
      fireEvent.submit(document.querySelector('form'))

      expect(onSubmit).toHaveBeenCalledTimes(1)
    })

    it('should not submit when steps have an error by navigating in the menu', async () => {
      const onStepChange = vi.fn()
      const onSubmit = vi.fn()

      render(
        <Form.Handler onSubmit={onSubmit}>
          <Wizard.Container
            mode="loose"
            initialActiveIndex={2}
            onStepChange={onStepChange}
            expandedInitially
          >
            <Wizard.Step title="Step 1">
              <Field.String path="/foo" required />
              <output>Step 1</output>
              <Wizard.Buttons />
            </Wizard.Step>
            <Wizard.Step title="Step 2">
              <Field.String path="/bar" required />
              <output>Step 2</output>
              <Wizard.Buttons />
            </Wizard.Step>
            <Wizard.Step title="Step 3">
              <Field.String path="/baz" />
              <output>Step 3</output>
              <Wizard.Buttons />
            </Wizard.Step>
          </Wizard.Container>
        </Form.Handler>
      )

      const [, , thirdStep] = Array.from(
        document.querySelectorAll('.dnb-step-indicator__item')
      )

      expect(output()).toHaveTextContent('Step 3')

      // Try submit while on Step 3
      fireEvent.submit(document.querySelector('form'))

      expect(output()).toHaveTextContent('Step 3')

      // Go to Step 2
      await userEvent.click(previousButton())

      expect(output()).toHaveTextContent('Step 2')

      // Try Step 3
      await userEvent.click(nextButton())

      expect(output()).toHaveTextContent('Step 2')

      // Go to Step 1
      await userEvent.click(previousButton())

      expect(output()).toHaveTextContent('Step 1')

      // Try Step 2
      await userEvent.click(nextButton())

      expect(output()).toHaveTextContent('Step 1')

      // Go to Step 3
      await userEvent.click(thirdStep.querySelector('.dnb-anchor'))

      expect(output()).toHaveTextContent('Step 3')

      expect(onSubmit).toHaveBeenCalledTimes(0)

      // Try submit while on Step 3
      fireEvent.submit(document.querySelector('form'))

      expect(onSubmit).toHaveBeenCalledTimes(0)
    })

    it.each([{ asyncSubmit: false }, { asyncSubmit: true }])(
      'should not submit when a step left through the menu has an error (asyncSubmit: $asyncSubmit)',
      async ({ asyncSubmit }) => {
        const onSubmit = asyncSubmit ? vi.fn(async () => null) : vi.fn()

        render(
          <Form.Handler onSubmit={onSubmit}>
            <Wizard.Container mode="loose" expandedInitially>
              <Wizard.Step title="Step 1">
                <output>Step 1</output>
                <Field.String path="/foo" required />
              </Wizard.Step>
              <Wizard.Step title="Step 2">
                <output>Step 2</output>
                <Form.SubmitButton />
              </Wizard.Step>
            </Wizard.Container>
          </Form.Handler>
        )

        const [firstStep, secondStep] = Array.from(
          document.querySelectorAll('.dnb-step-indicator__item')
        )

        // Leave Step 1 without fixing or revealing its error
        await userEvent.click(secondStep.querySelector('.dnb-anchor'))

        expect(output()).toHaveTextContent('Step 2')

        await userEvent.click(
          document.querySelector('button[type="submit"]')
        )

        await expect(() => {
          expect(onSubmit).toHaveBeenCalledTimes(1)
        }).toNeverResolve()
        expect(onSubmit).toHaveBeenCalledTimes(0)
        expect(
          firstStep.querySelector('.dnb-form-status')
        ).toHaveTextContent(nb.Step.stepHasError)
      }
    )

    it('should submit when a step left through the menu is valid', async () => {
      const onSubmit = vi.fn()

      render(
        <Form.Handler defaultData={{ foo: 'value' }} onSubmit={onSubmit}>
          <Wizard.Container mode="loose" expandedInitially>
            <Wizard.Step title="Step 1">
              <output>Step 1</output>
              <Field.String path="/foo" required />
            </Wizard.Step>
            <Wizard.Step title="Step 2">
              <output>Step 2</output>
              <Form.SubmitButton />
            </Wizard.Step>
          </Wizard.Container>
        </Form.Handler>
      )

      const [, secondStep] = Array.from(
        document.querySelectorAll('.dnb-step-indicator__item')
      )
      await userEvent.click(secondStep.querySelector('.dnb-anchor'))

      expect(output()).toHaveTextContent('Step 2')

      await userEvent.click(
        document.querySelector('button[type="submit"]')
      )

      await waitFor(() => {
        expect(onSubmit).toHaveBeenCalledTimes(1)
      })
    })

    it.each([{ keepInDOM: false }, { keepInDOM: true }])(
      'should call an async onSubmit right away when a previous step was never visited (keepInDOM: $keepInDOM)',
      async ({ keepInDOM }) => {
        const onSubmit = vi.fn(async () => null)

        render(
          <Form.Handler
            defaultData={{ foo: 'value' }}
            onSubmit={onSubmit}
            // Far longer than waitFor waits, so the submit can only get
            // through if it doesn't wait for the timeout
            asyncSubmitTimeout={60000}
          >
            <Wizard.Container initialActiveIndex={1}>
              <Wizard.Step title="Step 1" keepInDOM={keepInDOM}>
                <Field.String path="/foo" required />
                <Wizard.Buttons />
              </Wizard.Step>
              <Wizard.Step title="Step 2">
                <Form.SubmitButton />
              </Wizard.Step>
            </Wizard.Container>
          </Form.Handler>
        )

        const submitButton = document.querySelector(
          'button[type="submit"]'
        )
        expect(submitButton).toBeInTheDocument()

        await userEvent.click(submitButton)

        await waitFor(() => {
          expect(onSubmit).toHaveBeenCalledTimes(1)
        })
      }
    )

    it.each([{ keepInDOM: false }, { keepInDOM: true }])(
      'should not call an async onSubmit when a previous step that was never visited has an error (keepInDOM: $keepInDOM)',
      async ({ keepInDOM }) => {
        const onSubmit = vi.fn(async () => null)

        render(
          <Form.Handler onSubmit={onSubmit}>
            <Wizard.Container initialActiveIndex={1}>
              <Wizard.Step title="Step 1" keepInDOM={keepInDOM}>
                <Field.String path="/foo" required />
                <Wizard.Buttons />
              </Wizard.Step>
              <Wizard.Step title="Step 2">
                <Form.SubmitButton />
              </Wizard.Step>
            </Wizard.Container>
          </Form.Handler>
        )

        await userEvent.click(
          document.querySelector('button[type="submit"]')
        )

        await expect(() => {
          expect(onSubmit).toHaveBeenCalledTimes(1)
        }).toNeverResolve()
        expect(onSubmit).toHaveBeenCalledTimes(0)
      }
    )

    describe('with validation shown in menu', () => {
      it('should not show a status on submit when no error is present', async () => {
        const onSubmit = vi.fn()

        render(
          <Form.Handler onSubmit={onSubmit}>
            <Wizard.Container>
              <Wizard.Step title="Step 1">
                <output>Step 1</output>
                <Field.String path="/foo" />
                <Wizard.Buttons />
              </Wizard.Step>
              <Wizard.Step title="Step 2">
                <output>Step 2</output>
                <Field.String path="/bar" />
                <Wizard.Buttons />
              </Wizard.Step>
            </Wizard.Container>
          </Form.Handler>
        )

        expect(output()).toHaveTextContent('Step 1')
        expect(
          document.querySelector(
            '.dnb-step-indicator__item-content__status'
          )
        ).toBeNull()

        fireEvent.submit(document.querySelector('form'))

        await waitFor(() => {
          expect(output()).toHaveTextContent('Step 2')
        })
        expect(
          document.querySelector(
            '.dnb-step-indicator__item-content__status'
          )
        ).toBeNull()
        expect(onSubmit).toHaveBeenCalledTimes(0)

        fireEvent.submit(document.querySelector('form'))

        expect(output()).toHaveTextContent('Step 2')
        expect(
          document.querySelector(
            '.dnb-step-indicator__item-content__status'
          )
        ).toBeNull()
        expect(onSubmit).toHaveBeenCalledTimes(1)
      })

      it('should not show a status when no fields are present', async () => {
        render(
          <Form.Handler>
            <Wizard.Container expandedInitially>
              <Wizard.Step title="Step 1">
                <output>Step 1</output>
                <Wizard.Buttons />
              </Wizard.Step>
              <Wizard.Step title="Step 2">
                <output>Step 2</output>
                <Wizard.Buttons />
              </Wizard.Step>
            </Wizard.Container>
          </Form.Handler>
        )

        expect(output()).toHaveTextContent('Step 1')
        expect(
          document.querySelector(
            '.dnb-step-indicator__item-content__status'
          )
        ).toBeNull()

        await userEvent.click(nextButton())

        expect(output()).toHaveTextContent('Step 2')
        expect(
          document.querySelector(
            '.dnb-step-indicator__item-content__status'
          )
        ).toBeNull()
      })

      it('should not show a status when Iterate.PushContainer is closed', async () => {
        render(
          <Form.Handler>
            <Wizard.Container expandedInitially>
              <Wizard.Step title="Step 1">
                <output>Step 1</output>
                <Iterate.PushContainer
                  path="/does-not-matter"
                  showOpenButtonWhen={() => true}
                  bubbleValidation
                >
                  <Field.String required itemPath="/initiateError" />
                </Iterate.PushContainer>
                <Wizard.Buttons />
              </Wizard.Step>
              <Wizard.Step title="Step 2">
                <output>Step 2</output>
                <Wizard.Buttons />
              </Wizard.Step>
            </Wizard.Container>
          </Form.Handler>
        )

        expect(output()).toHaveTextContent('Step 1')
        expect(
          document.querySelector(
            '.dnb-step-indicator__item-content__status'
          )
        ).toBeNull()

        await userEvent.click(nextButton())

        expect(output()).toHaveTextContent('Step 2')
        expect(
          document.querySelector(
            '.dnb-step-indicator__item-content__status'
          )
        ).toBeNull()
      })

      it('should not navigate to next step when Iterate.PushContainer is open', async () => {
        render(
          <Form.Handler>
            <Wizard.Container expandedInitially>
              <Wizard.Step title="Step 1">
                <output>Step 1</output>
                <Iterate.PushContainer
                  path="/does-not-matter"
                  showOpenButtonWhen={() => true}
                  openButton={<Iterate.PushContainer.OpenButton />}
                  bubbleValidation
                >
                  <Field.String required itemPath="/initiateError" />
                </Iterate.PushContainer>
                <Wizard.Buttons />
              </Wizard.Step>

              <Wizard.Step title="Step 2">
                <output>Step 2</output>
                <Wizard.Buttons />
              </Wizard.Step>
            </Wizard.Container>
          </Form.Handler>
        )

        expect(output()).toHaveTextContent('Step 1')
        expect(
          document.querySelector(
            '.dnb-step-indicator__item-content__status'
          )
        ).toBeNull()

        await userEvent.click(nextButton())

        expect(output()).toHaveTextContent('Step 2')
        expect(
          document.querySelector(
            '.dnb-step-indicator__item-content__status'
          )
        ).toBeNull()

        await userEvent.click(previousButton())

        expect(output()).toHaveTextContent('Step 1')
        expect(
          document.querySelector(
            '.dnb-step-indicator__item-content__status'
          )
        ).toBeNull()

        await userEvent.click(
          document.querySelector('.dnb-forms-iterate__open-button')
        )

        await userEvent.click(nextButton())

        expect(output()).toHaveTextContent('Step 1')
        expect(
          document.querySelector(
            '.dnb-step-indicator__item-content__status'
          )
        ).toBeNull()

        await userEvent.click(
          document.querySelector('.dnb-forms-iterate__cancel-button')
        )
        // Confirm cancel in dialog
        await userEvent.click(
          document.querySelector(
            '.dnb-dialog__actions .dnb-button--primary'
          )
        )

        await waitFor(async () => {
          await userEvent.click(nextButton())
          expect(output()).toHaveTextContent('Step 2')
        })

        expect(
          document.querySelector(
            '.dnb-step-indicator__item-content__status'
          )
        ).toBeNull()
      })

      it('should not show error in menu when Iterate.PushContainer has shown error', async () => {
        render(
          <Form.Handler>
            <Wizard.Container>
              <Wizard.Step title="Step 1">
                <output>Step 1</output>
                <Iterate.PushContainer
                  path="/does-not-matter"
                  showOpenButtonWhen={() => true}
                  openButton={<Iterate.PushContainer.OpenButton />}
                  bubbleValidation
                >
                  <Field.String required itemPath="/initiateError" />
                </Iterate.PushContainer>
                <Wizard.Buttons />
              </Wizard.Step>

              <Wizard.Step title="Step 2">
                <output>Step 2</output>
                <Wizard.Buttons />
              </Wizard.Step>
            </Wizard.Container>
          </Form.Handler>
        )

        expect(output()).toHaveTextContent('Step 1')

        await userEvent.click(
          document.querySelector('.dnb-forms-iterate__open-button')
        )

        await userEvent.click(nextButton())

        expect(output()).toHaveTextContent('Step 1')
        expect(
          document.querySelector('.dnb-form-status')
        ).toBeInTheDocument()

        await userEvent.click(
          document.querySelector('.dnb-forms-iterate__cancel-button')
        )
        // Confirm cancel in dialog
        await userEvent.click(
          document.querySelector(
            '.dnb-dialog__actions .dnb-button--primary'
          )
        )

        await waitFor(async () => {
          await userEvent.click(nextButton())
          expect(output()).toHaveTextContent('Step 2')
        })

        fireEvent.submit(document.querySelector('form'))
        fireEvent.submit(document.querySelector('form')) // Try a second time

        await expect(() => {
          expect(
            document.querySelector('.dnb-form-status')
          ).toBeInTheDocument()
        }).toNeverResolve()
      })

      it('should render error status when form cannot be submitted', async () => {
        // Increase timeout for this specific test
        vi.setConfig({ testTimeout: 15000 })
        const onStepChange = vi.fn()
        const onSubmit = vi.fn()

        render(
          <Form.Handler onSubmit={onSubmit}>
            <Wizard.Container
              mode="loose"
              initialActiveIndex={2}
              onStepChange={onStepChange}
              expandedInitially
            >
              <Wizard.Step title="Step 1">
                <Field.String path="/foo" required />
                <output>Step 1</output>
                <Wizard.Buttons />
              </Wizard.Step>
              <Wizard.Step title="Step 2">
                <Field.String path="/bar" required />
                <output>Step 2</output>
                <Wizard.Buttons />
              </Wizard.Step>
              <Wizard.Step title="Step 3">
                <Field.String path="/baz" />
                <output>Step 3</output>
                <Wizard.Buttons />
              </Wizard.Step>
            </Wizard.Container>
          </Form.Handler>
        )

        expect(output()).toHaveTextContent('Step 3')

        // Try submit while on Step 3
        fireEvent.submit(document.querySelector('form'))

        expect(output()).toHaveTextContent('Step 3')
        expect(
          document.querySelectorAll(
            '.dnb-step-indicator__item-content__status.dnb-form-status--error'
          )
        ).toHaveLength(2)

        // Go to Step 2
        await userEvent.click(previousButton())

        expect(output()).toHaveTextContent('Step 2')

        // Try Step 3
        await userEvent.click(nextButton())

        expect(output()).toHaveTextContent('Step 2')
        expect(
          document.querySelectorAll(
            '.dnb-step-indicator__item-content__status.dnb-form-status--error'
          )
        ).toHaveLength(1)

        // Go to Step 1
        await userEvent.click(previousButton())

        expect(output()).toHaveTextContent('Step 1')

        // Try Step 2
        await userEvent.click(nextButton())

        expect(output()).toHaveTextContent('Step 1')
        expect(
          document.querySelectorAll(
            '.dnb-step-indicator__item-content__status.dnb-form-status--error'
          )
        ).toHaveLength(1)

        // Set the input value directly using fireEvent for reliability
        const input1 = document.querySelector('input')
        fireEvent.change(input1, { target: { value: 'foo' } })

        expect(
          document.querySelectorAll(
            '.dnb-step-indicator__item-content__status.dnb-form-status--error'
          )
        ).toHaveLength(1)

        // Go to Step 2
        await userEvent.click(nextButton())

        expect(output()).toHaveTextContent('Step 2')

        expect(
          document.querySelectorAll(
            '.dnb-step-indicator__item-content__status.dnb-form-status--error'
          )
        ).toHaveLength(0)

        // Set the input value directly using fireEvent for reliability
        const input2 = document.querySelector('input')
        fireEvent.change(input2, { target: { value: 'bar' } })

        expect(
          document.querySelectorAll(
            '.dnb-step-indicator__item-content__status.dnb-form-status--error'
          )
        ).toHaveLength(0)

        // Go to Step 3 using Next button instead of form submission
        await userEvent.click(nextButton())

        // Wait for step change to complete
        await waitFor(
          () => {
            expect(output()).toHaveTextContent('Step 3')
          },
          {
            timeout: 10000,
            interval: 100,
          }
        )

        expect(onSubmit).toHaveBeenCalledTimes(0)

        // Make the submit
        fireEvent.submit(document.querySelector('form'))

        expect(onSubmit).toHaveBeenCalledTimes(1)
      })

      it('should not show error status on inactive step', async () => {
        render(
          <Form.Handler>
            <Wizard.Container mode="loose" initialActiveIndex={2}>
              <Wizard.Step title="Step 1" inactive>
                <Field.String path="/foo" required />
                <output>Step 1</output>
                <Wizard.Buttons />
              </Wizard.Step>
              <Wizard.Step title="Step 2">
                <Field.String path="/bar" required />
                <output>Step 2</output>
                <Wizard.Buttons />
              </Wizard.Step>
              <Wizard.Step title="Step 3">
                <Field.String path="/baz" />
                <output>Step 3</output>
                <Wizard.Buttons />
              </Wizard.Step>
            </Wizard.Container>
          </Form.Handler>
        )

        expect(output()).toHaveTextContent('Step 3')
        expect(screen.queryAllByText(nb.Step.stepHasError)).toHaveLength(0)

        fireEvent.submit(document.querySelector('form'))

        expect(screen.getAllByText(nb.Step.stepHasError)).toHaveLength(1)
      })

      it('should not show error status without form submit', async () => {
        render(
          <Form.Handler>
            <Wizard.Container mode="loose" initialActiveIndex={2}>
              <Wizard.Step title="Step 1">
                <Field.String path="/foo" required />
                <output>Step 1</output>
                <Wizard.Buttons />
              </Wizard.Step>
              <Wizard.Step title="Step 2">
                <Field.String path="/bar" required />
                <output>Step 2</output>
                <Wizard.Buttons />
              </Wizard.Step>
              <Wizard.Step title="Step 3">
                <Field.String path="/baz" />
                <output>Step 3</output>
                <Wizard.Buttons />
              </Wizard.Step>
            </Wizard.Container>
          </Form.Handler>
        )

        expect(output()).toHaveTextContent('Step 3')
        expect(screen.queryAllByText(nb.Step.stepHasError)).toHaveLength(0)

        fireEvent.submit(document.querySelector('form'))

        expect(screen.getAllByText(nb.Step.stepHasError)).toHaveLength(1)

        await expandStepIndicator()
        expect(screen.getAllByText(nb.Step.stepHasError)).toHaveLength(2)
      })

      it('should not show error status on navigation without form submit', async () => {
        // Increase timeout for this specific test
        vi.setConfig({ testTimeout: 15000 })
        render(
          <Form.Handler>
            <Wizard.Container
              mode="loose"
              initialActiveIndex={1}
              expandedInitially
            >
              <Wizard.Step title="Step 1">
                <Field.String path="/foo" required />
                <output>Step 1</output>
                <Wizard.Buttons />
              </Wizard.Step>
              <Wizard.Step title="Step 2">
                <Field.String path="/bar" />
                <output>Step 2</output>
                <Wizard.Buttons />
              </Wizard.Step>
              <Wizard.Step title="Step 3">
                <Field.String path="/baz" />
                <output>Step 3</output>
                <Wizard.Buttons />
              </Wizard.Step>
            </Wizard.Container>
          </Form.Handler>
        )

        expect(output()).toHaveTextContent('Step 2')
        expect(screen.queryAllByText(nb.Step.stepHasError)).toHaveLength(0)

        await userEvent.click(nextButton())

        await waitFor(
          () => {
            expect(output()).toHaveTextContent('Step 3')
          },
          { timeout: 10000, interval: 100 }
        )

        // Wait for error status to be cleared
        await waitFor(
          () => {
            expect(
              screen.queryAllByText(nb.Step.stepHasError)
            ).toHaveLength(0)
          },
          { timeout: 10000, interval: 100 }
        )

        fireEvent.submit(document.querySelector('form'))

        expect(screen.getAllByText(nb.Step.stepHasError)).toHaveLength(1)

        await userEvent.click(previousButton())

        expect(screen.getAllByText(nb.Step.stepHasError)).toHaveLength(1)
      })

      it('should not show error status on same step', async () => {
        let currentIndex = null

        render(
          <Form.Handler>
            <Wizard.Container
              mode="loose"
              initialActiveIndex={2}
              expandedInitially
            >
              <Wizard.Step title="Step 1">
                <Field.String path="/foo" required />
                <Wizard.Buttons />
              </Wizard.Step>
              <Wizard.Step title="Step 2">
                <Field.String path="/bar" required />
                <Wizard.Buttons />
              </Wizard.Step>
              <Wizard.Step title="Step 3">
                <Field.String path="/baz" />
                <Wizard.Buttons />
              </Wizard.Step>

              <Form.SubmitButton />

              <WizardContext.Consumer>
                {(context) => {
                  currentIndex = context.activeIndex
                  return null
                }}
              </WizardContext.Consumer>
            </Wizard.Container>
          </Form.Handler>
        )

        const [firstStep, secondStep] = Array.from(
          document.querySelectorAll('.dnb-step-indicator__item')
        )

        expect(currentIndex).toBe(2)

        fireEvent.submit(document.querySelector('form'))

        await waitFor(
          () => {
            expect(screen.getAllByText(nb.Step.stepHasError)).toHaveLength(
              2
            )
          },
          { timeout: 10000, interval: 100 }
        )

        await userEvent.click(previousButton())

        expect(currentIndex).toBe(1)

        expect(
          firstStep.querySelector(
            '.dnb-step-indicator__item-content__status'
          )
        ).toHaveTextContent(nb.Step.stepHasError)
        expect(
          secondStep.querySelector(
            '.dnb-step-indicator__item-content__status'
          )
        ).not.toBeInTheDocument()
        expect(screen.queryAllByText(nb.Step.stepHasError)).toHaveLength(1)
      })

      it('should run validation before every step change using StepIndicator menu to navigate back and forth', async () => {
        const onStepChange = vi.fn()

        render(
          <Form.Handler>
            <Wizard.Container
              onStepChange={onStepChange}
              expandedInitially
            >
              <Wizard.Step title="Step 1">
                <Field.String required />
                <output>Step 1</output>
                <Wizard.Buttons />
              </Wizard.Step>
              <Wizard.Step title="Step 2">
                <output>Step 2</output>
                <Wizard.Buttons />
              </Wizard.Step>
            </Wizard.Container>
          </Form.Handler>
        )

        const [firstStep, secondStep] = Array.from(
          document.querySelectorAll('.dnb-step-indicator__item')
        )

        expect(output()).toHaveTextContent('Step 1')

        // Try Step 2
        await userEvent.click(nextButton()) // Use nextButton, because menu button of step is not active yet

        expect(output()).toHaveTextContent('Step 1')
        expect(
          document.querySelector('.dnb-form-status')
        ).toBeInTheDocument()

        await userEvent.type(document.querySelector('input'), 'foo')

        // Try Step 2
        await userEvent.click(nextButton()) // Use nextButton, because menu button of step is not active yet

        expect(output()).toHaveTextContent('Step 2')
        expect(document.querySelector('.dnb-form-status')).toBeNull()

        await userEvent.click(firstStep.querySelector('.dnb-anchor'))

        expect(output()).toHaveTextContent('Step 1')

        // Try Step 2 (because no path="/foo" is given, the value got lost)
        await userEvent.click(secondStep.querySelector('.dnb-anchor'))

        expect(output()).toHaveTextContent('Step 1')
        expect(
          document.querySelector('.dnb-form-status')
        ).toBeInTheDocument()

        await userEvent.type(
          document.querySelector('input'),
          '{Backspace>3}'
        )

        // Try Step 2
        await userEvent.click(secondStep.querySelector('.dnb-anchor'))

        expect(output()).toHaveTextContent('Step 1')
        expect(
          document.querySelector('.dnb-form-status')
        ).toBeInTheDocument()

        await userEvent.type(document.querySelector('input'), 'foo')

        // Try Step 2
        await userEvent.click(secondStep.querySelector('.dnb-anchor'))
        expect(output()).toHaveTextContent('Step 2')
        expect(document.querySelector('.dnb-form-status')).toBeNull()
      })

      it('should show error in menu when validation fails', async () => {
        render(
          <Form.Handler>
            <Wizard.Container mode="loose" expandedInitially>
              <Wizard.Step title="Step 1">
                <Field.String path="/foo" required />
                <output>Step 1</output>
                <Wizard.Buttons />
              </Wizard.Step>
              <Wizard.Step title="Step 2">
                <Field.String path="/bar" required />
                <output>Step 2</output>
                <Wizard.Buttons />
              </Wizard.Step>
            </Wizard.Container>
          </Form.Handler>
        )

        const [firstStep, secondStep] = Array.from(
          document.querySelectorAll('.dnb-step-indicator__item')
        )

        expect(output()).toHaveTextContent('Step 1')

        // Try Step 2
        await userEvent.click(nextButton())

        expect(output()).toHaveTextContent('Step 1')

        expect(screen.queryAllByText(nb.Step.stepHasError)).toHaveLength(0)
        expect(
          firstStep.querySelector(
            '.dnb-step-indicator__item-content__status'
          )
        ).not.toBeInTheDocument()
        expect(
          document.querySelectorAll(
            '.dnb-step-indicator__item-content__status.dnb-form-status--error'
          )
        ).toHaveLength(0)

        // Go to Step 2
        await userEvent.click(secondStep.querySelector('.dnb-anchor'))

        expect(output()).toHaveTextContent('Step 2')

        fireEvent.submit(document.querySelector('form'))

        expect(screen.queryAllByText(nb.Step.stepHasError)).toHaveLength(1)
        expect(
          firstStep.querySelector(
            '.dnb-step-indicator__item-content__status'
          )
        ).toHaveTextContent(nb.Step.stepHasError)
        expect(
          secondStep.querySelector(
            '.dnb-step-indicator__item-content__status'
          )
        ).not.toBeInTheDocument()

        await userEvent.type(document.querySelector('input'), 'bar')

        expect(screen.getAllByText(nb.Step.stepHasError)).toHaveLength(1)
        expect(
          firstStep.querySelector(
            '.dnb-step-indicator__item-content__status'
          )
        ).toHaveTextContent(nb.Step.stepHasError)

        await userEvent.click(previousButton())

        expect(output()).toHaveTextContent('Step 1')

        await userEvent.type(document.querySelector('input'), 'bar')

        expect(screen.queryAllByText(nb.Step.stepHasError)).toHaveLength(0)

        await userEvent.type(
          document.querySelector('input'),
          '{Backspace>3}'
        )

        expect(screen.queryAllByText(nb.Step.stepHasError)).toHaveLength(0)

        // Try Step 2
        await userEvent.click(nextButton())

        expect(screen.queryAllByText(nb.Step.stepHasError)).toHaveLength(0)
      })

      it('should show error in menu of other steps with errors', async () => {
        render(
          <Form.Handler>
            <Wizard.Container
              mode="loose"
              initialActiveIndex={2}
              expandedInitially
            >
              <Wizard.Step title="Step 1">
                <Field.String path="/foo" required />
                <output>Step 1</output>
                <Wizard.Buttons />
              </Wizard.Step>
              <Wizard.Step title="Step 2">
                <Field.String path="/bar" required />
                <output>Step 2</output>
                <Wizard.Buttons />
              </Wizard.Step>
              <Wizard.Step title="Step 3">
                <Field.String path="/baz" />
                <output>Step 3</output>
                <Wizard.Buttons />
              </Wizard.Step>
            </Wizard.Container>
          </Form.Handler>
        )

        expect(output()).toHaveTextContent('Step 3')

        fireEvent.submit(document.querySelector('form'))

        const [firstStep, secondStep] = Array.from(
          document.querySelectorAll('.dnb-step-indicator__item')
        )

        expect(screen.getAllByText(nb.Step.stepHasError)).toHaveLength(2)
        expect(
          firstStep.querySelector(
            '.dnb-step-indicator__item-content__status'
          )
        ).toHaveTextContent(nb.Step.stepHasError)
        expect(
          secondStep.querySelector(
            '.dnb-step-indicator__item-content__status'
          )
        ).toHaveTextContent(nb.Step.stepHasError)
        expect(
          document.querySelectorAll(
            '.dnb-step-indicator__item-content__status.dnb-form-status--error'
          )
        ).toHaveLength(2)

        await userEvent.click(previousButton())

        expect(output()).toHaveTextContent('Step 2')
        expect(screen.getAllByText(nb.Step.stepHasError)).toHaveLength(1)

        await userEvent.click(nextButton())

        expect(output()).toHaveTextContent('Step 2')
        expect(screen.getAllByText(nb.Step.stepHasError)).toHaveLength(1)

        await userEvent.type(document.querySelector('input'), 'bar')

        expect(screen.getAllByText(nb.Step.stepHasError)).toHaveLength(1)

        await userEvent.click(previousButton())

        expect(output()).toHaveTextContent('Step 1')
        expect(screen.queryAllByText(nb.Step.stepHasError)).toHaveLength(0)

        await userEvent.click(nextButton())

        expect(output()).toHaveTextContent('Step 1')
        expect(screen.queryAllByText(nb.Step.stepHasError)).toHaveLength(0)

        await userEvent.type(document.querySelector('input'), 'foo')

        expect(screen.queryAllByText(nb.Step.stepHasError)).toHaveLength(0)

        await userEvent.click(nextButton())

        expect(output()).toHaveTextContent('Step 2')

        await userEvent.click(nextButton())

        expect(output()).toHaveTextContent('Step 3')
      })

      it('should remove error in menu after user enters required data using Field.Boolean', async () => {
        render(
          <Form.Handler>
            <Wizard.Container mode="loose" expandedInitially>
              <Wizard.Step title="Step 1">
                <Field.Boolean path="/foo" variant="checkbox" required />
                <output>Step 1</output>
                <Wizard.Buttons />
              </Wizard.Step>
              <Wizard.Step title="Step 2">
                <Field.Boolean path="/bar" variant="checkbox" required />
                <output>Step 2</output>
                <Wizard.Buttons />
              </Wizard.Step>
            </Wizard.Container>
          </Form.Handler>
        )

        const [firstStep, secondStep] = Array.from(
          document.querySelectorAll('.dnb-step-indicator__item')
        )

        expect(output()).toHaveTextContent('Step 1')

        // Try Step 2
        await userEvent.click(nextButton())

        expect(output()).toHaveTextContent('Step 1')

        expect(screen.queryAllByText(nb.Step.stepHasError)).toHaveLength(0)
        expect(
          firstStep.querySelector(
            '.dnb-step-indicator__item-content__status'
          )
        ).not.toBeInTheDocument()
        expect(
          document.querySelectorAll(
            '.dnb-step-indicator__item-content__status.dnb-form-status--error'
          )
        ).toHaveLength(0)

        // Go to Step 2
        await userEvent.click(secondStep.querySelector('.dnb-anchor'))

        expect(output()).toHaveTextContent('Step 2')

        fireEvent.submit(document.querySelector('form'))

        expect(screen.getAllByText(nb.Step.stepHasError)).toHaveLength(1)
        expect(
          firstStep.querySelector(
            '.dnb-step-indicator__item-content__status'
          )
        ).toHaveTextContent(nb.Step.stepHasError)
        expect(
          secondStep.querySelector(
            '.dnb-step-indicator__item-content__status'
          )
        ).not.toBeInTheDocument()

        await userEvent.click(screen.getByRole('checkbox'))

        expect(screen.getAllByText(nb.Step.stepHasError)).toHaveLength(1)
        expect(
          firstStep.querySelector(
            '.dnb-step-indicator__item-content__status'
          )
        ).toHaveTextContent(nb.Step.stepHasError)

        await userEvent.click(previousButton())

        expect(output()).toHaveTextContent('Step 1')

        await userEvent.click(screen.getByRole('checkbox'))

        expect(screen.queryAllByText(nb.Step.stepHasError)).toHaveLength(0)
      })

      it('should remove error in menu when visibility hides the field', async () => {
        render(
          <Form.Handler>
            <Wizard.Container>
              <Wizard.Step title="Step 1">
                <output>Step 1</output>
                <Form.Section
                  required // Ensure all fields in the section are required
                  path="/sectionPath"
                >
                  <Field.Boolean path="/isThisTrue" variant="buttons" />
                  <Form.Visibility pathFalse="/isThisTrue">
                    <Field.String path="/showMeWhenTrue" />
                  </Form.Visibility>
                  <Wizard.Buttons />
                </Form.Section>
              </Wizard.Step>

              <Wizard.Step title="Step 2">
                <output>Step 2</output>
                <Field.String path="/someField" />
              </Wizard.Step>
            </Wizard.Container>
          </Form.Handler>
        )

        expect(document.querySelector('.dnb-form-status')).toBeNull()

        await userEvent.click(screen.getByText('Neste'))

        expect(document.querySelectorAll('.dnb-form-status')).toHaveLength(
          1
        )
        expect(
          document.querySelector('.dnb-form-status')
        ).toHaveTextContent(nb.Field.errorRequired)

        await userEvent.click(screen.getByText('Nei'))

        expect(document.querySelector('.dnb-form-status')).toBeNull()

        await userEvent.click(screen.getByText('Neste'))

        expect(document.querySelectorAll('.dnb-form-status')).toHaveLength(
          1
        )
        expect(
          document.querySelector('.dnb-form-status')
        ).toHaveTextContent(nb.Field.errorRequired)

        await userEvent.click(screen.getByText('Ja'))

        expect(document.querySelector('.dnb-form-status')).toBeNull()

        expect(output()).toHaveTextContent('Step 1')

        await userEvent.click(screen.getByText('Neste'))

        expect(output()).toHaveTextContent('Step 2')
        expect(document.querySelector('.dnb-form-status')).toBeNull()
      })

      it('should not show error during back and forth navigation', async () => {
        const onStepChange = async () => {
          await wait(1)
        }

        render(
          <Form.Handler>
            <Wizard.Container
              onStepChange={onStepChange}
              expandedInitially
            >
              <Wizard.Step title="Step 1">
                <output>Step 1</output>
                <Wizard.Buttons />
              </Wizard.Step>

              <Wizard.Step title="Step 2">
                <output>Step 2</output>

                <Field.Boolean
                  path="/foo"
                  variant="buttons"
                  required // ensure to show error message
                />

                <Wizard.Buttons />
              </Wizard.Step>

              <Wizard.Step title="Step 3">
                <output>Step 3</output>
                <Wizard.Buttons />
              </Wizard.Step>
            </Wizard.Container>
          </Form.Handler>
        )

        expect(output()).toHaveTextContent('Step 1')
        expect(
          document.querySelector(
            '.dnb-step-indicator__item-content__status'
          )
        ).toBeNull()
        expect(document.querySelector('.dnb-form-status')).toBeNull()

        await userEvent.click(nextButton())

        expect(output()).toHaveTextContent('Step 2')
        expect(
          document.querySelector(
            '.dnb-step-indicator__item-content__status'
          )
        ).toBeNull()
        expect(document.querySelector('.dnb-form-status')).toBeNull()

        await userEvent.click(previousButton())

        expect(output()).toHaveTextContent('Step 1')
        expect(
          document.querySelector(
            '.dnb-step-indicator__item-content__status'
          )
        ).toBeNull()
        expect(document.querySelector('.dnb-form-status')).toBeNull()

        await userEvent.click(nextButton())

        expect(output()).toHaveTextContent('Step 2')
        expect(
          document.querySelector(
            '.dnb-step-indicator__item-content__status'
          )
        ).toBeNull()
        expect(document.querySelector('.dnb-form-status')).toBeNull()

        await userEvent.click(nextButton())

        expect(output()).toHaveTextContent('Step 2')
        expect(
          document.querySelector(
            '.dnb-step-indicator__item-content__status'
          )
        ).toBeNull()
        expect(document.querySelectorAll('.dnb-form-status')).toHaveLength(
          1
        )
        expect(
          document.querySelector('.dnb-form-status')
        ).toHaveTextContent(nb.Field.errorRequired)

        await userEvent.click(previousButton())

        expect(output()).toHaveTextContent('Step 1')
        expect(
          document.querySelector(
            '.dnb-step-indicator__item-content__status'
          )
        ).toHaveTextContent(nb.Step.stepHasError)
        expect(content().querySelector('.dnb-form-status')).toBeNull()

        await userEvent.click(nextButton())

        expect(output()).toHaveTextContent('Step 2')
        expect(
          document.querySelector(
            '.dnb-step-indicator__item-content__status'
          )
        ).toBeNull()
        expect(document.querySelectorAll('.dnb-form-status')).toHaveLength(
          1
        )
        expect(
          document.querySelector('.dnb-form-status')
        ).toHaveTextContent(nb.Field.errorRequired)
      })
    })

    it('should show an error beneath the trigger button when the step status has an error and the screen width is small', async () => {
      simulateSmallScreen()

      render(
        <Form.Handler>
          <Wizard.Container mode="loose">
            <Wizard.Step title="Step 1">
              <Field.String path="/foo" required />
              <output>Step 1</output>
              <Wizard.Buttons />
            </Wizard.Step>
            <Wizard.Step title="Step 2">
              <output>Step 2</output>
              <Wizard.Buttons />
            </Wizard.Step>
          </Wizard.Container>
        </Form.Handler>
      )

      expect(
        document.querySelectorAll('.dnb-step-indicator__item')
      ).toHaveLength(0)
      expect(output()).toHaveTextContent('Step 1')

      // Try submit while on Step 1
      fireEvent.submit(document.querySelector('form'))

      expect(output()).toHaveTextContent('Step 1')
      // Expect a single only from the input field
      expect(document.querySelectorAll('.dnb-form-status')).toHaveLength(1)
      expect(
        content().querySelector('.dnb-form-status')
      ).not.toHaveTextContent(nb.Step.stepHasError)

      // Open the drawer
      await expandStepIndicator()

      // Expect no errors in the step indicator list
      expect(document.querySelectorAll('.dnb-form-status')).toHaveLength(1)

      // Go to Step 2
      const [firstStep, secondStep] = Array.from(
        document.querySelectorAll('.dnb-step-indicator__item')
      )
      await userEvent.click(secondStep.querySelector('.dnb-anchor'))

      // Expect a single error on the first step
      expect(document.querySelectorAll('.dnb-form-status')).toHaveLength(1)
      expect(
        firstStep.querySelector('.dnb-form-status')
      ).toHaveTextContent(nb.Step.stepHasError)
    })
  })

  describe('prerenderFieldProps and filterData', () => {
    it('should keep field props in memory during step change', async () => {
      const filterDataHandler = vi.fn(({ props }) => {
        if (props['data-exclude-field']) {
          return false
        }

        return undefined
      })

      const onChange = vi.fn()

      let currentData = null
      let filteredData = null

      const MyForm = () => {
        const { data, filterData } = Form.useData('my-form')
        currentData = data
        filteredData = filterData(filterDataHandler)

        return (
          <Form.Handler
            id="my-form"
            defaultData={{
              fooStep1: 'has value',
              barStep1: 'has value',
              fooStep2: 'has value',
              barStep2: 'has value',
            }}
            onChange={onChange}
          >
            <Wizard.Container>
              <Wizard.Step title="Step 1">
                <Field.String path="/fooStep1" />
                <Field.String path="/barStep1" data-exclude-field />
                <Wizard.Buttons />
              </Wizard.Step>

              <Wizard.Step title="Step 2">
                <Field.String path="/fooStep2" />
                <Field.String path="/barStep2" data-exclude-field />
                <Wizard.Buttons />
              </Wizard.Step>

              <Wizard.Step title="Step 3">
                <Field.String path="/fooStep3" />
                <Field.String path="/barStep3" data-exclude-field />
                <Wizard.Buttons />
              </Wizard.Step>
            </Wizard.Container>
          </Form.Handler>
        )
      }

      render(<MyForm />)

      expect(filterDataHandler).toHaveBeenCalledTimes(6)

      expect(currentData).toEqual({
        barStep1: 'has value',
        fooStep1: 'has value',
        fooStep2: 'has value',
        barStep2: 'has value',
      })

      expect(filteredData).toEqual({
        fooStep1: 'has value',
        fooStep2: 'has value',
        fooStep3: undefined,
      })

      await userEvent.click(nextButton())

      expect(currentData).toEqual({
        barStep1: 'has value',
        fooStep1: 'has value',
        fooStep2: 'has value',
        barStep2: 'has value',
      })

      expect(filteredData).toEqual({
        fooStep1: 'has value',
        fooStep2: 'has value',
        fooStep3: undefined,
      })

      await wait(100)
      await userEvent.type(document.querySelector('input'), ' changed')

      expect(onChange).toHaveBeenCalledTimes(8)
      expect(onChange).toHaveBeenLastCalledWith(
        {
          barStep1: 'has value',
          barStep2: 'has value',
          barStep3: undefined,
          fooStep1: 'has value',
          fooStep2: 'has value changed',
          fooStep3: undefined,
        },
        expect.anything()
      )

      await userEvent.click(nextButton())

      expect(currentData).toEqual({
        barStep1: 'has value',
        fooStep1: 'has value',
        fooStep2: 'has value changed',
        barStep2: 'has value',
        fooStep3: undefined,
        barStep3: undefined,
      })

      expect(filteredData).toEqual({
        fooStep1: 'has value',
        fooStep2: 'has value changed',
        fooStep3: undefined,
      })

      await userEvent.click(previousButton())

      expect(currentData).toEqual({
        barStep1: 'has value',
        fooStep1: 'has value',
        fooStep2: 'has value changed',
        barStep2: 'has value',
        fooStep3: undefined,
        barStep3: undefined,
      })

      expect(filteredData).toEqual({
        fooStep1: 'has value',
        fooStep2: 'has value changed',
        fooStep3: undefined,
      })

      expect(filterDataHandler).toHaveBeenCalledTimes(54)
    })

    it('should set field props of all steps when "prerenderFieldProps" is set', () => {
      const filterDataHandler = vi.fn(({ props }) => {
        if (props['data-exclude-field']) {
          return false
        }

        return undefined
      })

      let currentData = null
      let filteredData = null

      const MyWizard = () => {
        const { data, filterData } = Form.useData()
        currentData = data
        filteredData = filterData(filterDataHandler)

        return (
          <Wizard.Container initialActiveIndex={2}>
            <Wizard.Step title="Step 1">
              <Field.String path="/fooStep1" />
              <Field.String path="/barStep1" data-exclude-field />
              <Wizard.Buttons />
            </Wizard.Step>

            <Wizard.Step title="Step 2">
              <Field.String path="/fooStep2" />
              <Field.String path="/barStep2" data-exclude-field />
              <Wizard.Buttons />
            </Wizard.Step>

            <Wizard.Step title="Step 3">
              <Field.String path="/fooStep3" />
              <Field.String
                path="/barStep3"
                // excludeFromFilterData
                data-exclude-field
              />
              <Wizard.Buttons />
            </Wizard.Step>
          </Wizard.Container>
        )
      }

      render(
        <Form.Handler
          defaultData={{
            fooStep2: 'has value',
            barStep2: 'has value',
            fooStep3: 'has value',
            barStep3: 'has value',
          }}
        >
          <MyWizard />
        </Form.Handler>
      )

      expect(currentData).toEqual({
        barStep1: undefined,
        fooStep1: undefined,
        barStep2: 'has value',
        fooStep2: 'has value',
        barStep3: 'has value',
        fooStep3: 'has value',
      })

      expect(filteredData).toEqual({
        fooStep1: undefined,
        fooStep2: 'has value',
        fooStep3: 'has value',
      })
    })

    it('should put prerendered fields (Step 1) in the portal inside a hidden iframe', async () => {
      const addedNodes = []
      const removedNodes = []

      const observer = new MutationObserver((mutationsList) => {
        for (const mutation of mutationsList) {
          if (mutation.type === 'childList') {
            if (mutation.removedNodes?.length) {
              removedNodes.push(mutation.removedNodes)
            }
            if (mutation.addedNodes?.length) {
              addedNodes.push(mutation.addedNodes)
            }
          }
        }
      })

      observer.observe(document.body, {
        childList: true,
      })

      render(
        <Form.Handler>
          <Wizard.Container initialActiveIndex={1}>
            <Wizard.Step title="Step 1">
              <Field.String path="/fooStep1" />
              <Field.String path="/barStep1" />
              <Wizard.Buttons />
            </Wizard.Step>

            <Wizard.Step title="Step 2">
              <Field.String path="/fooStep2" />
              <Field.String path="/barStep2" />
              <Wizard.Buttons />
            </Wizard.Step>
          </Wizard.Container>
        </Form.Handler>
      )

      expect(document.querySelector('iframe').innerHTML).toBe('')

      await wait(1)

      observer.disconnect()

      expect(addedNodes).toHaveLength(2)
      expect(addedNodes[0]).toHaveLength(1)
      expect(addedNodes[0][0]).toBe(document.body.querySelector('div'))
      expect(addedNodes[1]).toHaveLength(1)
      expect(addedNodes[1][0].tagName).toBe('IFRAME')

      const iframe = addedNodes[1][0]
      expect(iframe).toHaveAttribute('hidden', '')
      expect(iframe).toHaveAttribute('title', 'Wizard Prerender')
      expect(iframe).toHaveTextContent('')
      expect(iframe.innerHTML).toBe('')

      expect(removedNodes).toHaveLength(0)
    })

    it('should hydrate server-rendered markup and prerender the other steps afterwards', () => {
      const element = (
        <Form.Handler id="hydrate-wizard">
          <Wizard.Container>
            <Wizard.Step title="Step 1">
              <Field.String path="/fooStep1" />
              <Wizard.Buttons />
            </Wizard.Step>

            <Wizard.Step title="Step 2">
              <Field.String path="/fooStep2" />
              <Wizard.Buttons />
            </Wizard.Step>
          </Wizard.Container>
        </Form.Handler>
      )

      const originalDocument = globalThis.document
      let html: string

      try {
        delete globalThis.document
        html = renderToString(element)
      } finally {
        globalThis.document = originalDocument
      }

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
        document.body.querySelector(
          ':scope > iframe[title="Wizard Prerender"]'
        )
      ).toBeInTheDocument()
      expect(Object.keys(Form.getData('hydrate-wizard').data)).toEqual([
        'fooStep1',
        'fooStep2',
      ])

      act(() => root.unmount())
    })

    it('should prerender the other steps in the first commit of a client render', () => {
      let keysOnMount: Array<string>

      const MountSpy = () => {
        useEffect(() => {
          keysOnMount = Object.keys(
            Form.getData('first-commit-wizard').data
          )
        }, [])

        return null
      }

      render(
        <Form.Handler id="first-commit-wizard">
          <Wizard.Container>
            <Wizard.Step title="Step 1">
              <Field.String path="/fooStep1" />
              <Wizard.Buttons />
            </Wizard.Step>

            <Wizard.Step title="Step 2">
              <Field.String path="/fooStep2" />
              <Wizard.Buttons />
            </Wizard.Step>
          </Wizard.Container>

          <MountSpy />
        </Form.Handler>
      )

      expect(keysOnMount).toEqual(['fooStep1', 'fooStep2'])
    })
  })

  describe('defaultValue', () => {
    it('should set defaultValue of a Field.* only once between step changes', async () => {
      const onChange = vi.fn()
      const onStepChange = vi.fn()

      render(
        <Form.Handler onChange={onChange}>
          <Wizard.Container onStepChange={onStepChange}>
            <Wizard.Step>
              <Field.String path="/foo" defaultValue="123" />
              <Wizard.Buttons />
            </Wizard.Step>

            <Wizard.Step>
              <Wizard.Buttons />
            </Wizard.Step>
          </Wizard.Container>
        </Form.Handler>
      )

      const input = () => {
        const element = content()?.querySelector('input')
        if (!element) {
          throw new Error('Active wizard input not found')
        }
        return element as HTMLInputElement
      }

      expect(input()).toHaveValue('123')

      await userEvent.type(input(), '4')

      expect(input()).toHaveValue('1234')

      await userEvent.click(nextButton())

      expect(onStepChange).toHaveBeenLastCalledWith(
        1,
        'next',
        expect.anything()
      )

      await userEvent.click(previousButton())

      expect(onStepChange).toHaveBeenLastCalledWith(
        0,
        'previous',
        expect.anything()
      )

      expect(input()).toHaveValue('1234')
    })

    it('should remember an entered value between step changes', async () => {
      const log = spyOnEufemiaWarn()

      const onChange = vi.fn()
      const onStepChange = vi.fn()

      render(
        <Form.Handler onChange={onChange}>
          <Wizard.Container onStepChange={onStepChange}>
            <Wizard.Step>
              <Iterate.Array path="/items" defaultValue={[null]}>
                <Field.String itemPath="/" />
              </Iterate.Array>

              <Wizard.Buttons />
            </Wizard.Step>

            <Wizard.Step>
              <Iterate.Array path="/items">
                <Field.String itemPath="/" />
              </Iterate.Array>

              <Wizard.Buttons />
            </Wizard.Step>
          </Wizard.Container>
        </Form.Handler>
      )

      const input = () => {
        const element = content()?.querySelector('input')
        if (!element) {
          throw new Error('Active wizard input not found')
        }
        return element as HTMLInputElement
      }

      expect(input()).toHaveValue('')

      await userEvent.type(input(), '123')

      expect(input()).toHaveValue('123')

      await userEvent.click(nextButton())
      expect(onStepChange).toHaveBeenLastCalledWith(
        1,
        'next',
        expect.anything()
      )
      expect(input()).toHaveValue('123')

      await waitFor(async () => {
        await userEvent.type(input(), '4')
        expect(input()).toHaveValue('1234')
      })

      await userEvent.click(previousButton())
      expect(onStepChange).toHaveBeenLastCalledWith(
        0,
        'previous',
        expect.anything()
      )
      await waitFor(() => {
        expect(input()).toHaveValue('1234')
      })

      log.mockRestore()
    })

    it('should set defaultValue of Iterate.Array only once between step changes', async () => {
      const onChange = vi.fn()
      const onStepChange = vi.fn()

      render(
        <Form.Handler onChange={onChange}>
          <Wizard.Container onStepChange={onStepChange}>
            <Wizard.Step>
              <Iterate.Array path="/items" defaultValue={[null]}>
                <Field.String itemPath="/" defaultValue="123" />
              </Iterate.Array>

              <Iterate.PushButton pushValue={null} path="/items" />

              <Wizard.Buttons />
            </Wizard.Step>

            <Wizard.Step>
              <Wizard.Buttons />
            </Wizard.Step>
          </Wizard.Container>
        </Form.Handler>
      )

      const input = () => {
        const element = content()?.querySelector('input')
        if (!element) {
          throw new Error('Active wizard input not found')
        }
        return element as HTMLInputElement
      }

      expect(document.querySelectorAll('input')).toHaveLength(1)
      expect(input()).toHaveValue('123')

      await userEvent.type(input(), '4')

      expect(input()).toHaveValue('1234')

      const pushButton = document.querySelector(
        '.dnb-forms-iterate-push-button'
      )
      await userEvent.click(pushButton)

      expect(document.querySelectorAll('input')).toHaveLength(2)

      await userEvent.click(nextButton())

      expect(onStepChange).toHaveBeenLastCalledWith(
        1,
        'next',
        expect.anything()
      )

      await userEvent.click(previousButton())

      expect(document.querySelectorAll('input')).toHaveLength(2)
      expect(onStepChange).toHaveBeenLastCalledWith(
        0,
        'previous',
        expect.anything()
      )
      expect(input()).toHaveValue('1234')
    })
  })

  it('should call onSubmitRequest on step change', async () => {
    let receivedErrors = null

    const onSubmitRequest: OnSubmitRequest = vi.fn(({ getErrors }) => {
      receivedErrors = getErrors()
    })

    render(
      <Form.Handler onSubmitRequest={onSubmitRequest}>
        <Wizard.Container mode="loose">
          <Wizard.Step title="Step 1">
            <Form.Card>
              <Field.String path="/bar" label="Bar" required />
            </Form.Card>
            <Wizard.Buttons />
          </Wizard.Step>

          <Wizard.Step title="Step 2">
            <Wizard.Buttons />
          </Wizard.Step>
        </Wizard.Container>
      </Form.Handler>
    )

    await userEvent.click(nextButton())

    expect(onSubmitRequest).toHaveBeenCalledTimes(1)
    expect(onSubmitRequest).toHaveBeenLastCalledWith(
      expect.objectContaining({
        getErrors: expect.any(Function),
      })
    )
    expect(receivedErrors).toEqual([
      {
        path: '/bar',
        value: undefined,
        displayValue: undefined,
        label: 'Bar',
        props: expect.objectContaining({
          label: 'Bar',
        }),
        data: {
          bar: undefined,
        },
        error: new Error(nb.Field.errorRequired),
      },
    ])
  })

  describe('keepInDOM', () => {
    it('should keep all non-active steps in the DOM when keepInDOM is true', async () => {
      render(
        <Wizard.Container keepInDOM>
          <Wizard.Step>Active Content</Wizard.Step>
          <Wizard.Step>keepInDOM Content</Wizard.Step>
          <Wizard.Step>keepInDOM Content</Wizard.Step>
        </Wizard.Container>
      )

      const [step1, step2, step3] = Array.from(
        document.querySelectorAll('.dnb-forms-step')
      )

      expect(step1).toHaveTextContent('Active Content')
      expect(step1.parentElement).not.toHaveAttribute('hidden')

      expect(step2).toHaveTextContent('keepInDOM Content')
      expect(step2.parentElement).toHaveAttribute('hidden')

      expect(step3).toHaveTextContent('keepInDOM Content')
      expect(step3.parentElement).toHaveAttribute('hidden')
    })
  })

  describe('step context render routine', () => {
    it('should hide the visibility content when the condition is met', async () => {
      render(
        <Form.Handler>
          <Wizard.Container mode="loose">
            <Wizard.Step title="Step 1">
              <output>Step 1</output>
              <Form.Section
                required // Ensure all fields in the section are required
                path="/sectionPath"
              >
                <Field.Boolean path="/isThisTrue" variant="buttons" />
                <Form.Visibility pathFalse="/isThisTrue">
                  <Field.String path="/showMeWhenTrue" />
                </Form.Visibility>
                <Wizard.Buttons />
              </Form.Section>
            </Wizard.Step>

            <Wizard.Step title="Step 2">
              <output>Step 2</output>
              <Field.String path="/someField" />
            </Wizard.Step>
          </Wizard.Container>
        </Form.Handler>
      )

      expect(document.querySelector('.dnb-form-status')).toBeNull()

      await userEvent.click(screen.getByText('Neste'))

      expect(document.querySelectorAll('.dnb-form-status')).toHaveLength(1)
      expect(document.querySelector('.dnb-form-status')).toHaveTextContent(
        nb.Field.errorRequired
      )

      await userEvent.click(screen.getByText('Nei'))

      expect(document.querySelector('.dnb-form-status')).toBeNull()

      await userEvent.click(screen.getByText('Neste'))

      expect(document.querySelectorAll('.dnb-form-status')).toHaveLength(1)
      expect(document.querySelector('.dnb-form-status')).toHaveTextContent(
        nb.Field.errorRequired
      )

      await userEvent.click(screen.getByText('Ja'))

      expect(document.querySelector('.dnb-form-status')).toBeNull()

      expect(output()).toHaveTextContent('Step 1')

      await userEvent.click(screen.getByText('Neste'))

      expect(output()).toHaveTextContent('Step 2')
      expect(document.querySelector('.dnb-form-status')).toBeNull()
    })

    it('should hide the visibility content when the condition is met using a schema', async () => {
      render(
        <Form.Handler
          schema={{
            type: 'object',
            required: ['sectionPath'],
            properties: {
              sectionPath: {
                type: 'object',
                additionalProperties: false,
                required: ['isThisTrue'],
                properties: {
                  isThisTrue: {
                    type: 'boolean',
                  },
                  showMeWhenTrue: {
                    type: 'string',
                  },
                },
                if: {
                  properties: {
                    isThisTrue: {
                      const: false,
                    },
                  },
                },
                then: {
                  required: ['showMeWhenTrue'],
                },
              },
            },
          }}
          ajvInstance={makeAjvInstance()}
        >
          <Wizard.Container expandedInitially>
            <Wizard.Step title="Step 1">
              <output>Step 1</output>
              <Form.Section path="/sectionPath">
                <Field.Boolean path="/isThisTrue" variant="buttons" />
                <Form.Visibility pathFalse="/isThisTrue">
                  <Field.String path="/showMeWhenTrue" />
                </Form.Visibility>
                <Wizard.Buttons />
              </Form.Section>
            </Wizard.Step>

            <Wizard.Step title="Step 2">
              <output>Step 2</output>
              <Field.String path="/someField" />
            </Wizard.Step>
          </Wizard.Container>
        </Form.Handler>
      )

      expect(document.querySelector('.dnb-form-status')).toBeNull()

      await userEvent.click(screen.getByText('Neste'))

      expect(document.querySelectorAll('.dnb-form-status')).toHaveLength(1)
      expect(document.querySelector('.dnb-form-status')).toHaveTextContent(
        nb.Field.errorRequired
      )

      await userEvent.click(screen.getByText('Nei'))

      expect(document.querySelector('.dnb-form-status')).toBeNull()

      await userEvent.click(screen.getByText('Neste'))

      expect(document.querySelectorAll('.dnb-form-status')).toHaveLength(1)
      expect(document.querySelector('.dnb-form-status')).toHaveTextContent(
        nb.Field.errorRequired
      )

      await userEvent.click(screen.getByText('Ja'))

      expect(document.querySelector('.dnb-form-status')).toBeNull()

      expect(output()).toHaveTextContent('Step 1')

      await userEvent.click(screen.getByText('Neste'))

      expect(output()).toHaveTextContent('Step 2')
      expect(document.querySelector('.dnb-form-status')).toBeNull()
    })
  })

  it('should render the Wizard container in an expanded state when "expandedInitially" is set', () => {
    render(
      <>
        <Wizard.Container expandedInitially>
          <Wizard.Step title="Step 1">
            <Wizard.NextButton />
          </Wizard.Step>
          <Wizard.Step title="Step 2">
            <Wizard.PreviousButton />
          </Wizard.Step>
        </Wizard.Container>
      </>
    )
    expect(
      document.querySelector('button.dnb-step-indicator__trigger__button')
    ).toHaveClass('dnb-step-indicator__trigger__button--expanded')

    expect(
      document.querySelectorAll('li.dnb-step-indicator__item')
    ).toHaveLength(2)
  })
})
