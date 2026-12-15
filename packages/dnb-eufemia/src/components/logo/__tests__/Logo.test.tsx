/**
 * Component Test
 *
 */

import { Suspense, act, createRef, lazy } from 'react'
import type {
  ComponentType,
  ReactElement,
  ReactNode,
  SVGProps,
} from 'react'
import { axeComponent, loadScss } from '../../../core/test-utils/testSetup'
import type { LogoProps } from '../Logo'
import Logo, {
  CarnegieDefault,
  DnbDefault,
  EiendomDefault,
  SbankenDefault,
  SbankenCompact,
  SbankenHorizontal,
  logoColors,
} from '../Logo'
import { render } from '@testing-library/react'
import { renderToString } from 'react-dom/server'
import { hydrateRoot } from 'react-dom/client'
import Provider from '../../../shared/Provider'
import Theme from '../../../shared/Theme'
import { getContentScript } from '../../../shared/ColorSchemeScriptUtils'
import type { UseThemeReturn } from '../../../shared/useTheme'

describe('Logo component', () => {
  it('renders with empty props', () => {
    const props: LogoProps = {}
    render(<Logo {...props} />)
    expect(document.querySelector('.dnb-logo')).toBeInTheDocument()
  })

  it('should set correct class when inheritColor is set', () => {
    render(<Logo inheritColor />)
    expect(document.querySelector('.dnb-logo')).toHaveClass(
      'dnb-logo--inherit-color'
    )
  })

  it('should set height when height is set', () => {
    render(<Logo height="48" />)
    expect(document.querySelector('.dnb-logo svg')).toHaveAttribute(
      'height',
      '48'
    )
  })

  it('should set correct class when inheritSize is true', () => {
    render(<Logo inheritSize />)
    expect(document.querySelector('.dnb-logo')).toHaveClass(
      'dnb-logo--inherit-size'
    )
  })

  it('should set correct DNB SVG', () => {
    render(<Logo />)
    expect(document.querySelector('svg')).toMatchSnapshot()
  })

  it('should set correct DNB Eiendom SVG', () => {
    render(<Logo svg={EiendomDefault} />)
    expect(document.querySelector('svg')).toMatchSnapshot()
  })

  it('should set correct Sbanken brand SVG', () => {
    render(<Logo svg={SbankenDefault} />)
    expect(document.querySelector('svg')).toMatchSnapshot()
  })

  it('should have title inside SVG', () => {
    render(<Logo />)
    expect(document.querySelector('title').textContent).toBe('DNB Logo')
    expect(document.querySelector('.dnb-logo').getAttribute('alt')).toBe(
      'DNB Logo'
    )
  })

  it('should have Sbanken title inside SVG', () => {
    render(<Logo svg={SbankenDefault} />)
    expect(document.querySelector('title').textContent).toBe(
      'Sbanken - et konsept fra DNB'
    )
    expect(
      document.querySelector('[role="img"]').getAttribute('alt')
    ).toBe('Sbanken - et konsept fra DNB')
  })

  it('should set correct Sbanken brand SVG in compact variant', () => {
    render(<Logo svg={SbankenCompact} />)
    expect(document.querySelector('svg')).toMatchSnapshot()
  })

  it('should support inline styling', () => {
    render(<Logo style={{ color: 'red' }} />)

    expect(document.querySelector('.dnb-logo').getAttribute('style')).toBe(
      'color: red;'
    )
  })

  it('should set role="img"', () => {
    render(<Logo />)
    expect(document.querySelector('.dnb-logo').getAttribute('role')).toBe(
      'img'
    )
  })

  it('should set custom class', () => {
    render(<Logo className="custom-selector" />)
    expect(document.querySelector('[role="img"]')).toHaveClass(
      'custom-selector'
    )
  })

  it('should inherit props from global provider', () => {
    render(<Logo svg={SbankenCompact} />)
    const refHTML = document.querySelector('svg').outerHTML

    render(
      <Provider
        Logo={{
          svg: SbankenCompact,
        }}
      >
        <Logo />
      </Provider>
    )

    const html = document.querySelector('svg').outerHTML
    expect(html).toBe(refHTML)
  })

  it('should inherit props from theme provider', () => {
    render(<Logo svg={SbankenCompact} />)
    const refHTML = document.querySelector('svg').outerHTML

    render(
      <Theme name="sbanken">
        <Logo svg={SbankenCompact} />
      </Theme>
    )

    const html = document.querySelector('svg').outerHTML
    expect(html).toBe(refHTML)
  })

  it('should render the DNB logo by default', () => {
    render(<Logo />)
    expect(document.querySelector('.dnb-logo')).toBeInTheDocument()
    expect(document.querySelector('.sbanken-logo')).not.toBeInTheDocument()
    expect(document.querySelector('title').textContent).toBe('DNB Logo')
  })

  it('should support spacing props', () => {
    render(<Logo top="2rem" />)

    const element = document.querySelector('.dnb-logo')
    const attributes = Array.from(element.attributes).map(
      (attr) => attr.name
    )

    expect(attributes).not.toContain('top')
    expect(element).toHaveClass(
      'dnb-logo dnb-logo--ui dnb-space__top--large',
      { exact: true }
    )
  })

  it('should have a certain set of HTML classes', () => {
    const { rerender } = render(<Logo />)

    expect(document.querySelector('span')).toHaveClass(
      'dnb-logo dnb-logo--ui',
      { exact: true }
    )

    rerender(<Logo svg={SbankenDefault} />)

    expect(document.querySelector('span')).toHaveClass(
      'dnb-logo dnb-logo--sbanken',
      { exact: true }
    )
  })

  it('should have a certain set of HTML attributes', () => {
    render(<Logo top="2rem" title="HTML title" />)

    const element = document.querySelector('.dnb-logo')
    const attributes = Array.from(element.attributes).map(
      (attr) => attr.name
    )

    expect(attributes).toEqual([
      'role',
      'aria-hidden',
      'class',
      'title',
      'alt',
    ])
  })

  it('should render a custom SVG and support height and color', () => {
    const CustomSvg = (props: SVGProps<SVGSVGElement>) => (
      <svg viewBox="0 0 10 10" {...props}>
        <circle cx="5" cy="5" r="5" />
      </svg>
    )

    render(<Logo svg={CustomSvg} height="48" color="tomato" />)

    const svg = document.querySelector('svg')
    expect(svg).toBeInTheDocument()
    expect(svg).toHaveAttribute('height', '48')
    expect(svg).toHaveAttribute('color', 'tomato')

    expect(document.querySelector('.dnb-logo')).toBeInTheDocument()
  })

  it('should render alt/title given in custom SVG', () => {
    const CustomSvg = ({
      alt,
      ...props
    }: SVGProps<SVGSVGElement> & { alt?: ReactNode }) => (
      <svg viewBox="0 0 10 10" {...props}>
        <title>{alt}</title>
        <circle cx="5" cy="5" r="5" />
      </svg>
    )
    CustomSvg.alt = 'Custom SVG'

    render(<Logo svg={CustomSvg} />)

    const svg = document.querySelector('svg')
    expect(svg.querySelector('title')).toHaveTextContent('Custom SVG')
  })

  it('should render a custom SVG when provided as an element', () => {
    const CustomSvg = (props: SVGProps<SVGSVGElement>) => (
      <svg viewBox="0 0 10 10" {...props}>
        <rect width="10" height="10" />
      </svg>
    )

    render(<Logo svg={<CustomSvg />} width="24" />)

    const svg = document.querySelector('svg')
    expect(svg).toBeInTheDocument()
    expect(svg).toHaveAttribute('width', '24')
  })

  it('should export Carnegie logo', () => {
    render(<Logo svg={CarnegieDefault} height="24" />)

    const svg = document.querySelector('svg')
    expect(svg).toHaveAttribute('height', '24')
    expect(svg).toBeInTheDocument()
    expect(svg.querySelector('title')).toHaveTextContent('DNB Carnegie')
  })

  it('should keep the original viewBox on the svg', () => {
    const SvgFactory = (props) => (
      <svg viewBox="0 0 10 10" {...props}>
        <circle cx="5" cy="5" r="5" />
      </svg>
    )
    render(<Logo height="96" svg={SvgFactory} />)

    const svg = document.querySelector('svg')
    expect(svg).toBeInTheDocument()
    expect(svg).toHaveAttribute('viewBox', '0 0 10 10')
    expect(svg).toHaveAttribute('height', '96')
  })

  it('should not forward non-DOM props to svg', () => {
    const CustomSvg = (
      props: SVGProps<SVGSVGElement> & {
        propMapping?: unknown
        colorScheme?: string
      }
    ) => {
      return (
        <svg viewBox="0 0 10 10" {...props}>
          <circle cx="5" cy="5" r="5" />
        </svg>
      )
    }

    // Provide a pre-constructed element with forbidden props present
    const element = <CustomSvg propMapping={{ a: 1 }} colorScheme="dark" />
    render(<Logo svg={element} />)

    const svg = document.querySelector('svg')
    expect(svg).toBeInTheDocument()
    expect(svg.hasAttribute('propMapping')).toBe(false)
    expect(svg.hasAttribute('colorScheme')).toBe(false)
  })

  it('should not forward non-DOM props when svg is a theme factory', () => {
    const SvgFactory = (props) => (
      <svg viewBox="0 0 10 10" {...props}>
        <circle cx="5" cy="5" r="5" />
      </svg>
    )
    render(<Logo svg={SvgFactory} />)

    const svg = document.querySelector('svg')
    expect(svg).toBeInTheDocument()
    // Ensure known problematic keys are not present
    expect(svg.hasAttribute('isUi')).toBe(false)
  })

  it('passes the resolved brand to a custom svg factory', () => {
    let receivedTheme: UseThemeReturn = null
    const SvgFactory = (theme: UseThemeReturn) => {
      receivedTheme = theme
      return DnbDefault
    }

    render(
      <Provider theme={{ brand: 'sbanken' }}>
        <Logo svg={SvgFactory} />
      </Provider>
    )

    expect(receivedTheme).toMatchObject({
      brand: 'sbanken',
      name: 'sbanken',
      isSbanken: true,
      isUi: false,
    })
  })

  it('resolves brand from the deprecated name for a custom svg factory', () => {
    let receivedTheme: UseThemeReturn = null
    const SvgFactory = (theme: UseThemeReturn) => {
      receivedTheme = theme
      return EiendomDefault
    }

    render(
      <Provider theme={{ name: 'eiendom' }}>
        <Logo svg={SvgFactory} />
      </Provider>
    )

    expect(receivedTheme).toMatchObject({
      brand: 'eiendom',
      name: 'eiendom',
      isEiendom: true,
    })
  })

  it('applies the theme brand class for a custom svg without a brand marker', () => {
    const PlainSvg = (props) => (
      <svg viewBox="0 0 10 10" {...props}>
        <circle cx="5" cy="5" r="5" />
      </svg>
    )

    render(
      <Provider theme={{ brand: 'sbanken' }}>
        <Logo svg={PlainSvg} />
      </Provider>
    )

    expect(document.querySelector('.dnb-logo')).toHaveClass(
      'dnb-logo--sbanken'
    )
  })

  describe('Logo accessibility', () => {
    it('should validate with ARIA rules', async () => {
      const Comp = render(<Logo aria-label="DNB Logo" />)
      expect(await axeComponent(Comp)).toHaveNoViolations()
    })
  })

  describe('Logo SVG fill colors', () => {
    it.each(['light', 'dark'] as const)(
      'uses the action color token for the Birdhouse logo in %s mode',
      (colorScheme) => {
        render(
          <Provider theme={{ brand: 'birdhouse', colorScheme }}>
            <Logo
              svg={(theme) =>
                theme.isEiendom ? EiendomDefault : DnbDefault
              }
            />
          </Provider>
        )

        expect(document.querySelector('svg')).toHaveAttribute(
          'fill',
          'var(--token-color-icon-action)'
        )
      }
    )

    it('preserves an explicit Birdhouse logo fill', () => {
      render(
        <Provider theme={{ brand: 'birdhouse' }}>
          <EiendomDefault fill="tomato" />
        </Provider>
      )

      expect(document.querySelector('svg')).toHaveAttribute(
        'fill',
        'tomato'
      )
    })

    it('should use correct fill in light mode for DnbDefault', () => {
      render(<Logo svg={DnbDefault} />)

      const svg = document.querySelector('svg')
      expect(svg).toHaveAttribute('fill', '#006c6c')
    })

    it('should use correct fill in dark mode for DnbDefault', () => {
      render(
        <Theme colorScheme="dark">
          <Logo svg={DnbDefault} />
        </Theme>
      )

      const svg = document.querySelector('svg')
      expect(svg).toHaveAttribute('fill', '#ffffe8')
    })

    it('should use correct fill in light mode for EiendomDefault', () => {
      render(<Logo svg={EiendomDefault} />)

      const svg = document.querySelector('svg')
      expect(svg).toHaveAttribute('fill', '#14555a')
    })

    it('should use correct fill in dark mode for EiendomDefault', () => {
      render(
        <Theme colorScheme="dark">
          <Logo svg={EiendomDefault} />
        </Theme>
      )

      const svg = document.querySelector('svg')
      expect(svg).toHaveAttribute('fill', logoColors.eiendom.dark)
    })

    it('should use correct fill in light mode for SbankenDefault', () => {
      render(<Logo svg={SbankenDefault} />)

      const svg = document.querySelector('svg')
      expect(svg).toHaveAttribute('fill', logoColors.sbanken.light)
    })

    it('should use correct fill in dark mode for SbankenDefault', () => {
      render(
        <Theme colorScheme="dark">
          <Logo svg={SbankenDefault} />
        </Theme>
      )

      const svg = document.querySelector('svg')
      expect(svg).toHaveAttribute('fill', logoColors.sbanken.dark)
    })

    it('should use correct fill in light mode for SbankenCompact', () => {
      render(<Logo svg={SbankenCompact} />)

      const svg = document.querySelector('svg')
      expect(svg).toHaveAttribute('fill', logoColors.sbanken.light)
    })

    it('should use correct fill in dark mode for SbankenCompact', () => {
      render(
        <Theme colorScheme="dark">
          <Logo svg={SbankenCompact} />
        </Theme>
      )

      const svg = document.querySelector('svg')
      expect(svg).toHaveAttribute('fill', logoColors.sbanken.dark)
    })

    it('should use correct fill in light mode for SbankenHorizontal', () => {
      render(<Logo svg={SbankenHorizontal} />)

      const svg = document.querySelector('svg')
      expect(svg).toHaveAttribute('fill', logoColors.sbanken.light)
    })

    it('should use correct fill in dark mode for SbankenHorizontal', () => {
      render(
        <Theme colorScheme="dark">
          <Logo svg={SbankenHorizontal} />
        </Theme>
      )

      const svg = document.querySelector('svg')
      expect(svg).toHaveAttribute('fill', logoColors.sbanken.dark)
    })

    it('should use correct fill in light mode for CarnegieDefault', () => {
      render(<Logo svg={CarnegieDefault} />)

      const svg = document.querySelector('svg')
      expect(svg).toHaveAttribute('fill', logoColors.carnegie.light)
    })

    it('should use light fill in dark mode for CarnegieDefault since it only supports light mode', () => {
      render(
        <Theme colorScheme="dark">
          <Logo svg={CarnegieDefault} />
        </Theme>
      )

      const svg = document.querySelector('svg')
      expect(svg).toHaveAttribute('fill', logoColors.carnegie.light)
    })

    it('should allow overriding fill via the fill prop', () => {
      render(<SbankenDefault fill="tomato" />)

      const svg = document.querySelector('svg')
      expect(svg).toHaveAttribute('fill', 'tomato')
    })

    it('should allow overriding fill in dark mode via the fill prop', () => {
      render(
        <Theme colorScheme="dark">
          <SbankenDefault fill="tomato" />
        </Theme>
      )

      const svg = document.querySelector('svg')
      expect(svg).toHaveAttribute('fill', 'tomato')
    })
  })

  describe('server rendering and hydration', () => {
    afterEach(() => {
      delete globalThis.__eufemiaColorScheme
    })

    async function hydrate(
      app: () => ReactElement,
      clientColorScheme?: 'light' | 'dark',
      clientApp: () => ReactElement = app
    ) {
      const container = document.createElement('div')
      container.innerHTML = renderToString(app())
      document.body.appendChild(container)
      const serverFill = container
        .querySelector('svg')
        .getAttribute('fill')

      if (clientColorScheme) {
        // Run the documented color scheme scripts before hydration
        globalThis.__eufemiaColorScheme = clientColorScheme
        new Function(getContentScript())()
      }

      const matchMediaOriginal = window.matchMedia
      window.matchMedia = vi.fn().mockImplementation((query) => ({
        media: query,
        matches: clientColorScheme === 'dark',
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
      }))
      const consoleError = vi
        .spyOn(console, 'error')
        .mockImplementation(() => {})
      const recoverableError = vi.fn()
      let root: ReturnType<typeof hydrateRoot>
      await act(async () => {
        root = hydrateRoot(container, clientApp(), {
          onRecoverableError: recoverableError,
        })
      })
      const hydratedFill = container
        .querySelector('svg')
        .getAttribute('fill')

      await act(async () => {
        root.render(clientApp())
      })
      const rerenderedFill = container
        .querySelector('svg')
        .getAttribute('fill')

      const errors = [
        ...consoleError.mock.calls,
        ...recoverableError.mock.calls,
      ]
      consoleError.mockRestore()
      await act(async () => root.unmount())
      window.matchMedia = matchMediaOriginal
      container.remove()

      return { serverFill, hydratedFill, rerenderedFill, errors }
    }

    it.each([
      ['DnbDefault', DnbDefault, logoColors.dnb],
      ['EiendomDefault', EiendomDefault, logoColors.eiendom],
      ['SbankenDefault', SbankenDefault, logoColors.sbanken],
      ['SbankenCompact', SbankenCompact, logoColors.sbanken],
      ['SbankenHorizontal', SbankenHorizontal, logoColors.sbanken],
    ])(
      'uses the dark fill of %s after hydration when colorScheme="auto" resolves to dark',
      async (_name, svg, colors) => {
        const result = await hydrate(
          () => (
            <Theme colorScheme="auto">
              <Logo svg={svg} height="40" />
            </Theme>
          ),
          'dark'
        )

        expect(result.serverFill).toBe(colors.light)
        expect(result.hydratedFill).toBe(colors.dark)
        expect(result.rerenderedFill).toBe(colors.dark)
        expect(result.errors).toEqual([])
      }
    )

    it('uses the dark fill without hydration warnings inside a Suspense boundary', async () => {
      const DnbLogo = () => <Logo height="40" />
      const LazyDnbLogo = lazy(async () => ({ default: DnbLogo }))
      const app = (Content: ComponentType) => (
        <Theme colorScheme="auto">
          <Suspense fallback={null}>
            <Content />
          </Suspense>
        </Theme>
      )

      const result = await hydrate(
        () => app(DnbLogo),
        'dark',
        () => app(LazyDnbLogo)
      )

      expect(result.serverFill).toBe(logoColors.dnb.light)
      expect(result.hydratedFill).toBe(logoColors.dnb.dark)
      expect(result.rerenderedFill).toBe(logoColors.dnb.dark)
      expect(result.errors).toEqual([])
    })

    it('forwards a ref to the svg element', () => {
      const ref = createRef<SVGSVGElement>()
      render(
        <Theme colorScheme="dark">
          <DnbDefault ref={ref} />
        </Theme>
      )

      expect(ref.current).toBe(document.querySelector('svg'))
      expect(ref.current).toHaveAttribute('fill', logoColors.dnb.dark)
    })

    it('keeps the light fill when colorScheme="auto" resolves to light', async () => {
      const result = await hydrate(
        () => (
          <Theme colorScheme="auto">
            <Logo height="40" />
          </Theme>
        ),
        'light'
      )

      expect(result.hydratedFill).toBe(logoColors.dnb.light)
      expect(result.rerenderedFill).toBe(logoColors.dnb.light)
      expect(result.errors).toEqual([])
    })

    it('keeps the dark fill of an explicit colorScheme="dark" without hydration warnings', async () => {
      const result = await hydrate(() => (
        <Theme colorScheme="dark">
          <Logo height="40" />
        </Theme>
      ))

      expect(result.serverFill).toBe(logoColors.dnb.dark)
      expect(result.hydratedFill).toBe(logoColors.dnb.dark)
      expect(result.rerenderedFill).toBe(logoColors.dnb.dark)
      expect(result.errors).toEqual([])
    })

    it('keeps the fill prop when colorScheme="auto" resolves to dark', async () => {
      const result = await hydrate(
        () => (
          <Theme colorScheme="auto">
            <SbankenDefault fill="tomato" />
          </Theme>
        ),
        'dark'
      )

      expect(result.hydratedFill).toBe('tomato')
      expect(result.rerenderedFill).toBe('tomato')
      expect(result.errors).toEqual([])
    })

    it('keeps the light fill of CarnegieDefault when colorScheme="auto" resolves to dark', async () => {
      const result = await hydrate(
        () => (
          <Theme colorScheme="auto">
            <Logo svg={CarnegieDefault} />
          </Theme>
        ),
        'dark'
      )

      expect(result.hydratedFill).toBe(logoColors.carnegie.light)
      expect(result.errors).toEqual([])
    })
  })
})

describe('Logo scss', () => {
  it('should match style dependencies css', () => {
    const css = loadScss(require.resolve('../style/deps.scss'))
    expect(css).toMatchSnapshot()
  })
})
