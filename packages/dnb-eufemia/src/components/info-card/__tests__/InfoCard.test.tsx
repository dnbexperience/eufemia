import { fireEvent, render, screen, within } from '@testing-library/react'
import type { InfoCardAllProps } from '../InfoCard'
import InfoCard, { infoCardDefaultProps } from '../InfoCard'
import { confetti as Confetti } from '../../../icons'

import { loadScss, axeComponent } from '../../../core/test-utils/testSetup'
import { Provider } from '../../../shared'
import { Li, Ul } from '../../../elements'

describe('InfoCard', () => {
  it('keeps skeleton in the exported default props', () => {
    // Read through the type, so a removed key fails the type check too
    const skeleton: InfoCardAllProps['skeleton'] =
      infoCardDefaultProps.skeleton

    expect(infoCardDefaultProps).toHaveProperty('skeleton')
    expect(skeleton).toBeUndefined()
  })

  it('renders without props', () => {
    render(<InfoCard />)

    expect(
      document.querySelector('.dnb-info-card__text')
    ).not.toBeInTheDocument()
    expect(document.querySelector('.dnb-icon')).toBeInTheDocument()
  })

  it('renders with props', () => {
    const props: InfoCardAllProps = { text: 'text' }
    render(<InfoCard {...props} />)

    expect(
      document.querySelector('.dnb-info-card__text')
    ).toBeInTheDocument()
  })

  it('renders the title as string', () => {
    const title = 'my title'

    render(<InfoCard text="text" title={title} />)

    expect(
      document.querySelector('.dnb-info-card__title')
    ).toBeInTheDocument()
    expect(
      document.querySelector('.dnb-info-card__title').textContent
    ).toMatch(title)
  })

  it('should support inline styling', () => {
    render(<InfoCard text="text" style={{ color: 'red' }} />)

    expect(
      document.querySelector('.dnb-info-card').getAttribute('style')
    ).toBe('color: red;')
  })

  it('renders the title as react node', () => {
    const title = <span data-testid="react-node">ReactNode</span>

    render(<InfoCard text="text" title={title} />)

    expect(
      document.querySelector('.dnb-info-card__title')
    ).toBeInTheDocument()
    expect(
      within(
        document.querySelector('.dnb-info-card__title')
      ).queryByTestId('react-node')
    ).toBeInTheDocument()
  })

  it('renders the text as string', () => {
    const text = 'my-text'

    render(<InfoCard text={text} />)

    expect(
      document.querySelector('.dnb-info-card__text')
    ).toBeInTheDocument()
    expect(
      document.querySelector('.dnb-info-card__text').textContent
    ).toMatch(text)
  })

  it('renders the text as react node', () => {
    const text = <span data-testid="react-node">ReactNode</span>

    render(<InfoCard text={text} />)

    expect(
      document.querySelector('.dnb-info-card__text')
    ).toBeInTheDocument()
    expect(
      within(document.querySelector('.dnb-info-card__text')).queryByTestId(
        'react-node'
      )
    ).toBeInTheDocument()
  })

  it('renders the icon', () => {
    const icon = <Confetti data-testid="custom-icon" />

    render(<InfoCard text="text" icon={icon} />)

    expect(screen.queryByTestId('custom-icon')).toBeInTheDocument()
  })

  it('renders the image', () => {
    const imgSrc = '/dnb/android-chrome-192x192.png'

    render(
      <InfoCard text="text" imgProps={{ alt: 'alt-text', src: imgSrc }} />
    )

    expect(screen.queryByRole('img').getAttribute('src')).toBe(imgSrc)
  })

  it('renders imgProps', () => {
    const imgSrc = '/dnb/android-chrome-192x192.png'
    const imgWidth = '16'
    const imgHeight = '16'
    const imgAlt = 'custom_alt_label'
    const imgProps = {
      width: imgWidth,
      height: imgHeight,
      src: imgSrc,
      alt: imgAlt,
    }

    render(<InfoCard text="text" imgProps={imgProps} />)

    const infoCard = document.querySelector(
      '.dnb-info-card'
    ) as HTMLElement
    const image = within(infoCard).queryByRole('img')

    expect(image.getAttribute('src')).toBe(imgSrc)
    expect(image.getAttribute('alt')).toBe(imgAlt)
    expect(image.getAttribute('width')).toBe(imgWidth)
    expect(image.getAttribute('height')).toBe(imgHeight)
  })

  it('keeps the image class when imgProps has a className', () => {
    render(
      <InfoCard
        text="text"
        imgProps={{
          alt: 'alt-text',
          src: '/dnb/android-chrome-192x192.png',
          className: 'custom-class',
        }}
      />
    )

    expect(document.querySelector('.custom-class')).toHaveClass(
      'dnb-info-card__image'
    )
  })

  it('does not render the buttons', () => {
    render(<InfoCard text="text" />)

    expect(
      document.querySelector('.dnb-info-card__buttons__accept-button')
    ).not.toBeInTheDocument()
    expect(
      document.querySelector('.dnb-info-card__buttons__close-button')
    ).not.toBeInTheDocument()
  })

  it('renders the accept button when onAccept is provided', () => {
    const onAccept = vi.fn()
    render(<InfoCard text="text" onAccept={onAccept} />)

    const buttonElement = document.querySelector(
      '.dnb-info-card__buttons__accept-button'
    )

    expect(buttonElement).toBeInTheDocument()

    fireEvent.click(buttonElement)

    expect(onAccept).toHaveBeenCalled()
  })

  it('renders the accept button text as string', () => {
    const acceptButtonText = 'some text'
    render(<InfoCard text="text" acceptButtonText={acceptButtonText} />)

    const buttonElement = document.querySelector(
      '.dnb-info-card__buttons__accept-button'
    )

    expect(buttonElement).toBeInTheDocument()
    expect(buttonElement.textContent).toMatch(acceptButtonText)
  })

  it('renders the accept button text as react node', () => {
    const acceptButtonText = (
      <span data-testid="react-node">ReactNode</span>
    )

    render(<InfoCard text="text" acceptButtonText={acceptButtonText} />)

    expect(
      document.querySelector('.dnb-info-card__buttons__accept-button')
    ).toBeInTheDocument()
    expect(
      within(
        document.querySelector('.dnb-info-card__buttons__accept-button')
      ).queryByTestId('react-node')
    ).toBeInTheDocument()
  })

  it('renders the close button when onClose is provided', () => {
    const onClose = vi.fn()
    render(<InfoCard text="text" onClose={onClose} />)

    const buttonElement = document.querySelector(
      '.dnb-info-card__buttons__close-button'
    )

    expect(buttonElement).toBeInTheDocument()

    fireEvent.click(buttonElement)

    expect(onClose).toHaveBeenCalled()
  })

  it('renders the close button text as string', () => {
    const closeButtonText = 'some text'
    render(<InfoCard text="text" closeButtonText={closeButtonText} />)

    const buttonElement = document.querySelector(
      '.dnb-info-card__buttons__close-button'
    )

    expect(buttonElement).toBeInTheDocument()
    expect(buttonElement.textContent).toMatch(closeButtonText)
  })

  it('renders the close button text as react node', () => {
    const closeButtonText = <span data-testid="react-node">ReactNode</span>

    render(<InfoCard text="text" closeButtonText={closeButtonText} />)

    expect(
      document.querySelector('.dnb-info-card__buttons__close-button')
    ).toBeInTheDocument()
    expect(
      within(
        document.querySelector('.dnb-info-card__buttons__close-button')
      ).queryByTestId('react-node')
    ).toBeInTheDocument()
  })

  // Deprecated: acceptButtonAttributes – remove this test in v13
  it('renders the accept button with additional props', () => {
    const href = 'href'

    render(
      <InfoCard
        text="text"
        acceptButtonText="accept"
        acceptButtonAttributes={{ href }}
      />
    )

    const buttonElement = document.querySelector(
      '.dnb-info-card__buttons__accept-button'
    )

    expect(buttonElement.getAttribute('href')).toMatch(href)
  })

  it('renders the accept button with acceptButtonProps', () => {
    const href = 'href'

    render(
      <InfoCard
        text="text"
        acceptButtonText="accept"
        acceptButtonProps={{ href }}
      />
    )

    const buttonElement = document.querySelector(
      '.dnb-info-card__buttons__accept-button'
    )

    expect(buttonElement.getAttribute('href')).toMatch(href)
  })

  it('acceptButtonProps takes precedence over acceptButtonAttributes', () => {
    render(
      <InfoCard
        text="text"
        acceptButtonText="accept"
        acceptButtonProps={{ 'data-testid': 'new-prop' }}
        acceptButtonAttributes={{ 'data-testid': 'old-prop' }}
      />
    )

    const buttonElement = document.querySelector(
      '.dnb-info-card__buttons__accept-button'
    )

    expect(buttonElement.getAttribute('data-testid')).toBe('new-prop')
  })

  // Deprecated: closeButtonAttributes – remove this test in v13
  it('renders the close button with additional props', () => {
    const href = 'href'

    render(
      <InfoCard
        text="text"
        closeButtonText="accept"
        closeButtonAttributes={{ href }}
      />
    )

    const buttonElement = document.querySelector(
      '.dnb-info-card__buttons__close-button'
    )

    expect(buttonElement.getAttribute('href')).toMatch(href)
  })

  it('renders the close button with closeButtonProps', () => {
    const href = 'href'

    render(
      <InfoCard
        text="text"
        closeButtonText="accept"
        closeButtonProps={{ href }}
      />
    )

    const buttonElement = document.querySelector(
      '.dnb-info-card__buttons__close-button'
    )

    expect(buttonElement.getAttribute('href')).toMatch(href)
  })

  it('closeButtonProps takes precedence over closeButtonAttributes', () => {
    render(
      <InfoCard
        text="text"
        closeButtonText="close"
        closeButtonProps={{ 'data-testid': 'new-prop' }}
        closeButtonAttributes={{ 'data-testid': 'old-prop' }}
      />
    )

    const buttonElement = document.querySelector(
      '.dnb-info-card__buttons__close-button'
    )

    expect(buttonElement.getAttribute('data-testid')).toBe('new-prop')
  })

  it('keeps calling onAccept when acceptButtonProps has an onClick', () => {
    const onAccept = vi.fn()
    const onClick = vi.fn()

    render(
      <InfoCard
        text="text"
        onAccept={onAccept}
        acceptButtonProps={{ onClick, className: 'custom' }}
      />
    )

    const buttonElement = document.querySelector(
      '.dnb-info-card__buttons__accept-button'
    )

    expect(buttonElement).toHaveClass('custom')

    fireEvent.click(buttonElement)

    expect(onClick).toHaveBeenCalledTimes(1)
    expect(onAccept).toHaveBeenCalledTimes(1)
  })

  it('keeps calling onClose when closeButtonProps has an onClick', () => {
    const onClose = vi.fn()
    const onClick = vi.fn()

    render(
      <InfoCard
        text="text"
        onClose={onClose}
        closeButtonProps={{ onClick, className: 'custom' }}
      />
    )

    const buttonElement = document.querySelector(
      '.dnb-info-card__buttons__close-button'
    )

    expect(buttonElement).toHaveClass('custom')

    fireEvent.click(buttonElement)

    expect(onClick).toHaveBeenCalledTimes(1)
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('skips onClose when the onClick in closeButtonProps returns false', () => {
    const onClose = vi.fn()

    render(
      <InfoCard
        text="text"
        onClose={onClose}
        closeButtonProps={{ onClick: () => false }}
      />
    )

    fireEvent.click(
      document.querySelector('.dnb-info-card__buttons__close-button')
    )

    expect(onClose).not.toHaveBeenCalled()
  })

  it('renders skeleton if skeleton is true', () => {
    const skeletonClassName = 'dnb-skeleton'

    render(<InfoCard skeleton text="skeleton" />)

    expect(
      document.querySelector('.dnb-info-card__text').className
    ).toMatch(skeletonClassName)
  })

  it('inherits skeleton prop from provider', () => {
    const skeletonClassName = 'dnb-skeleton'

    render(
      <Provider skeleton>
        <InfoCard text="skeleton" />
      </Provider>
    )

    expect(
      document.querySelector('.dnb-info-card__text').className
    ).toMatch(skeletonClassName)
  })

  it('should support spacing props', () => {
    render(<InfoCard text="text" top="2rem" />)

    const element = document.querySelector('.dnb-info-card')
    const attributes = Array.from(element.attributes).map(
      (attr) => attr.name
    )

    expect(attributes).toEqual(['class'])
    expect(element).toHaveClass(
      'dnb-info-card dnb-info-card--shadow dnb-space__top--large',
      { exact: true }
    )
  })

  it('should apply spacing classes and innerSpace style on the root', () => {
    render(<InfoCard text="text" top="large" innerSpace="small" />)

    const element = document.querySelector('.dnb-info-card')

    expect(element.className).toContain('dnb-space__top--large')
    expect(element.getAttribute('style')).toContain('--padding-t-s')
  })

  it('renders the drop shadow if dropShadow is true', () => {
    const shadowClassName = 'dnb-info-card--shadow'

    render(<InfoCard dropShadow text="content" />)

    expect(document.querySelector('.dnb-info-card').className).toMatch(
      shadowClassName
    )
  })

  it('should render --centered modifier class', () => {
    render(<InfoCard centered text="content" />)

    expect(document.querySelector('.dnb-info-card')).toHaveClass(
      'dnb-info-card--centered'
    )
  })

  it('should render --stretch modifier class', () => {
    render(<InfoCard stretch text="content" />)

    expect(document.querySelector('.dnb-info-card')).toHaveClass(
      'dnb-info-card--stretch'
    )
  })

  it('should not contain heading element', () => {
    render(<InfoCard title="heading" text="text" />)

    const element = document.querySelector('.dnb-info-card')
    expect(element.querySelector('h3')).not.toBeInTheDocument()
  })

  it('renders the children as children', () => {
    const children = (
      <Ul>
        <Li>Item 1</Li>
        <Li>Item 2</Li>
      </Ul>
    )

    render(<InfoCard>{children}</InfoCard>)

    expect(document.querySelector('.dnb-ul')).toBeInTheDocument()
    expect(document.querySelector('.dnb-li')).toBeInTheDocument()
  })

  describe('InfoCard aria', () => {
    it('should validate', async () => {
      const Component = render(<InfoCard text="text" />)
      expect(await axeComponent(Component)).toHaveNoViolations()
    })
  })

  describe('InfoCard scss', () => {
    it('has to match style dependencies css', () => {
      const css = loadScss(require.resolve('../style/deps.scss'))
      expect(css).toMatchSnapshot()
    })
  })
})
