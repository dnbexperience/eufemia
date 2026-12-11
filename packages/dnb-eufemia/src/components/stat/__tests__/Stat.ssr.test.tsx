// @vitest-environment node

import { renderToString } from 'react-dom/server'
import { spyOnEufemiaWarn } from '../../../core/test-utils/testSetup'
import { Form, Field } from '../../../extensions/forms'
import Stat from '../Stat'

const ShowName = ({ id }: { id: string }) => {
  const { data } = Form.useData<{ name?: string }>(id)
  return <output>{data?.name ?? 'empty'}</output>
}

const parts = ['Label', 'Content', 'Inline'] as const

describe('Stat SSR', () => {
  let log: ReturnType<typeof spyOnEufemiaWarn>

  beforeEach(() => {
    log = spyOnEufemiaWarn()
  })

  afterEach(() => {
    log.mockRestore()
  })

  it.each(parts)(
    'should share form data by id inside Stat.%s without a Provider',
    (part) => {
      const Part = Stat[part]
      const id = `ssr-stat-${part}`

      const html = renderToString(
        <Stat.Root>
          {part !== 'Label' && <Stat.Label>Label</Stat.Label>}
          <Part>
            <Form.Handler id={id} data={{ name: 'Alice' }}>
              <Field.String path="/name" />
            </Form.Handler>
            <ShowName id={id} />
          </Part>
        </Stat.Root>
      )

      expect(html).toContain('<output>Alice</output>')
      expect(getWarnings(log)).toEqual(getExpectedWarnings(part, 1))
    }
  )

  it.each(parts)(
    'should not leak form data from Stat.%s to a later server render',
    (part) => {
      const Part = Stat[part]
      const id = `ssr-stat-leak-${part}`

      renderToString(
        <Stat.Root>
          {part !== 'Label' && <Stat.Label>Label</Stat.Label>}
          <Part>
            <Form.Handler id={id} data={{ name: 'Alice' }}>
              <Field.String path="/name" />
            </Form.Handler>
          </Part>
        </Stat.Root>
      )

      const html = renderToString(
        <Stat.Root>
          {part !== 'Label' && <Stat.Label>Label</Stat.Label>}
          <Part>
            <ShowName id={id} />
          </Part>
        </Stat.Root>
      )

      expect(html).toContain('<output>empty</output>')
      expect(getWarnings(log)).toEqual(getExpectedWarnings(part, 2))
    }
  )
})

function getWarnings(log: ReturnType<typeof spyOnEufemiaWarn>) {
  return log.mock.calls.map(([, message]) => message)
}

// Stat.Inline is placed directly in Stat.Root to cover its own shared state scope
function getExpectedWarnings(
  part: (typeof parts)[number],
  renders: number
) {
  if (part !== 'Inline') {
    return []
  }

  return Array.from(
    { length: renders },
    () => 'Stat.Root should only contain Stat.Label and Stat.Content.'
  )
}
