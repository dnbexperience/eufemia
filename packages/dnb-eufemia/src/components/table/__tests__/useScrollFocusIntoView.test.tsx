import { fireEvent, render } from '@testing-library/react'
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

  const setup = (
    buttonLeft: number,
    before: 'keyDown' | 'keyUp' | 'pointerDown' | 'none' = 'keyDown'
  ) => {
    render(<ScrollingTable />)

    const scroll = document.getElementById('scroll')
    const button = document.getElementById('last')
    vi.spyOn(scroll, 'getBoundingClientRect').mockReturnValue(rect(0, 200))
    vi.spyOn(scroll, 'clientWidth', 'get').mockReturnValue(200)
    vi.spyOn(button, 'getBoundingClientRect').mockReturnValue(
      rect(buttonLeft, 80)
    )

    if (before !== 'none') {
      fireEvent.keyDown(document.body, { key: 'Tab' })
    }
    if (before === 'keyUp') {
      fireEvent.keyUp(document.body, { key: 'Tab' })
    }
    if (before === 'pointerDown') {
      fireEvent.pointerDown(button)
    }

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

  it('should scroll an element into view when its scroll margin for the focus ring is hidden', () => {
    const getComputedStyle = window.getComputedStyle
    vi.spyOn(window, 'getComputedStyle').mockImplementation((element) => {
      const style = getComputedStyle(element)

      if (element.id === 'last') {
        Object.defineProperty(style, 'scrollMarginRight', {
          value: '16px',
        })
      }

      return style
    })

    setup(110)
    flushFrames()

    expect(scrollIntoView).toHaveBeenCalledTimes(1)
  })

  it('should not scroll after a click', () => {
    setup(150, 'pointerDown')
    flushFrames()

    expect(scrollIntoView).not.toHaveBeenCalled()
  })

  it('should not scroll after a programmatic focus, e.g. with "preventScroll"', () => {
    setup(150, 'none')
    flushFrames()

    expect(scrollIntoView).not.toHaveBeenCalled()
  })

  it('should not scroll after a programmatic focus once the key is released', () => {
    setup(150, 'keyUp')
    flushFrames()

    expect(scrollIntoView).not.toHaveBeenCalled()
  })

  it('should not scroll when focus has moved on before the next frame', () => {
    setup(150)
    document.getElementById('first').focus()
    flushFrames()

    expect(scrollIntoView).not.toHaveBeenCalled()
  })
})
