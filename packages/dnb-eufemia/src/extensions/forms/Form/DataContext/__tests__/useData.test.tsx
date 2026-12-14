import React, { createContext, useEffect, useReducer } from 'react'
import {
  renderHook,
  act,
  render,
  fireEvent,
  waitFor,
} from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { makeUniqueId } from '../../../../../shared/component-helper'
import { Button } from '../../../../../components'
import { DataContext, Field, Form, Wizard, Iterate } from '../../..'
import type { FilterData } from '../../../DataContext/Context'
import Provider from '../../../DataContext/Provider'
import useData from '../useData'
import type { PathType } from '../useData'

describe('Form.useData', () => {
  let identifier: string

  beforeEach(() => {
    identifier = makeUniqueId()
  })

  it('should return undefined by default', () => {
    const { result } = renderHook(() => useData(identifier))
    expect(result.current.data).toEqual(undefined)
  })

  it('should not throw when using an id that has never been mounted', () => {
    const { result } = renderHook(() => useData(identifier))

    expect(() => {
      act(() => {
        result.current.getValue('/foo')
        result.current.update('/foo', 'bar')
        result.current.remove('/foo')
        result.current.set({ foo: 'bar' } as never)
      })
    }).not.toThrow()
  })

  it('should throw when used without a valid id', () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {})

    const renderComponent = () => {
      renderHook(() => useData())
    }

    expect(renderComponent).toThrow(
      'useData needs to run inside DataContext (Form.Handler) or have a valid id'
    )

    log.mockRestore()
  })

  it('should not throw when used within a Form.Handler and Wizard without id', () => {
    const MockComponent = () => {
      Form.useData()
      return null
    }

    const renderComponent = () => {
      render(
        <Form.Handler>
          <Wizard.Container>
            <Wizard.Step title="Step 1">
              <MockComponent />
            </Wizard.Step>

            <Wizard.Step title="Step 2">
              <MockComponent />
            </Wizard.Step>
          </Wizard.Container>
        </Form.Handler>
      )
    }

    expect(renderComponent).not.toThrow(
      'useData needs to run inside DataContext (Form.Handler) or have a valid id'
    )
  })

  it('should work inside Wizard when prerender (step 2', () => {
    let collectData = null

    const MockComponent = () => {
      const { data } = Form.useData()
      collectData = data
      return null
    }

    render(
      <Form.Handler data={{ foo: 'bar' }}>
        <Wizard.Container>
          <Wizard.Step title="Step 1">
            <MockComponent />
          </Wizard.Step>

          <Wizard.Step title="Step 2">
            <MockComponent />
          </Wizard.Step>
        </Wizard.Container>
      </Form.Handler>
    )

    expect(collectData).toEqual({ foo: 'bar' })
  })

  it('should return "getValue" method that lets you get a single path value', () => {
    const props = {
      deep: {
        key: 'value',
      },
    }
    const { result } = renderHook(() => useData(identifier, props))

    expect(result.current.getValue('/deep/key')).toEqual('value')

    act(() => {
      result.current.update('/deep/key', 'changed')
    })

    expect(result.current.getValue('/deep/key')).toEqual('changed')
  })

  it('"getValue" should return undefined if path don\'t exists', () => {
    const { result } = renderHook(() => useData(identifier))

    expect(result.current.getValue('/does-not-exist')).toBe(undefined)
  })

  describe('getValue return type', () => {
    // Mirrors the originally reported scenario: getValue on a top-level array
    // path used to collapse to `any`; it must resolve to the full array type.
    it('resolves a top-level array path to the full array type', () => {
      type UIMemberProps = { name: string; age: number; active: boolean }
      type Data = { members: Partial<UIMemberProps>[] }

      const { result } = renderHook(() =>
        useData<Data>(identifier, { members: [{ name: 'Nora' }] })
      )

      // Runtime behavior is unchanged
      expect(result.current.getValue('/members')).toEqual([
        { name: 'Nora' },
      ])

      // Previously `any`; now the precise array type from the report
      const formMembers = result.current.getValue('/members')
      expectTypeOf(formMembers).toEqualTypeOf<Partial<UIMemberProps>[]>()
      expectTypeOf(formMembers).not.toBeAny()
    })

    it('infers precise value types from typed initial data', () => {
      type MemberData = {
        name: string
        age: number
        address?: { street: string }
        members: Array<{ id: number }>
      }
      const initialData: MemberData = {
        name: 'Nora',
        age: 42,
        address: { street: 'Main' },
        members: [{ id: 1 }],
      }
      const { result } = renderHook(() => useData(identifier, initialData))

      // Runtime behavior is unchanged
      expect(result.current.getValue('/name')).toBe('Nora')

      // The fix: getValue no longer collapses to `any` for typed data
      expectTypeOf(
        result.current.getValue('/name')
      ).toEqualTypeOf<string>()
      expectTypeOf(result.current.getValue('/age')).toEqualTypeOf<number>()
      expectTypeOf(
        result.current.getValue('/address/street')
      ).toEqualTypeOf<string>()
      expectTypeOf(
        result.current.getValue('/members/0/id')
      ).toEqualTypeOf<number>()
      expectTypeOf(result.current.data).toEqualTypeOf<MemberData>()

      // The bug was getValue collapsing to `any`; assert it no longer does
      expectTypeOf(result.current.getValue('/name')).not.toBeAny()

      // The exported PathType resolver used by getValue
      expectTypeOf<
        PathType<MemberData, '/address/street'>
      >().toEqualTypeOf<string>()
      expectTypeOf<
        PathType<MemberData, '/members/0/id'>
      >().toEqualTypeOf<number>()
    })

    it('falls back to any for untyped (JsonObject) data', () => {
      const { result } = renderHook(() => useData(identifier))

      // Runtime: a non-existent path returns undefined
      expect(result.current.getValue('/anything')).toBeUndefined()

      // Type: untyped data keeps cast-free `any` ergonomics
      expectTypeOf(result.current.getValue('/anything')).toBeAny()
    })
  })

  describe('update value type', () => {
    it('types the updater callback param and direct value for typed data', () => {
      type UIMemberProps = { name: string; age: number }
      type Data = { members: Partial<UIMemberProps>[]; count: number }

      const { result } = renderHook(() =>
        useData<Data>(identifier, {
          members: [{ name: 'Nora' }],
          count: 0,
        })
      )

      // Runtime behavior is unchanged (updater form)
      act(() => {
        result.current.update('/count', (count) => count + 1)
      })
      expect(result.current.getValue('/count')).toBe(1)

      // Direct-value form also works and is type-checked
      act(() => {
        result.current.update('/count', 5)
      })
      expect(result.current.getValue('/count')).toBe(5)

      // The fix: the updater's current-value param is precisely typed
      // (it used to be `any`, because `| unknown` collapsed the union).
      act(() => {
        result.current.update('/members', (members) => {
          expectTypeOf(members).toEqualTypeOf<Partial<UIMemberProps>[]>()
          expectTypeOf(members).not.toBeAny()
          return members
        })
        result.current.update('/count', (count) => {
          expectTypeOf(count).toEqualTypeOf<number>()
          return count
        })
      })

      // Wrong-typed values/returns are compile errors. The calls run (inside
      // act) but their result is not asserted – they exist only to type-check.
      act(() => {
        // @ts-expect-error /count is a number, not a string
        result.current.update('/count', 'nope')
        // @ts-expect-error the updater for /count must return a number
        result.current.update('/count', () => 'nope')
      })
    })

    it('keeps the updater param loose (any) for untyped data', () => {
      const { result } = renderHook(() => useData(identifier))

      act(() => {
        result.current.update('/x', (value) => {
          expectTypeOf(value).toBeAny()
          return value
        })
      })

      // Runtime sanity: an unchanged updater result is a no-op
      expect(result.current.getValue('/x')).toBeUndefined()
    })
  })

  it('should return "update" method that lets you update the data', () => {
    const props = { key: 'value' }
    const { result } = renderHook(() => useData(identifier, props))

    expect(result.current.data).toEqual({ key: 'value' })

    act(() => {
      result.current.update('/key', (value) => {
        return 'changed ' + value
      })
    })

    expect(result.current.data).toEqual({ key: 'changed value' })
  })

  it('should get data with a string as the id', () => {
    const { result } = renderHook(() => useData(identifier), {
      wrapper: ({ children }) => (
        <>
          <Provider id={identifier}>
            <Field.String path="/foo" defaultValue="foo" />
            <Field.String path="/bar" defaultValue="bar" />
          </Provider>

          {children}
        </>
      ),
    })

    expect(result.current.data).toEqual({
      foo: 'foo',
      bar: 'bar',
    })
  })

  it('should get data with a function reference as the id', () => {
    const myId = () => null
    const { result } = renderHook(() => useData(myId), {
      wrapper: ({ children }) => (
        <>
          <Provider id={myId}>
            <Field.String path="/foo" defaultValue="foo" />
            <Field.String path="/bar" defaultValue="bar" />
          </Provider>

          {children}
        </>
      ),
    })

    expect(result.current.data).toEqual({
      foo: 'foo',
      bar: 'bar',
    })
  })

  it('should get data with an object reference as the id', () => {
    const myId = {}
    const { result } = renderHook(() => useData(myId), {
      wrapper: ({ children }) => (
        <>
          <Provider id={myId}>
            <Field.String path="/foo" defaultValue="foo" />
            <Field.String path="/bar" defaultValue="bar" />
          </Provider>

          {children}
        </>
      ),
    })

    expect(result.current.data).toEqual({
      foo: 'foo',
      bar: 'bar',
    })
  })

  it('should get data with a React Context as the id', () => {
    const myId = createContext(null)
    const { result } = renderHook(() => useData(myId), {
      wrapper: ({ children }) => (
        <>
          <Provider id={myId}>
            <Field.String path="/foo" defaultValue="foo" />
            <Field.String path="/bar" defaultValue="bar" />
          </Provider>

          {children}
        </>
      ),
    })

    expect(result.current.data).toEqual({
      foo: 'foo',
      bar: 'bar',
    })
  })

  describe('remove', () => {
    it('should remove the data', () => {
      const { result } = renderHook(() => useData(), {
        wrapper: ({ children }) => (
          <Provider>
            <Field.String path="/foo" defaultValue="foo" />
            <Field.String path="/bar" defaultValue="bar" />
            {children}
          </Provider>
        ),
      })

      expect(result.current.data).toEqual({
        foo: 'foo',
        bar: 'bar',
      })

      act(() => {
        result.current.remove('/foo')
      })

      expect(result.current.data).toEqual({
        foo: undefined, // The value gets re-added via the field component
        bar: 'bar',
      })
      expect(result.current.data).toHaveProperty('foo')
    })

    it('should remove the data when id is given', () => {
      const { result } = renderHook(() => useData(identifier), {
        wrapper: ({ children }) => (
          <Provider id={identifier}>
            <Field.String path="/foo" defaultValue="foo" />
            <Field.String path="/bar" defaultValue="bar" />
            {children}
          </Provider>
        ),
      })

      expect(result.current.data).toEqual({
        foo: 'foo',
        bar: 'bar',
      })

      act(() => {
        result.current.remove('/foo')
      })

      expect(result.current.data).toEqual({
        bar: 'bar',
      })
      expect(result.current.data).not.toHaveProperty('foo')
    })

    it('should remove data with handler id', () => {
      const { result } = renderHook(() => useData(identifier), {
        wrapper: ({ children }) => (
          <>
            <Provider id={identifier}>
              <Field.String path="/foo" defaultValue="foo" />
              <Field.String path="/bar" defaultValue="bar" />
            </Provider>

            {children}
          </>
        ),
      })

      expect(result.current.data).toEqual({
        foo: 'foo',
        bar: 'bar',
      })

      act(() => {
        result.current.remove('/foo')
      })

      expect(result.current.data).toEqual({
        bar: 'bar',
      })
      expect(result.current.data).not.toHaveProperty('foo')
    })

    it('should remove and render in sync', async () => {
      let dataContext = null
      let dataFromHook = null

      const MockComponent = () => {
        const { remove, data } = Form.useData(identifier)
        dataFromHook = data

        return (
          <Form.Handler
            id={identifier}
            defaultData={{
              owners: {
                hasOwners: true,
                otherOwners: [],
              },
            }}
          >
            <Field.Boolean
              variant="button"
              path="/owners/hasOwners"
              onChange={(val) => {
                if (!val) {
                  remove('/owners/otherOwners')
                }
              }}
            />

            <Form.Visibility animate pathTrue="/owners/hasOwners">
              <Field.ArraySelection path="/owners/otherOwners">
                <Field.Option value="foo" />
              </Field.ArraySelection>
            </Form.Visibility>

            <DataContext.Consumer>
              {(context) => {
                dataContext = context
                return null
              }}
            </DataContext.Consumer>
          </Form.Handler>
        )
      }

      render(<MockComponent />)

      expect(dataContext.data).toEqual({
        owners: {
          hasOwners: true,
          otherOwners: [],
        },
      })
      expect(dataFromHook).toEqual({
        owners: {
          hasOwners: true,
          otherOwners: [],
        },
      })

      await userEvent.click(
        document.querySelector(
          '.dnb-forms-field-array-selection input[type="checkbox"]'
        )
      )

      expect(dataContext.data).toEqual({
        owners: {
          hasOwners: true,
          otherOwners: ['foo'],
        },
      })
      expect(dataFromHook).toEqual({
        owners: {
          hasOwners: true,
          otherOwners: ['foo'],
        },
      })

      await userEvent.click(document.querySelector('.dnb-chip input'))

      expect(dataContext.data).toEqual({
        owners: {
          hasOwners: false,
          otherOwners: undefined, // should ideally not be there. But the field did add it back again.
        },
      })
      expect(dataFromHook).toEqual({
        owners: {
          hasOwners: false,
          otherOwners: undefined, // should ideally not be there. But the field did add it back again.
        },
      })

      await userEvent.click(document.querySelector('.dnb-chip input'))

      expect(dataContext.data).toEqual({
        owners: {
          hasOwners: true,
          otherOwners: undefined, // should ideally not be there. But the field did add it back again.
        },
      })
      expect(dataFromHook).toEqual({
        owners: {
          hasOwners: true,
          otherOwners: undefined, // should ideally not be there. But the field did add it back again.
        },
      })

      await userEvent.click(
        document.querySelector(
          '.dnb-forms-field-array-selection input[type="checkbox"]'
        )
      )

      expect(dataContext.data).toEqual({
        owners: {
          hasOwners: true,
          otherOwners: ['foo'],
        },
      })
      expect(dataFromHook).toEqual({
        owners: {
          hasOwners: true,
          otherOwners: ['foo'],
        },
      })

      await userEvent.click(document.querySelector('.dnb-chip input'))

      expect(dataContext.data).toEqual({
        owners: {
          hasOwners: false,
          otherOwners: undefined, // should ideally not be there. But the field did add it back again.
        },
      })
      expect(dataFromHook).toEqual({
        owners: {
          hasOwners: false,
          otherOwners: undefined, // should ideally not be there. But the field did add it back again.
        },
      })

      await userEvent.click(document.querySelector('.dnb-chip input'))

      expect(dataContext.data).toEqual({
        owners: {
          hasOwners: true,
          otherOwners: undefined, // should ideally not be there. But the field did add it back again.
        },
      })
      expect(dataFromHook).toEqual({
        owners: {
          hasOwners: true,
          otherOwners: undefined, // should ideally not be there. But the field did add it back again.
        },
      })
    })
  })

  it('"update" should re-render when value has changed', () => {
    let rerendered = 0
    const MockComponent = () => {
      useData(identifier)

      rerendered += 1

      return null
    }

    render(<MockComponent />)

    expect(rerendered).toBe(1)

    const props = { key: 'value' }
    const { result } = renderHook(() => useData(identifier, props))

    expect(result.current.data).toEqual({ key: 'value' })
    expect(rerendered).toBe(2)

    act(() => {
      result.current.update('/key', (value) => {
        return 'changed ' + value
      })
    })

    expect(rerendered).toBe(3)
    expect(result.current.data).toEqual({ key: 'changed value' })

    act(() => {
      result.current.update('/key', 'changed value')
    })

    expect(rerendered).toBe(3)
    expect(result.current.data).toEqual({ key: 'changed value' })

    act(() => {
      result.current.update('/key', () => {
        return 'changed value'
      })
    })

    expect(rerendered).toBe(3)
    expect(result.current.data).toEqual({ key: 'changed value' })
  })

  describe('update', () => {
    it('should sync two hooks by using "update"', () => {
      const props = { key: 'value' }

      const { result: A } = renderHook(() => useData(identifier))
      const { result: B } = renderHook(() => useData(identifier, props))

      expect(A.current.data).toEqual({ key: 'value' })
      expect(B.current.data).toEqual({ key: 'value' })

      act(() => {
        B.current.update('/key', (value) => {
          return 'changed ' + value
        })
      })

      expect(A.current.data).toEqual({ key: 'changed value' })
      expect(B.current.data).toEqual({ key: 'changed value' })
    })

    it('should support update without a function', () => {
      const props = { key: 'value' }

      const { result: A } = renderHook(() => useData(identifier))
      const { result: B } = renderHook(() => useData(identifier, props))

      expect(A.current.data).toEqual({ key: 'value' })
      expect(B.current.data).toEqual({ key: 'value' })

      act(() => {
        B.current.update('/key', 'new value')
      })

      expect(A.current.data).toEqual({ key: 'new value' })
      expect(B.current.data).toEqual({ key: 'new value' })
    })

    it('should update data with handler id', () => {
      const { result } = renderHook(() => useData(identifier), {
        wrapper: ({ children }) => (
          <>
            <Provider id={identifier}>
              <Field.String path="/foo" defaultValue="foo" />
              <Field.String path="/bar" defaultValue="bar" />
            </Provider>

            {children}
          </>
        ),
      })

      expect(result.current.data).toEqual({
        foo: 'foo',
        bar: 'bar',
      })

      act(() => {
        result.current.update('/foo', 'updated')
      })

      expect(result.current.data).toEqual({
        foo: 'updated',
        bar: 'bar',
      })
    })

    it('should set emptyValue as the value of the field', async () => {
      let dataContext = null

      const MockComponent = () => {
        const { update } = useData()

        return (
          <>
            <Field.String
              path="/foo"
              emptyValue="empty"
              defaultValue="foo"
            />
            <Button
              onClick={() => {
                update('/foo', 'empty')
              }}
            />

            <DataContext.Consumer>
              {(context) => {
                dataContext = context
                return null
              }}
            </DataContext.Consumer>
          </>
        )
      }

      render(
        <Form.Handler>
          <MockComponent />
        </Form.Handler>
      )

      expect(dataContext.data).toEqual({ foo: 'foo' })
      expect(document.querySelector('input')).toHaveValue('foo')

      await userEvent.click(document.querySelector('button'))

      expect(dataContext.data).toEqual({ foo: 'empty' })
      expect(document.querySelector('input')).toHaveValue('empty')
    })

    it('should set emptyValue when no value is given', () => {
      let dataContext = null

      render(
        <Form.Handler>
          <Field.String path="/foo" required emptyValue="empty" />

          <DataContext.Consumer>
            {(context) => {
              dataContext = context
              return null
            }}
          </DataContext.Consumer>
        </Form.Handler>
      )

      expect(dataContext.data).toEqual({ foo: 'empty' })
      expect(document.querySelector('input')).toHaveValue('empty')
    })

    it('should prioritize defaultValue over emptyValue', () => {
      let dataContext = null

      render(
        <Form.Handler>
          <Field.String
            path="/foo"
            required
            emptyValue="empty"
            defaultValue="foo"
          />

          <DataContext.Consumer>
            {(context) => {
              dataContext = context
              return null
            }}
          </DataContext.Consumer>
        </Form.Handler>
      )

      expect(dataContext.data).toEqual({ foo: 'foo' })
      expect(document.querySelector('input')).toHaveValue('foo')
    })

    it('should set emptyValue as the value of the field without showing error', async () => {
      let dataContext = null

      const MockComponent = () => {
        const { update } = Form.useData()

        return (
          <>
            <Field.String
              path="/foo"
              required
              emptyValue="empty"
              defaultValue="foo"
            />
            <Button
              onClick={() => {
                update('/foo', 'empty')
              }}
            />

            <DataContext.Consumer>
              {(context) => {
                dataContext = context
                return null
              }}
            </DataContext.Consumer>
          </>
        )
      }

      render(
        <Form.Handler>
          <MockComponent />
        </Form.Handler>
      )

      expect(dataContext.data).toEqual({ foo: 'foo' })
      expect(document.querySelector('input')).toHaveValue('foo')
      expect(
        document.querySelector('.dnb-form-status')
      ).not.toBeInTheDocument()

      await userEvent.click(document.querySelector('button'))

      expect(dataContext.data).toEqual({ foo: 'empty' })
      expect(document.querySelector('input')).toHaveValue('empty')
      expect(
        document.querySelector('.dnb-form-status')
      ).not.toBeInTheDocument()

      fireEvent.submit(document.querySelector('form'))
      expect(
        document.querySelector('.dnb-form-status')
      ).toBeInTheDocument()
    })

    it('should validate the field after useData update', async () => {
      let dataContext = null

      const MockComponent = () => {
        const { update } = Form.useData()

        return (
          <>
            <Field.String path="/foo" required defaultValue="foo" />
            <Button
              onClick={() => {
                update('/foo', undefined)
              }}
            />

            <DataContext.Consumer>
              {(context) => {
                dataContext = context
                return null
              }}
            </DataContext.Consumer>
          </>
        )
      }

      render(
        <Form.Handler>
          <MockComponent />
        </Form.Handler>
      )

      expect(dataContext.data).toEqual({ foo: 'foo' })
      expect(document.querySelector('input')).toHaveValue('foo')
      expect(
        document.querySelector('.dnb-form-status')
      ).not.toBeInTheDocument()

      await userEvent.click(document.querySelector('button'))
      await userEvent.type(document.querySelector('input'), 'bar')

      expect(dataContext.data).toEqual({ foo: 'bar' })
      expect(document.querySelector('input')).toHaveValue('bar')

      await userEvent.click(document.querySelector('button'))

      expect(dataContext.data).toEqual({ foo: undefined })
      expect(document.querySelector('input')).toHaveValue('')
      expect(
        document.querySelector('.dnb-form-status')
      ).not.toBeInTheDocument()

      fireEvent.submit(document.querySelector('form'))
      expect(
        document.querySelector('.dnb-form-status')
      ).toBeInTheDocument()
    })

    it('should update and render in sync', async () => {
      let dataContext = null
      let dataFromHook = null

      const MockComponent = () => {
        const { update, data } = Form.useData(identifier)
        dataFromHook = data

        return (
          <Form.Handler
            id={identifier}
            defaultData={{
              owners: {
                hasOwners: true,
                otherOwners: [],
              },
            }}
          >
            <Field.Boolean
              variant="button"
              path="/owners/hasOwners"
              onChange={(val) => {
                if (!val) {
                  update('/owners/otherOwners', [])
                }
              }}
            />

            <Form.Visibility animate pathTrue="/owners/hasOwners">
              <Field.ArraySelection path="/owners/otherOwners">
                <Field.Option value="foo" />
              </Field.ArraySelection>
            </Form.Visibility>

            <DataContext.Consumer>
              {(context) => {
                dataContext = context
                return null
              }}
            </DataContext.Consumer>
          </Form.Handler>
        )
      }

      render(<MockComponent />)

      expect(dataContext.data).toEqual({
        owners: {
          hasOwners: true,
          otherOwners: [],
        },
      })
      expect(dataFromHook).toEqual({
        owners: {
          hasOwners: true,
          otherOwners: [],
        },
      })

      await userEvent.click(
        document.querySelector(
          '.dnb-forms-field-array-selection input[type="checkbox"]'
        )
      )

      expect(dataContext.data).toEqual({
        owners: {
          hasOwners: true,
          otherOwners: ['foo'],
        },
      })
      expect(dataFromHook).toEqual({
        owners: {
          hasOwners: true,
          otherOwners: ['foo'],
        },
      })

      await userEvent.click(document.querySelector('.dnb-chip input'))

      expect(dataContext.data).toEqual({
        owners: {
          hasOwners: false,
          otherOwners: [],
        },
      })
      expect(dataFromHook).toEqual({
        owners: {
          hasOwners: false,
          otherOwners: [],
        },
      })

      await userEvent.click(document.querySelector('.dnb-chip input'))

      expect(dataContext.data).toEqual({
        owners: {
          hasOwners: true,
          otherOwners: [],
        },
      })
      expect(dataFromHook).toEqual({
        owners: {
          hasOwners: true,
          otherOwners: [],
        },
      })

      await userEvent.click(
        document.querySelector(
          '.dnb-forms-field-array-selection input[type="checkbox"]'
        )
      )

      expect(dataContext.data).toEqual({
        owners: {
          hasOwners: true,
          otherOwners: ['foo'],
        },
      })
      expect(dataFromHook).toEqual({
        owners: {
          hasOwners: true,
          otherOwners: ['foo'],
        },
      })

      await userEvent.click(document.querySelector('.dnb-chip input'))

      expect(dataContext.data).toEqual({
        owners: {
          hasOwners: false,
          otherOwners: [],
        },
      })
      expect(dataFromHook).toEqual({
        owners: {
          hasOwners: false,
          otherOwners: [],
        },
      })

      await userEvent.click(document.querySelector('.dnb-chip input'))

      expect(dataContext.data).toEqual({
        owners: {
          hasOwners: true,
          otherOwners: [],
        },
      })
      expect(dataFromHook).toEqual({
        owners: {
          hasOwners: true,
          otherOwners: [],
        },
      })
    })

    it('should reduce array size when updating with a smaller array', () => {
      type MyData = {
        beneficialOwners: {
          addedOwners: Array<{
            id: number
            name: string
          }>
        }
      }

      const { result } = renderHook(() => useData<MyData>(identifier))

      // Initialize with 3 items
      act(() => {
        result.current.update('/beneficialOwners/addedOwners', [
          { id: 1, name: 'Owner 1' },
          { id: 2, name: 'Owner 2' },
          { id: 3, name: 'Owner 3' },
        ])
      })

      expect(result.current.data).toEqual({
        beneficialOwners: {
          addedOwners: [
            { id: 1, name: 'Owner 1' },
            { id: 2, name: 'Owner 2' },
            { id: 3, name: 'Owner 3' },
          ],
        },
      })
      expect(
        result.current.data?.beneficialOwners?.addedOwners?.length
      ).toBe(3)

      // Reduce to 1 item
      act(() => {
        result.current.update('/beneficialOwners/addedOwners', [
          { id: 1, name: 'Owner 1' },
        ])
      })

      // The array should have 1 item, not 3
      expect(
        result.current.data?.beneficialOwners?.addedOwners?.length
      ).toBe(1)
      expect(result.current.data).toEqual({
        beneficialOwners: {
          addedOwners: [{ id: 1, name: 'Owner 1' }],
        },
      })
    })

    it('should increase array size correctly', () => {
      type MyData = {
        beneficialOwners: {
          addedOwners: Array<{
            id: number
            name: string
          }>
        }
      }

      const { result } = renderHook(() => useData<MyData>(identifier))

      // Initialize with 1 item
      act(() => {
        result.current.update('/beneficialOwners/addedOwners', [
          { id: 1, name: 'Owner 1' },
        ])
      })

      expect(
        result.current.data?.beneficialOwners?.addedOwners?.length
      ).toBe(1)

      // Increase to 3 items
      act(() => {
        result.current.update('/beneficialOwners/addedOwners', [
          { id: 1, name: 'Owner 1' },
          { id: 2, name: 'Owner 2' },
          { id: 3, name: 'Owner 3' },
        ])
      })

      // The array should have 3 items
      expect(
        result.current.data?.beneficialOwners?.addedOwners?.length
      ).toBe(3)
      expect(result.current.data).toEqual({
        beneficialOwners: {
          addedOwners: [
            { id: 1, name: 'Owner 1' },
            { id: 2, name: 'Owner 2' },
            { id: 3, name: 'Owner 3' },
          ],
        },
      })
    })

    it('should reduce array size when Iterate.Array defaultValue is used', async () => {
      type MyData = {
        beneficialOwners: {
          addedOwners: Array<{
            name: string
          }>
        }
      }

      const { result } = renderHook(() => useData<MyData>(identifier), {
        wrapper: ({ children }) => (
          <>
            <Form.Handler id={identifier}>
              <Iterate.Array
                path="/beneficialOwners/addedOwners"
                defaultValue={[
                  { name: 'Owner 1' },
                  { name: 'Owner 2' },
                  { name: 'Owner 3' },
                ]}
                animate={false}
              >
                <Field.String itemPath="/name" defaultValue="Owner" />
              </Iterate.Array>
            </Form.Handler>

            {children}
          </>
        ),
      })

      const [first, second, third] = Array.from(
        document.querySelectorAll('input')
      )

      await userEvent.type(first, 'Owner 1')
      await userEvent.type(second, 'Owner 2')
      await userEvent.type(third, 'Owner 3')

      await waitFor(() => {
        expect(
          result.current.data?.beneficialOwners?.addedOwners?.length
        ).toBe(3)
      })

      act(() => {
        result.current.update('/beneficialOwners/addedOwners', [
          { name: 'Owner 1' },
        ])
      })

      await waitFor(() => {
        expect(
          result.current.data?.beneficialOwners?.addedOwners?.length
        ).toBe(1)
      })

      expect(result.current.data).toEqual({
        beneficialOwners: {
          addedOwners: [{ name: 'Owner 1' }],
        },
      })
      expect(document.querySelectorAll('input').length).toBe(1)

      act(() => {
        result.current.update('/beneficialOwners/addedOwners', [
          { name: 'Eier 1' },
          { name: 'Eier 2' },
          { name: 'Eier 3' },
        ])
      })

      await waitFor(() => {
        expect(
          result.current.data?.beneficialOwners?.addedOwners?.length
        ).toBe(3)
      })

      expect(result.current.data).toEqual({
        beneficialOwners: {
          addedOwners: [
            { name: 'Eier 1' },
            { name: 'Eier 2' },
            { name: 'Eier 3' },
          ],
        },
      })
      expect(document.querySelectorAll('input').length).toBe(3)
    })
  })

  it('should rerender when shared state calls "set"', () => {
    const { result: A } = renderHook(() => useData(identifier))
    const { result: B } = renderHook(() => useData(identifier))

    act(() => {
      B.current.set({ foo: 'bar' })
    })

    expect(A.current.data).toEqual({ foo: 'bar' })
  })

  describe('initial data', () => {
    it('should be able to update/set data even if no initial data was given', () => {
      const { result } = renderHook(() => useData(identifier))

      expect(result.current.data).toEqual(undefined)

      act(() => {
        result.current.update('/key', () => {
          return 'my value'
        })
      })

      expect(result.current.data).toEqual({ key: 'my value' })
    })

    it('should return initial data if data is not present', () => {
      const { result } = renderHook((props = { key: 'value' }) =>
        useData(identifier, props)
      )

      expect(result.current.data).toEqual({ key: 'value' })
    })

    it('should use the first initial data if is present', () => {
      const { result: A } = renderHook(
        (props = { key: 'existingValue' }) => useData(identifier, props)
      )

      const { result: B } = renderHook((props = { key: 'value' }) =>
        useData(identifier, props)
      )

      expect(A.current.data).toEqual({ key: 'existingValue' })
      expect(B.current.data).toEqual({ key: 'existingValue' })
    })

    it('should have initial data on second hook when the first sets it', () => {
      const { result: A } = renderHook(() =>
        useData(identifier, { initial: 'data' })
      )
      const { result: B } = renderHook(() => useData(identifier))

      expect(A.current.data).toEqual({ initial: 'data' })
      expect(B.current.data).toEqual({ initial: 'data' })
    })

    it('should have initial data on first hook when the second sets it', () => {
      const { result: A } = renderHook(() => useData(identifier))
      const { result: B } = renderHook(() =>
        useData(identifier, { initial: 'data' })
      )

      expect(A.current.data).toEqual({ initial: 'data' })
      expect(B.current.data).toEqual({ initial: 'data' })
    })
  })

  it('should update data on second hook when using "set"', () => {
    const { result: A } = renderHook(() =>
      useData(identifier, { initial: 'data' })
    )
    const { result: B } = renderHook(() => useData(identifier))

    expect(A.current.data).toEqual({ initial: 'data' })

    act(() => {
      B.current.set({ foo: 'bar' })
    })

    expect(A.current.data).toEqual({ foo: 'bar' })
  })

  it('should replace data with "set"', () => {
    type Data = {
      initial?: string
      foo?: string
      baz?: string
    }

    const { result: A } = renderHook(() => useData(identifier))
    const { result: B } = renderHook(() =>
      useData<Data>(identifier, { initial: 'data' })
    )

    expect(A.current.data).toEqual({ initial: 'data' })
    expect(B.current.data).toEqual({ initial: 'data' })

    // Change A
    act(() => {
      A.current.set({ foo: 'bar' })
    })

    expect(A.current.data).toEqual({ foo: 'bar' })
    expect(B.current.data).toEqual({ foo: 'bar' })

    act(() => {
      A.current.set({ baz: 'new' })
    })

    expect(A.current.data).toEqual({ baz: 'new' })
    expect(B.current.data).toEqual({ baz: 'new' })

    // Change B
    act(() => {
      B.current.set({ foo: 'bar' })
    })

    expect(A.current.data).toEqual({ foo: 'bar' })
    expect(B.current.data).toEqual({ foo: 'bar' })

    act(() => {
      B.current.set({ baz: 'new' })
    })

    expect(A.current.data).toEqual({ baz: 'new' })
    expect(B.current.data).toEqual({ baz: 'new' })
  })

  it('should return filterData fallback function without provider', () => {
    const { result } = renderHook((props = { key: 'value' }) =>
      useData(identifier, props)
    )

    expect(result.current).toEqual({
      data: { key: 'value' },
      update: expect.any(Function),
      remove: expect.any(Function),
      set: expect.any(Function),
      getValue: expect.any(Function),
      reduceToVisibleFields: expect.any(Function),
      filterData: expect.any(Function),
    })
  })

  it('should return filterData to filter fields with handler', () => {
    const { result } = renderHook(() => useData(identifier), {
      wrapper: ({ children }) => (
        <Provider
          id={identifier}
          data={{ field1: 'foo', field2: '', field3: 'baz' }}
        >
          <Field.String path="/field1" disabled />
          <Field.String path="/field2" validateInitially required />
          <Field.String path="/field3" />
          {children}
        </Provider>
      ),
    })

    const filterDisabled: FilterData = vi.fn(({ props }) => {
      return props.disabled !== true
    })

    expect(result.current.filterData(filterDisabled)).toEqual({
      field2: '',
      field3: 'baz',
    })

    const filterValue: FilterData = vi.fn(({ path, value }) => {
      return path === '/field3' && value === 'baz'
    })

    expect(result.current.filterData(filterValue)).toEqual({
      field3: 'baz',
    })
  })

  it('should return filterData to filter fields with paths', () => {
    type Data = {
      field1: string
      field2: string
      field3: string
    }

    const data: Data = { field1: '', field2: '', field3: 'baz' }

    const { result } = renderHook(() => useData<Data>(identifier), {
      wrapper: ({ children }) => (
        <Provider id={identifier} data={data}>
          <Field.String path="/field1" disabled />
          <Field.String path="/field2" />
          <Field.String path="/field3" />
          {children}
        </Provider>
      ),
    })

    fireEvent.change(document.querySelector('input'), {
      target: { value: 'foo' },
    })

    expect(
      result.current.filterData({
        '/field1': false,
      } as FilterData)
    ).toEqual({
      field2: '',
      field3: 'baz',
    })

    expect(
      result.current.filterData({
        '/field1': false,
        '/field2': ({ value }) => {
          return value !== ''
        },
      } as FilterData)
    ).toEqual({
      field3: 'baz',
    })

    expect(
      result.current.filterData({
        '/field1': false,
        '/field2': ({ value }) => {
          return value !== ''
        },
        '/field3': ({ data }) => {
          return (data as Data).field2 !== ''
        },
      } as FilterData)
    ).toEqual({})
  })

  describe('reduceToVisibleFields', () => {
    it('should remove data entries of hidden fields using Visibility', async () => {
      const data = { field1: 'foo', field2: 'bar', field3: 'baz' }

      const { result } = renderHook(() => useData(identifier), {
        wrapper: ({ children }) => (
          <Provider id={identifier} data={data}>
            <Form.Visibility
              keepInDOM
              visibleWhenNot={{ path: '/field1', hasValue: 'hide me' }}
            >
              <Field.String path="/field1" />
            </Form.Visibility>
            <Form.Visibility
              visibleWhenNot={{ path: '/field2', hasValue: 'hide me' }}
            >
              <Field.String path="/field2" />
            </Form.Visibility>
            <Field.String path="/field3" />
            {children}
          </Provider>
        ),
      })

      const [field1, field2] = Array.from(
        document.querySelectorAll('input')
      )

      expect(
        result.current.reduceToVisibleFields(result.current.data)
      ).toEqual({
        field1: 'foo',
        field2: 'bar',
        field3: 'baz',
      })

      fireEvent.change(field1, {
        target: { value: 'hide me' },
      })

      expect(
        result.current.reduceToVisibleFields(result.current.data)
      ).toEqual({
        field2: 'bar',
        field3: 'baz',
      })

      fireEvent.change(field1, {
        target: { value: 'something else' },
      })

      expect(
        result.current.reduceToVisibleFields(result.current.data)
      ).toEqual({
        field1: 'something else',
        field2: 'bar',
        field3: 'baz',
      })

      fireEvent.change(field2, {
        target: { value: 'hide me' },
      })

      expect(
        result.current.reduceToVisibleFields(result.current.data)
      ).toEqual({
        field1: 'something else',
        field3: 'baz',
      })
    })

    it('should return visible data after visibility change', async () => {
      let collectedData = null

      const Output = () => {
        const { data, reduceToVisibleFields } = Form.useData()

        // Use useEffect to ensure we get the latest data
        useEffect(() => {
          collectedData = reduceToVisibleFields(data)
        }, [data, reduceToVisibleFields])

        return null
      }

      render(
        <Form.Handler>
          <Field.Boolean
            variant="button"
            path="/isVisible"
            defaultValue={false}
          />

          <Form.Visibility pathTrue="/isVisible">
            <Field.String
              path="/interactive"
              defaultValue="I am visible"
            />
          </Form.Visibility>

          <Output />
        </Form.Handler>
      )

      const button = document.querySelector('.dnb-chip input')

      expect(collectedData).toEqual({
        isVisible: false,
      })

      await userEvent.click(button)

      expect(collectedData).toEqual({
        interactive: 'I am visible',
        isVisible: true,
      })

      await userEvent.click(button)

      expect(collectedData).toEqual({
        isVisible: false,
      })

      await userEvent.click(button)

      expect(collectedData).toEqual({
        interactive: 'I am visible',
        isVisible: true,
      })
    })

    it('should keep paths with "keepPaths"', async () => {
      let collectedData = null

      const Output = () => {
        const { data, reduceToVisibleFields } = Form.useData()

        // Use useEffect to ensure we get the latest data
        useEffect(() => {
          collectedData = reduceToVisibleFields(data, {
            keepPaths: ['/otherExistingPath'],
          })
        }, [data, reduceToVisibleFields])

        return null
      }

      render(
        <Form.Handler
          data={{
            otherExistingPath: 'foo',
          }}
        >
          <Field.Boolean
            variant="button"
            path="/isVisible"
            defaultValue={true}
          />

          <Form.Visibility pathTrue="/isVisible">
            <Field.String
              path="/interactive"
              defaultValue="I am visible"
            />
          </Form.Visibility>

          <Output />
        </Form.Handler>
      )

      const button = document.querySelector('.dnb-chip input')

      expect(collectedData).toEqual({
        interactive: 'I am visible',
        otherExistingPath: 'foo',
        isVisible: true,
      })

      await userEvent.click(button)
      expect(collectedData).toEqual({
        otherExistingPath: 'foo',
        isVisible: false,
      })

      await userEvent.click(button)
      expect(collectedData).toEqual({
        interactive: 'I am visible',
        otherExistingPath: 'foo',
        isVisible: true,
      })

      await userEvent.click(button)
      expect(collectedData).toEqual({
        otherExistingPath: 'foo',
        isVisible: false,
      })

      await userEvent.click(button)
      expect(collectedData).toEqual({
        interactive: 'I am visible',
        otherExistingPath: 'foo',
        isVisible: true,
      })
    })

    it('should exclude paths with "removePaths"', async () => {
      let collectedData = null

      const Output = () => {
        const { data, reduceToVisibleFields } = Form.useData()

        // Use useEffect to ensure we get the latest data
        useEffect(() => {
          collectedData = reduceToVisibleFields(data, {
            removePaths: ['/isVisible'],
          })
        }, [data, reduceToVisibleFields])

        return null
      }

      render(
        <Form.Handler>
          <Field.Boolean
            variant="button"
            path="/isVisible"
            defaultValue={true}
          />

          <Form.Visibility pathTrue="/isVisible">
            <Field.String
              path="/interactive"
              defaultValue="I am visible"
            />
          </Form.Visibility>

          <Output />
        </Form.Handler>
      )

      const button = document.querySelector('.dnb-chip input')

      expect(collectedData).toEqual({
        interactive: 'I am visible',
      })

      await userEvent.click(button)
      expect(collectedData).toEqual({})

      await userEvent.click(button)
      expect(collectedData).toEqual({
        interactive: 'I am visible',
      })

      await userEvent.click(button)
      expect(collectedData).toEqual({})

      await userEvent.click(button)
      expect(collectedData).toEqual({
        interactive: 'I am visible',
      })
    })

    it('should return visible data after unmount and mount', async () => {
      let collectedData = null

      const Output = () => {
        const { data, reduceToVisibleFields } = Form.useData()

        // Use useEffect to ensure we get the latest data
        useEffect(() => {
          collectedData = reduceToVisibleFields(data)
        }, [data, reduceToVisibleFields])

        return null
      }

      const MockComponent = () => {
        const [count, increment] = useReducer((state) => state + 1, 0)
        return (
          <Form.Handler>
            <button type="button" onClick={increment}>
              {count}
            </button>

            {count % 2 ? (
              <Field.String
                path="/interactive"
                defaultValue="I am visible"
              />
            ) : null}

            <Output />
          </Form.Handler>
        )
      }

      render(<MockComponent />)

      const button = document.querySelector('button')

      expect(collectedData).toEqual({})

      await userEvent.click(button)

      expect(collectedData).toEqual({
        interactive: 'I am visible',
      })

      await userEvent.click(button)

      expect(collectedData).toEqual({})

      await userEvent.click(button)

      expect(collectedData).toEqual({
        interactive: 'I am visible',
      })
    })
  })

  describe('data and defaultData', () => {
    it('should set data to be defaultData when no data is provided', () => {
      let collectData = null

      const MockComponent = () => {
        const { data } = Form.useData()
        collectData = data
        return null
      }

      render(
        <Form.Handler defaultData={{ foo: 'bar' }}>
          <Field.String path="/foo" />
          <MockComponent />
        </Form.Handler>
      )

      expect(collectData).toEqual({ foo: 'bar' })
    })

    it('should not override data when providing defaultData', () => {
      let collectData = null

      const MockComponent = () => {
        const { data } = Form.useData()
        collectData = data
        return null
      }

      render(
        <Form.Handler data={{ foo: 'bar' }} defaultData={{ foo: 'foo' }}>
          <Field.String path="/foo" />
          <MockComponent />
        </Form.Handler>
      )

      expect(collectData).toEqual({ foo: 'bar' })
    })

    it('should sync useData when the data prop changes', () => {
      const UseDataResult = () => {
        const { data } = Form.useData(identifier)
        return <output>{JSON.stringify(data)}</output>
      }

      const { rerender } = render(
        <>
          <UseDataResult />
          <Form.Handler id={identifier} data={{ example: 'first' }}>
            <Field.String path="/example" />
          </Form.Handler>
        </>
      )

      expect(document.querySelector('input').value).toBe('first')
      expect(document.querySelector('output').textContent).toBe(
        JSON.stringify({ example: 'first' })
      )

      rerender(
        <>
          <UseDataResult />
          <Form.Handler id={identifier} data={{ example: 'second' }}>
            <Field.String path="/example" />
          </Form.Handler>
        </>
      )

      expect(document.querySelector('input').value).toBe('second')
      expect(document.querySelector('output').textContent).toBe(
        JSON.stringify({ example: 'second' })
      )
    })

    describe('without StrictMode', () => {
      it('should return data when id is used', () => {
        let collectData = null

        const MockComponent = () => {
          const { data } = Form.useData(identifier)
          collectData = data

          return (
            <Form.Handler data={{ foo: 'bar' }} id={identifier}>
              <Field.String path="/foo" />
            </Form.Handler>
          )
        }

        render(<MockComponent />)

        expect(collectData).toEqual({ foo: 'bar' })
      })

      it('should set data to be defaultData when no data is provided and id is used', () => {
        let collectData = null

        const MockComponent = () => {
          const { data } = Form.useData(identifier)
          collectData = data

          return (
            <Form.Handler defaultData={{ foo: 'bar' }} id={identifier}>
              <Field.String path="/foo" />
            </Form.Handler>
          )
        }

        render(<MockComponent />)

        expect(collectData).toEqual({ foo: 'bar' })
      })
    })

    describe('StrictMode', () => {
      it('should return data when id is used', () => {
        let collectData = null

        const MockComponent = () => {
          const { data } = Form.useData(identifier)
          collectData = data

          return (
            <Form.Handler data={{ foo: 'bar' }} id={identifier}>
              <Field.String path="/foo" />
            </Form.Handler>
          )
        }

        render(
          <React.StrictMode>
            <MockComponent />
          </React.StrictMode>
        )

        expect(collectData).toEqual({ foo: 'bar' })
      })

      it('should set data to be defaultData when no data is provided and id is used', () => {
        let collectData = null

        const MockComponent = () => {
          const { data } = Form.useData(identifier)
          collectData = data

          return (
            <Form.Handler defaultData={{ foo: 'bar' }} id={identifier}>
              <Field.String path="/foo" />
            </Form.Handler>
          )
        }

        render(
          <React.StrictMode>
            <MockComponent />
          </React.StrictMode>
        )

        expect(collectData).toEqual({ foo: 'bar' })
      })
    })
  })
})
