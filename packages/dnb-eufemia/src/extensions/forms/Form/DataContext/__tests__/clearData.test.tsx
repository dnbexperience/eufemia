import { StrictMode, act } from 'react'
import { render, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { DataContext, Field, Form, Iterate } from '../../..'

describe('Form.clearData', () => {
  it('should not throw when clearing an id that has never been mounted', () => {
    expect(() => {
      act(() => Form.clearData('never-mounted-id'))
    }).not.toThrow()
  })

  it('should clear a form with an id', () => {
    render(
      <Form.Handler id="unique-id" data={{ myString: 'my string' }}>
        <Field.String path="/myString" />
      </Form.Handler>
    )

    expect(document.querySelector('input')).toHaveValue('my string')

    act(() => Form.clearData('unique-id'))

    expect(document.querySelector('input')).toHaveValue('')
  })

  it('should not show an error when clearing a form in StrictMode', async () => {
    render(
      <StrictMode>
        <Form.Handler id="unique-id">
          <Field.String path="/myString" required />
        </Form.Handler>
        <button onClick={() => Form.clearData('unique-id')} />
      </StrictMode>
    )

    const input = document.querySelector('input')
    await userEvent.type(input, 'my string')
    expect(input).toHaveValue('my string')
    expect(document.querySelector('.dnb-form-status')).toBeNull()

    const button = document.querySelector('button')
    await userEvent.click(button)

    expect(input).toHaveValue('')
    expect(document.querySelector('.dnb-form-status')).toBeNull()
  })

  it('should use emptyData when clearing a form with an id', () => {
    const onSubmit = vi.fn()

    render(
      <DataContext.Provider
        id="unique-id"
        defaultData={{ myString: 'my string', list: ['a', 'b'] }}
        emptyData={{ myString: 'empty', list: ['x'] }}
        onSubmit={onSubmit}
      >
        <Field.String path="/myString" />
        <Iterate.Array path="/list">
          <Field.String itemPath="/" className="list-item" />
        </Iterate.Array>
        <Form.SubmitButton />
      </DataContext.Provider>
    )

    act(() => Form.clearData('unique-id'))

    expect(document.querySelector('input')).toHaveValue('empty')
    expect(document.querySelectorAll('.list-item input')).toHaveLength(1)

    act(() => {
      document.querySelector('button').click()
    })

    expect(onSubmit).toHaveBeenCalledWith(
      { myString: 'empty', list: ['x'] },
      expect.anything()
    )
  })

  it.each([
    ['with', 'session-storage-form'],
    ['without', undefined],
  ])(
    'should store the emptyData in session storage when clearing a form %s an id',
    async (variant, id) => {
      const sessionStorageId = `clear-data-${variant}-id`
      window.sessionStorage.removeItem(sessionStorageId)
      let clearData: () => void

      render(
        <DataContext.Provider
          id={id}
          sessionStorageId={sessionStorageId}
          emptyData={{ myString: 'empty' }}
        >
          <Field.String path="/myString" />
          <DataContext.Context.Consumer>
            {(context) => {
              clearData = context.clearData
              return null
            }}
          </DataContext.Context.Consumer>
        </DataContext.Provider>
      )

      await userEvent.type(document.querySelector('input'), 'typed')
      await waitFor(() => {
        expect(window.sessionStorage.getItem(sessionStorageId)).toBe(
          JSON.stringify({ myString: 'typed' })
        )
      })

      act(() => clearData())

      await waitFor(() => {
        expect(window.sessionStorage.getItem(sessionStorageId)).toBe(
          JSON.stringify({ myString: 'empty' })
        )
      })

      window.sessionStorage.removeItem(sessionStorageId)
    }
  )

  it('should call onClear', () => {
    const onClear = vi.fn()

    render(
      <Form.Handler id="unique-id" onClear={onClear}>
        <Field.String path="/myString" />
      </Form.Handler>
    )

    expect(onClear).not.toHaveBeenCalled()

    act(() => Form.clearData('unique-id'))

    expect(onClear).toHaveBeenCalledTimes(1)
  })

  describe('can be used in beforeEach', () => {
    beforeEach(() => {
      Form.clearData('unique-id')
    })

    it('first set the value', () => {
      render(
        <Form.Handler id="unique-id" data={{ myString: 'my string' }}>
          <Field.String path="/myString" />
        </Form.Handler>
      )

      expect(document.querySelector('input')).toHaveValue('my string')
    })

    it('second, it should not be present anymore', () => {
      render(
        <Form.Handler id="unique-id">
          <Field.String path="/myString" />
        </Form.Handler>
      )

      expect(document.querySelector('input')).toHaveValue('')
    })
  })
})
