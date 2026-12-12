import { fireEvent, render, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { JSONSchema } from '../../'
import { Field, Form, Tools } from '../../'
import { makeAjvInstance } from '../../ajv'

describe('Tools.Errors', () => {
  it('should render empty log when no errors are present', () => {
    const data = {
      fieldErrors: {},
      formErrors: {},
    }

    render(
      <Form.Handler>
        <Tools.Errors />
      </Form.Handler>
    )

    const element = document.querySelector('output')
    expect(element.textContent).toBe(JSON.stringify(data, null, 2) + ' ')
  })

  it('should render field errors', async () => {
    const error = new Error('Field error message')

    const { rerender } = render(
      <Form.Handler>
        <Field.String path="/foo" error={error} />
        <Tools.Errors />
      </Form.Handler>
    )

    const element = document.querySelector('output')
    expect(element.textContent).toBe(
      JSON.stringify(
        {
          fieldErrors: {
            '/foo': 'Field error message',
          },
          formErrors: {},
        },
        null,
        2
      ) + ' '
    )

    rerender(
      <Form.Handler>
        <Field.String path="/foo" error={undefined} />
        <Tools.Errors />
      </Form.Handler>
    )

    await waitFor(() => {
      expect(element.textContent).toBe(
        JSON.stringify(
          {
            fieldErrors: {},
            formErrors: {},
          },
          null,
          2
        ) + ' '
      )
    })
  })

  it('should omit field errors after a conditional field unmounts', async () => {
    render(
      <Form.Handler defaultData={{ showField: true }}>
        <Field.Boolean
          path="/showField"
          label="Show field"
          variant="checkbox"
        />
        <Form.Visibility pathTrue="/showField">
          <Field.String path="/foo" required />
        </Form.Visibility>
        <Tools.Errors />
      </Form.Handler>
    )

    const element = document.querySelector('output')
    expect(element.textContent).toContain('"/foo"')

    await userEvent.click(document.querySelector('input'))

    await waitFor(() => {
      expect(element.textContent).toBe(
        JSON.stringify(
          {
            fieldErrors: {},
            formErrors: {},
          },
          null,
          2
        ) + ' '
      )
    })

    await userEvent.click(document.querySelector('input'))

    await waitFor(() => {
      expect(element.textContent).toContain('"/foo"')
    })
  })

  it('should render form errors', async () => {
    const schema1: JSONSchema = {
      type: 'object',
      properties: {
        foo: { type: 'string' },
      },
      required: ['foo'],
    }

    const ajv = makeAjvInstance()

    const { rerender } = render(
      <Form.Handler schema={schema1} ajvInstance={ajv}>
        <Field.String path="/foo" />
        <Tools.Errors />
      </Form.Handler>
    )

    const element = document.querySelector('output')
    expect(element.textContent).toBe(
      JSON.stringify(
        {
          fieldErrors: {
            '/foo': 'Dette feltet må fylles ut.',
          },
          formErrors: {
            '/foo': 'Dette feltet må fylles ut.',
          },
        },
        null,
        2
      ) + ' '
    )

    const schema2: JSONSchema = {
      type: 'object',
      properties: {
        foo: { type: 'string' },
      },
      required: [],
    }

    rerender(
      <Form.Handler schema={schema2} ajvInstance={ajv}>
        <Field.String path="/foo" />
        <Tools.Errors />
      </Form.Handler>
    )

    await waitFor(() => {
      expect(element.textContent).toBe(
        JSON.stringify(
          {
            fieldErrors: {},
            formErrors: {},
          },
          null,
          2
        ) + ' '
      )
    })
  })

  it('should render Isolation required', async () => {
    render(
      <Form.Handler>
        <Tools.Errors />
        <Form.Isolation preventUncommittedChanges resetDataAfterCommit>
          <Field.String path="/foo" />
          <Form.Isolation.CommitButton />
        </Form.Isolation>
      </Form.Handler>
    )

    const input = document.querySelector('input')
    const commitButton = document.querySelector(
      '.dnb-forms-isolate__commit-button'
    )
    const form = document.querySelector('form')

    await userEvent.type(input, 'bar')
    fireEvent.submit(form)

    const element = document.querySelector('output')
    expect(element.textContent).toContain('/internal/isolation-container/')
    expect(element.textContent).toContain('Form.Isolation')
    expect(element.textContent).toContain('"formErrors": {}')

    await userEvent.click(commitButton)
    // After commit, the errors should be cleared (forceUpdate schedules async)
    await waitFor(() =>
      expect(element.textContent).toBe(
        JSON.stringify(
          {
            fieldErrors: {},
            formErrors: {},
          },
          null,
          2
        ) + ' '
      )
    )
  })
})
