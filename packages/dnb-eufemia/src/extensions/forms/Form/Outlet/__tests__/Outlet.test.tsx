import { fireEvent, render, waitFor } from '@testing-library/react'
import { Form, Field, Tools, Value } from '../../..'
import { Flex } from '../../../../../components'
import type { ComponentMarkers } from '../../../../../shared/helpers/withComponentMarkers'

describe('Form.Outlet', () => {
  it('should have constant of _supportsSpacingProps="children"', () => {
    expect((Form.Outlet as ComponentMarkers)._supportsSpacingProps).toBe(
      'children'
    )
  })

  it('should stay empty while no matching Form.Handler exists', () => {
    render(
      <Form.Outlet formHandlerId="missing-handler-id">
        <Field.String path="/name" />
      </Form.Outlet>
    )

    expect(document.querySelector('input.dnb-input__input')).toBeNull()
  })

  it('should connect when rendered before Form.Handler in the same tree', async () => {
    const formId = 'outlet-before-handler'

    render(
      <>
        <Form.Outlet formHandlerId={formId}>
          <Field.String path="/name" />
        </Form.Outlet>
        <Form.Handler id={formId} data={{ name: 'Nora' }}>
          {null}
        </Form.Handler>
      </>
    )

    await waitFor(() => {
      expect(
        (
          document.querySelector(
            'input.dnb-input__input'
          ) as HTMLInputElement
        )?.value
      ).toBe('Nora')
    })
  })

  it('should connect and submit when Form.Handler mounts later', async () => {
    const formId = 'outlet-before-later-handler'
    const onSubmit = vi.fn()

    const renderTree = (showHandler: boolean) => (
      <>
        <Form.Outlet formHandlerId={formId}>
          <Field.String path="/name" />
          <Form.SubmitButton>Submit from outlet</Form.SubmitButton>
        </Form.Outlet>
        {showHandler && (
          <Form.Handler
            id={formId}
            data={{ name: 'Nora' }}
            onSubmit={onSubmit}
          >
            {null}
          </Form.Handler>
        )}
      </>
    )

    const { rerender } = render(renderTree(false))

    expect(document.querySelector('input.dnb-input__input')).toBeNull()

    rerender(renderTree(true))

    const input = await waitFor(() => {
      const element = document.querySelector(
        'input.dnb-input__input'
      ) as HTMLInputElement

      expect(element?.value).toBe('Nora')

      return element
    })

    fireEvent.change(input, { target: { value: 'Ada' } })

    const outletForm = input.closest('form')
    fireEvent.submit(outletForm)

    await waitFor(() => {
      expect(onSubmit).toHaveBeenCalledWith(
        { name: 'Ada' },
        expect.anything()
      )
    })
  })

  it('should connect nested fields to linked Form.Handler by formHandlerId', async () => {
    const formId = 'linked-handler-id'

    const { rerender } = render(
      <>
        <Form.Handler id={formId} data={{ name: 'Nora' }}>
          {null}
        </Form.Handler>
        <Form.Outlet formHandlerId={formId}>
          <Field.String path="/name" />
        </Form.Outlet>
      </>
    )

    const input = document.querySelector(
      'input.dnb-input__input'
    ) as HTMLInputElement

    expect(input.value).toBe('Nora')

    rerender(
      <>
        <Form.Handler id={formId} data={{ name: 'Ada' }}>
          {null}
        </Form.Handler>
        <Form.Outlet formHandlerId={formId}>
          <Field.String path="/name" />
        </Form.Outlet>
      </>
    )

    await waitFor(() => {
      expect(input.value).toBe('Ada')
    })
  })

  it('should render a form element when used outside Form.Handler', async () => {
    const formId = 'linked-handler-outside'

    const { container } = render(
      <>
        <Form.Handler id={formId} data={{ name: 'Nora' }}>
          {null}
        </Form.Handler>
        <Form.Outlet formHandlerId={formId}>
          <Field.String path="/name" />
        </Form.Outlet>
      </>
    )

    await waitFor(() => {
      const forms = container.querySelectorAll('form.dnb-forms-form')

      expect(forms).toHaveLength(2)
    })
  })

  it('should create a nested CSS layout inside the external form root', async () => {
    const formId = 'linked-handler-flex-layout'

    render(
      <>
        <Form.Handler id={formId} data={{ name: 'Nora' }}>
          {null}
        </Form.Handler>
        <Flex.Vertical layoutEngine="css" gap="medium">
          <Form.Outlet formHandlerId={formId}>
            <Flex.Item>First</Flex.Item>
            <Flex.Item>Second</Flex.Item>
          </Form.Outlet>
        </Flex.Vertical>
      </>
    )

    const outletForm = Array.from(
      document.querySelectorAll('form.dnb-forms-form')
    ).find((form) => form.closest('.dnb-flex-container--css-gap'))

    const nested = await waitFor(() => {
      const element = outletForm.querySelector(
        ':scope > .dnb-flex-container--css-gap'
      )
      expect(element).toBeInTheDocument()
      return element
    })

    expect(nested).toHaveClass('dnb-flex-container--spacing-medium')
    expect(nested.children).toHaveLength(2)
  })

  it('should not render an extra form element when used inside Form.Handler', async () => {
    const formId = 'linked-handler-inside'

    const { container } = render(
      <Form.Handler id={formId} data={{ name: 'Nora' }}>
        <Form.Outlet formHandlerId={formId}>
          <Field.String path="/name" />
        </Form.Outlet>
      </Form.Handler>
    )

    await waitFor(() => {
      const forms = container.querySelectorAll('form.dnb-forms-form')

      expect(forms).toHaveLength(1)
    })
  })

  it('should render a local form and submit linked handler when inside a different handler context', async () => {
    const linkedFormId = 'linked-handler-context-1'
    const outerFormId = 'outer-handler-context-1'
    const onSubmitLinked = vi.fn()
    const onSubmitOuter = vi.fn()

    const { container } = render(
      <>
        <Form.Handler
          id={outerFormId}
          data={{ outer: 'value' }}
          onSubmit={onSubmitOuter}
        >
          <Field.String path="/outer" />
        </Form.Handler>

        <Form.Handler
          id={linkedFormId}
          data={{ name: 'Nora' }}
          onSubmit={onSubmitLinked}
        >
          {null}
        </Form.Handler>

        <Form.Outlet formHandlerId={linkedFormId}>
          <Field.String path="/name" />
          <Form.SubmitButton>Submit from outlet</Form.SubmitButton>
        </Form.Outlet>
      </>
    )

    const forms = container.querySelectorAll('form.dnb-forms-form')
    expect(forms).toHaveLength(3)

    const outletForm = forms[2]
    fireEvent.submit(outletForm)

    await waitFor(() => {
      expect(onSubmitLinked).toHaveBeenCalledWith(
        { name: 'Nora' },
        expect.anything()
      )
    })

    expect(onSubmitOuter).not.toHaveBeenCalled()
  })

  it('should submit when clicking submit buttons in both Form.Handler and external Form.Outlet', () => {
    const formId = 'linked-submit-handler'
    const onSubmit = vi.fn()

    const { container } = render(
      <>
        <Form.Handler
          id={formId}
          data={{ name: 'Nora' }}
          onSubmit={onSubmit}
        >
          <Form.SubmitButton>Submit from handler</Form.SubmitButton>
        </Form.Handler>

        <Form.Outlet formHandlerId={formId}>
          <Form.SubmitButton>Submit from outlet</Form.SubmitButton>
        </Form.Outlet>
      </>
    )

    const buttons = container.querySelectorAll(
      'button.dnb-forms-submit-button'
    ) as NodeListOf<HTMLButtonElement>

    expect(buttons).toHaveLength(2)

    fireEvent.click(buttons[0])
    expect(onSubmit).toHaveBeenCalledTimes(1)

    fireEvent.click(buttons[1])
    expect(onSubmit).toHaveBeenCalledTimes(2)
  })

  it('should show outlet field validation when submitting from external Form.Outlet', async () => {
    const formId = 'linked-submit-validation'
    const onSubmit = vi.fn()

    const { container } = render(
      <>
        <Form.Handler id={formId} onSubmit={onSubmit}>
          {null}
        </Form.Handler>

        <Form.Outlet formHandlerId={formId}>
          <Field.Name.First path="/firstName" required />
          <Form.SubmitButton>Submit from outlet</Form.SubmitButton>
        </Form.Outlet>
      </>
    )

    const outletButton = container.querySelectorAll(
      'button.dnb-forms-submit-button'
    )[0] as HTMLButtonElement

    fireEvent.click(outletButton)

    expect(onSubmit).not.toHaveBeenCalled()

    await waitFor(() => {
      expect(document.querySelector('[role="alert"]')).toBeInTheDocument()
    })
  })

  it('should show required errors in outlet section when submitting from outlet submit button', async () => {
    const formId = 'linked-submit-section-validation'

    const { container } = render(
      <>
        <Form.Handler id={formId} required>
          <Form.SubmitButton>Submit from handler</Form.SubmitButton>
        </Form.Handler>

        <Form.Outlet formHandlerId={formId}>
          <Form.Section path="/mySection">
            <Field.Composition width="large">
              <Field.Name.First path="/firstName" required />
              <Field.Name.Last path="/lastName" required />
            </Field.Composition>
            <Form.SubmitButton>Submit from outlet</Form.SubmitButton>
          </Form.Section>
        </Form.Outlet>
      </>
    )

    const forms = container.querySelectorAll('form.dnb-forms-form')
    const outletForm = forms[1]
    const outletButton = outletForm.querySelector(
      'button.dnb-forms-submit-button'
    ) as HTMLButtonElement

    fireEvent.click(outletButton)

    await waitFor(() => {
      expect(
        outletForm.querySelector('[role="alert"]')
      ).toBeInTheDocument()
    })
  })

  it('should pass outlet field data to handler onSubmit', async () => {
    const formId = 'linked-submit-data-flow'
    const onSubmit = vi.fn()

    const { container } = render(
      <>
        <Form.Handler id={formId} onSubmit={onSubmit}>
          {null}
        </Form.Handler>

        <Form.Outlet formHandlerId={formId}>
          <Field.String path="/name" value="Nora" />
          <Form.SubmitButton />
        </Form.Outlet>
      </>
    )

    const form = container.querySelectorAll('form.dnb-forms-form')[1]
    fireEvent.submit(form)

    await waitFor(() => {
      expect(onSubmit).toHaveBeenCalledWith(
        { name: 'Nora' },
        expect.anything()
      )
    })
  })

  it('should make Form.Section work inside linked context', async () => {
    const formId = 'linked-section-handler'

    render(
      <>
        <Form.Handler id={formId} data={{ profile: { firstName: 'Kai' } }}>
          {null}
        </Form.Handler>
        <Form.Outlet formHandlerId={formId}>
          <Form.Section path="/profile">
            <Field.String path="/firstName" />
          </Form.Section>
        </Form.Outlet>
      </>
    )

    await waitFor(() => {
      const input = document.querySelector(
        'input.dnb-input__input'
      ) as HTMLInputElement

      expect(input.value).toBe('Kai')
    })
  })

  it('should re-render consumers inside the outlet when typing in an outlet field', async () => {
    const formId = 'linked-live-updates'

    render(
      <>
        <Form.Handler id={formId} data={{ name: 'Nora' }}>
          {null}
        </Form.Handler>
        <Form.Outlet formHandlerId={formId}>
          <Field.String path="/name" />
          <Value.String path="/name" />
          <Tools.Log />
        </Form.Outlet>
      </>
    )

    const input = document.querySelector(
      'input.dnb-input__input'
    ) as HTMLInputElement
    const valueElement = document.querySelector(
      '.dnb-forms-value-block__content'
    ) as HTMLElement
    const log = document.querySelector('output pre') as HTMLElement

    expect(input.value).toBe('Nora')
    expect(valueElement.textContent).toContain('Nora')
    expect(log.textContent).toContain('"name": "Nora"')

    fireEvent.change(input, { target: { value: 'Ada' } })

    await waitFor(() => {
      expect(input.value).toBe('Ada')
      expect(valueElement.textContent).toContain('Ada')
      expect(log.textContent).toContain('"name": "Ada"')
    })
  })
})
