// @vitest-environment node

import { renderToString } from 'react-dom/server'
import Heading from '../Heading'
import { globalHeadingCounter, teardownHeadings } from '../HeadingHelpers'
import { spyOnEufemiaWarn } from '../../../core/test-utils/testSetup'

describe('Heading on the server', () => {
  afterEach(() => {
    teardownHeadings()
  })

  it('reports warnings while rendering and keeps no registrations', () => {
    const log = spyOnEufemiaWarn()

    const html = renderToString(
      <>
        <Heading level={1}>A</Heading>
        <Heading level={1}>B</Heading>
      </>
    )

    expect(html).toContain('<h1')
    expect(html).toContain('<h2')
    expect(log).toHaveBeenCalledTimes(1)
    expect(globalHeadingCounter.current.lastRegistration).toBeNull()

    log.mockRestore()
  })
})
