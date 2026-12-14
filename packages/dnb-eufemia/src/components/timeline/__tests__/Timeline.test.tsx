import { useState } from 'react'
import type { RefObject } from 'react'
import { fireEvent, render, screen } from '@testing-library/react'
import type { TimelineAllProps } from '../Timeline'
import Timeline from '../Timeline'
import type { TimelineItemAllProps } from '../TimelineItem'
import TimelineItem from '../TimelineItem'

import IconPrimary from '../../icon-primary/IconPrimary'
import CheckIcon from '../../../icons/check'
import CalendarIcon from '../../../icons/calendar'
import PinIcon from '../../../icons/pin'
import { loadScss, axeComponent } from '../../../core/test-utils/testSetup'
import { Provider } from '../../../shared'
import Input from '../../input/Input'

describe('Timeline', () => {
  it('renders with props as an object', () => {
    const props: TimelineAllProps = {}

    render(<Timeline {...props} />)

    expect(document.querySelector('.dnb-timeline')).toBeInTheDocument()
  })

  it('renders without properties', () => {
    render(<Timeline />)

    expect(document.querySelector('.dnb-timeline')).toBeInTheDocument()
  })

  it('renders a timeline with multiple items by data prop', () => {
    render(
      <Timeline
        data={[
          {
            title: 'Upcoming',
            state: 'upcoming',
          },
          { title: 'Current', state: 'current' },
          { title: 'Completed', state: 'completed' },
        ]}
      />
    )

    expect(document.querySelectorAll('.dnb-timeline__item')).toHaveLength(
      3
    )
  })

  it('renders a timeline with multiple items by children', () => {
    render(
      <Timeline>
        <Timeline.Item title="Upcoming" state="upcoming" />
        <Timeline.Item title="Current" state="current" />
        <Timeline.Item title="Completed" state="completed" />
      </Timeline>
    )

    expect(document.querySelectorAll('.dnb-timeline__item')).toHaveLength(
      3
    )
  })

  it('current will have aria-current="step"', () => {
    render(
      <Timeline
        data={[
          {
            title: 'Upcoming',
            state: 'upcoming',
          },
          { title: 'Completed', state: 'completed' },
          { title: 'Current', state: 'current' },
        ]}
      />
    )

    const currentItem = screen.getByText('Current')
    expect(
      currentItem.parentElement.parentElement.getAttribute('aria-current')
    ).toBe('step')
  })

  it('uses ordered list semantic elements', () => {
    render(
      <Timeline
        data={[
          {
            title: 'Upcoming',
            state: 'upcoming',
          },
          { title: 'Completed', state: 'completed' },
          { title: 'Current', state: 'current' },
        ]}
      />
    )

    const element = document.querySelector('.dnb-timeline')
    const firstChild = element.firstChild as HTMLLIElement
    const lastChild = element.lastChild as HTMLLIElement

    expect(element.tagName).toBe('OL')
    expect(firstChild.tagName).toBe('LI')
    expect(lastChild.tagName).toBe('LI')
  })

  it('inherits skeleton prop from provider', () => {
    const skeletonClassName = 'dnb-skeleton'

    render(
      <Provider skeleton>
        <Timeline
          data={[
            {
              title: 'Upcoming',
              state: 'upcoming',
            },
          ]}
        />
      </Provider>
    )

    expect(
      document.getElementsByClassName(skeletonClassName)
    ).toHaveLength(1)
  })

  it('should support spacing props', () => {
    render(
      <Timeline
        top="2rem"
        data={[
          {
            title: 'Upcoming',
            state: 'upcoming',
          },
        ]}
      />
    )

    const element = document.querySelector('.dnb-timeline')
    const attributes = Array.from(element.attributes).map(
      (attr) => attr.name
    )

    expect(attributes).toEqual(['class'])
    expect(element).toHaveClass(
      'dnb-timeline dnb-space__reset dnb-space__top--large',
      { exact: true }
    )
  })

  it('should support extra attributes', () => {
    render(
      <Timeline
        aria-label="extra-label"
        data={[
          {
            title: 'Upcoming',
            state: 'upcoming',
          },
          { title: 'Completed', state: 'completed' },
          { title: 'Current', state: 'current' },
        ]}
      />
    )

    const element = document.querySelector('.dnb-timeline')

    expect(element.getAttribute('aria-label')).toBe('extra-label')
  })

  describe('TimelineItem', () => {
    it('renders with props as an object', () => {
      const props: TimelineItemAllProps = {
        state: 'completed',
        title: 'title',
      }

      render(<TimelineItem {...props} />)

      expect(
        document.querySelector('.dnb-timeline__item')
      ).toBeInTheDocument()
    })

    it('keeps its own classes when a className is given', () => {
      render(
        <TimelineItem title="title" state="completed" className="custom" />
      )

      expect(document.querySelector('li')).toHaveClass(
        'dnb-timeline__item',
        'dnb-timeline__item--completed',
        'custom'
      )
    })

    it('renders title', () => {
      const title = 'Completed'
      render(<TimelineItem title={title} state="completed" />)
      expect(screen.queryByText(title)).toBeInTheDocument()
    })

    it('renders subtitle', () => {
      const subtitle = '10. september 2021'
      render(
        <TimelineItem
          subtitle={subtitle}
          title="Complete"
          state="completed"
        />
      )
      expect(screen.queryByText(subtitle)).toBeInTheDocument()
    })

    it('renders subtitles', () => {
      const subtitles = ['10. september 2021', '11. september 2021']
      render(
        <TimelineItem
          subtitle={subtitles}
          title="Complete"
          state="completed"
        />
      )

      expect(screen.queryByText(subtitles[0])).toBeInTheDocument()
      expect(screen.queryByText(subtitles[1])).toBeInTheDocument()
    })

    it('renders info message', () => {
      const infoMessage = 'Info text'
      render(
        <TimelineItem
          infoMessage={infoMessage}
          title="Complete"
          state="completed"
        />
      )
      expect(screen.queryByText(infoMessage)).toBeInTheDocument()
    })

    it('renders custom icon', () => {
      const CustomIcon = <IconPrimary icon="bell" />
      render(
        <TimelineItem
          icon={CustomIcon}
          title="Complete"
          state="completed"
        />
      )

      const element = screen.queryByTestId('bell icon')
      expect(element).toBeInTheDocument()
    })

    it('renders custom alt label', () => {
      const iconAlt = 'custom_alt_label'
      render(
        <TimelineItem
          title="Complete"
          state="completed"
          iconAlt={iconAlt}
        />
      )

      expect(screen.queryByRole('img').getAttribute('alt')).toBe(iconAlt)
    })

    it('renders skeleton if skeleton is true', () => {
      const skeletonClassName = 'dnb-skeleton'

      render(<TimelineItem skeleton title="title" state="completed" />)

      expect(
        document.getElementsByClassName(skeletonClassName)
      ).toHaveLength(1)
    })

    it('inherits skeleton prop from provider', () => {
      const skeletonClassName = 'dnb-skeleton'

      render(
        <Provider skeleton>
          <TimelineItem title="name" state="completed" />
        </Provider>
      )

      expect(
        document.getElementsByClassName(skeletonClassName)
      ).toHaveLength(1)
    })

    it('should rerender sub components', () => {
      const TimelineMock = () => {
        const [value, setValue] = useState('initial state')
        return (
          <>
            <Timeline>
              <Timeline.Item
                title="Current event"
                state="current"
                subtitle={
                  <Input
                    value={value}
                    onChange={({ value }) => {
                      setValue(value)
                    }}
                  />
                }
              />
              <Timeline.Item
                title="Upcoming event"
                state="upcoming"
                subtitle={<Input value={value} />}
              />
            </Timeline>
          </>
        )
      }

      const { rerender } = render(<TimelineMock />)

      const inputElems = document.querySelectorAll('input')
      const firstInputElem = inputElems[0]
      const secondInputElem = inputElems[1]

      const newValue1 = 'new value 1'
      const newValue2 = 'new value 2'

      fireEvent.change(firstInputElem, { target: { value: newValue1 } })

      expect(firstInputElem.value).toBe(secondInputElem.value)
      expect(firstInputElem.value).toBe(newValue1)
      expect(secondInputElem.value).toBe(newValue1)

      rerender(<TimelineMock />)

      expect(firstInputElem.value).toBe(newValue1)

      fireEvent.change(firstInputElem, { target: { value: newValue2 } })

      expect(firstInputElem.value).toBe(secondInputElem.value)
      expect(firstInputElem.value).toBe(newValue2)
      expect(secondInputElem.value).toBe(newValue2)
    })

    describe('renders default icon based on state property', () => {
      it('renders check icon when state is completed', () => {
        render(<TimelineItem title="Complete" state="completed" />)
        expect(screen.queryByRole('img').innerHTML).toBe(
          render(<CheckIcon />).container.innerHTML
        )
        expect(screen.queryByRole('img', { name: 'Utført' })).toBeTruthy()
      })

      it('renders pin icon when state is current', () => {
        render(<TimelineItem title="Current" state="current" />)
        expect(screen.queryByRole('img').innerHTML).toBe(
          render(<PinIcon />).container.innerHTML
        )
        expect(
          screen.queryByRole('img', { name: 'Nåværende' })
        ).toBeTruthy()
      })

      it('renders calendar icon when state is upcoming', () => {
        render(<TimelineItem title="Upcoming" state="upcoming" />)
        expect(screen.queryByRole('img').innerHTML).toBe(
          render(<CalendarIcon />).container.innerHTML
        )
        expect(
          screen.queryByRole('img', { name: 'Kommende' })
        ).toBeTruthy()
      })

      it('renders alt label "Utfør"t when state is completed', () => {
        render(<TimelineItem title="Complete" state="completed" />)
        expect(screen.queryByRole('img').getAttribute('alt')).toBe(
          'Utført'
        )
      })

      it('renders alt label "Nåværende" when state is current', () => {
        render(<TimelineItem title="Current" state="current" />)
        expect(screen.queryByRole('img').getAttribute('alt')).toBe(
          'Nåværende'
        )
      })

      it('renders alt label "Kommende" when state is upcoming', () => {
        render(<TimelineItem title="Upcoming" state="upcoming" />)
        expect(screen.queryByRole('img').getAttribute('alt')).toBe(
          'Kommende'
        )
      })

      // Like in Figma, only completed items have a small icon.
      it('renders a small icon only when state is completed', () => {
        const { rerender } = render(
          <TimelineItem title="Complete" state="completed" />
        )
        expect(screen.queryByRole('img')).toHaveClass('dnb-icon--small')

        rerender(<TimelineItem title="Current" state="current" />)
        expect(screen.queryByRole('img')).toHaveClass('dnb-icon--default')

        rerender(<TimelineItem title="Upcoming" state="upcoming" />)
        expect(screen.queryByRole('img')).toHaveClass('dnb-icon--default')
      })
    })
  })

  it('should forward ref', () => {
    const ref: RefObject<HTMLOListElement | null> = { current: null }

    render(
      <Timeline
        ref={ref}
        data={[
          { title: 'Completed', state: 'completed' },
          { title: 'Current', state: 'current' },
        ]}
      />
    )

    const element = document.querySelector('.dnb-timeline')
    expect(ref.current).toBe(element)
  })

  it('should forward ref as a function', () => {
    let refElement: HTMLOListElement | null = null
    const refFn = (elem: HTMLOListElement) => {
      refElement = elem
    }

    render(
      <Timeline
        ref={refFn}
        data={[
          { title: 'Completed', state: 'completed' },
          { title: 'Current', state: 'current' },
        ]}
      />
    )

    const element = document.querySelector('.dnb-timeline')
    expect(refElement).toBe(element)
  })

  it('should apply spacing classes and innerSpace style on the root', () => {
    render(
      <Timeline top="large" innerSpace="small">
        <Timeline.Item title="Current" state="current" />
      </Timeline>
    )

    const element = document.querySelector('.dnb-timeline')

    expect(element.className).toContain('dnb-space__top--large')
    expect(element.getAttribute('style')).toContain('--padding-t-s')
  })
})

