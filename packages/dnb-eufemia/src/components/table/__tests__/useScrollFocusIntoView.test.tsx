import { render } from '@testing-library/react'
import Table from '../Table'
import Td from '../TableTd'

function ScrollingTable() {
  return (
    <div id="scroll" style={{ overflowX: 'auto' }}>
      <Table>
        <tbody>
          <tr>
            <Td>
              <button id="first">First</button>
            </Td>
            <Td>
              <button id="last">Last</button>
            </Td>
          </tr>
        </tbody>
      </Table>
    </div>
  )
}

const rect = (left: number, width: number) =>
  ({ left, right: left + width, top: 0, bottom: 20 }) as DOMRect

describe('Table focus in a scroll container', () => {
  let scrollIntoView: ReturnType<typeof vi.fn<Element['scrollIntoView']>>
  let frames: Array<FrameRequestCallback>

  beforeEach(() => {
    scrollIntoView = vi.fn<Element['scrollIntoView']>()
    Element.prototype.scrollIntoView = scrollIntoView
    frames = []
    vi.spyOn(window, 'requestAnimationFrame').mockImplementation(
      (callback) => {
        frames.push(callback)
        return frames.length
      }
    )
  })

  // Runs the frames that the frames request, too
  const flushFrames = () => {
    while (frames.length) {
      frames.shift()(0)
    }
  }

  afterEach(() => {
    delete Element.prototype.scrollIntoView
    vi.restoreAllMocks()
  })

  const setup = (buttonLeft: number, focusVisible = true) => {
    render(<ScrollingTable />)

    const scroll = document.getElementById('scroll')
    const button = document.getElementById('last')
    vi.spyOn(scroll, 'getBoundingClientRect').mockReturnValue(rect(0, 200))
    vi.spyOn(scroll, 'clientWidth', 'get').mockReturnValue(200)
    vi.spyOn(button, 'getBoundingClientRect').mockReturnValue(
      rect(buttonLeft, 80)
    )
    const matches = button.matches.bind(button)
    vi.spyOn(button, 'matches').mockImplementation((selector) =>
      selector === ':focus-visible' ? focusVisible : matches(selector)
    )

    button.focus()

    return button
  }

  it('should scroll a partly hidden element with keyboard focus into view after two frames', () => {
    const button = setup(150)

    frames.shift()(0)

    expect(scrollIntoView).not.toHaveBeenCalled()

    flushFrames()

    expect(scrollIntoView).toHaveBeenCalledTimes(1)
    expect(scrollIntoView.mock.contexts[0]).toBe(button)
    expect(scrollIntoView).toHaveBeenCalledWith({
      block: 'nearest',
      inline: 'nearest',
    })
  })

  it('should not scroll a fully visible element', () => {
    setup(100)
    flushFrames()

    expect(scrollIntoView).not.toHaveBeenCalled()
  })

  it('should not scroll without keyboard focus, e.g. after a click', () => {
    setup(150, false)
    expect(frames).toHaveLength(0)
    expect(scrollIntoView).not.toHaveBeenCalled()
  })

  it('should not scroll when focus has moved on before the next frame', () => {
    setup(150)
    document.getElementById('first').focus()
    flushFrames()

    expect(scrollIntoView).not.toHaveBeenCalled()
  })
})
