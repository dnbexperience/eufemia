// @vitest-environment node

import { renderToString } from 'react-dom/server'
import { Form, Field } from '../../../extensions/forms'
import Stat from '../Stat'

const ShowName = ({ id }: { id: string }) => {
  const { data } = Form.useData<{ name?: string }>(id)
  return <output>{data?.name ?? 'empty'}</output>
}

const parts = ['Label', 'Content', 'Inline'] as const

describe('Stat SSR', () => {
  it.each(parts)(
    'should share form data by id inside Stat.%s without a Provider',
    (part) => {
      const Part = Stat[part]
      const id = `ssr-stat-${part}`

      const html = renderToString(
        <Stat.Root>
          <Part>
            <Form.Handler id={id} data={{ name: 'Alice' }}>
              <Field.String path="/name" />
            </Form.Handler>
            <ShowName id={id} />
          </Part>
        </Stat.Root>
      )

      expect(html).toContain('<output>Alice</output>')
    }
  )

  it.each(parts)(
    'should not leak form data from Stat.%s to a later server render',
    (part) => {
      const Part = Stat[part]
      const id = `ssr-stat-leak-${part}`

      renderToString(
        <Stat.Root>
          <Part>
            <Form.Handler id={id} data={{ name: 'Alice' }}>
              <Field.String path="/name" />
            </Form.Handler>
          </Part>
        </Stat.Root>
      )

      const html = renderToString(
        <Stat.Root>
          <Part>
            <ShowName id={id} />
          </Part>
        </Stat.Root>
      )

      expect(html).toContain('<output>empty</output>')
    }
  )
})