describe('Timeline aria', () => {
  it('should validate', async () => {
    const Component = render(
      <Timeline
        data={[
          {
            title: 'Upcoming',
            state: 'upcoming',
            subtitle: '10. september 2021',
            infoMessage: 'Info message',
          },
          {
            title: 'Current',
            state: 'current',
            subtitle: '10. september 2021',
            infoMessage: 'Info message',
          },
          {
            title: 'Completed',
            state: 'completed',
            subtitle: '10. september 2021',
            infoMessage: 'Info message',
          },
        ]}
      />
    )
    expect(await axeComponent(Component)).toHaveNoViolations()
  })
})

describe('Timeline scss', () => {
  it('should match style dependencies css', () => {
    const css = loadScss(require.resolve('../style/deps.scss'))
    expect(css).toMatchSnapshot()
  })
})

describe('Timeline with a scoped Provider skeleton', () => {
  it('lets a scoped Provider skeleton={false} override the Provider skeleton', () => {
    render(
      <Provider skeleton Timeline={{ skeleton: false }}>
        <Timeline>
          <TimelineItem title="Step" state="completed" />
        </Timeline>
      </Provider>
    )

    expect(document.querySelectorAll('.dnb-skeleton')).toHaveLength(0)
  })

  it('lets a scoped Provider skeleton={false} override the Provider skeleton for Timeline.Item', () => {
    render(
      <Provider skeleton TimelineItem={{ skeleton: false }}>
        <TimelineItem title="Step" state="completed" />
      </Provider>
    )

    expect(document.querySelectorAll('.dnb-skeleton')).toHaveLength(0)
  })
})
