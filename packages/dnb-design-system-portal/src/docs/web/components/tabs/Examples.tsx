/**
 * UI lib Component Example
 *
 */

import {
  Children,
  isValidElement,
  Suspense,
  useSyncExternalStore,
} from 'react'
import ComponentBox from '../../../../shared/tags/ComponentBox'

import Input from '@dnb/eufemia/src/components/input/Input'
import styled from '@emotion/styled'
import { Tabs, Section, H2, P, Chip, Badge } from '@dnb/eufemia/src'
import type { ReactNode } from 'react'

// In-memory location for the reach-router example, so the demo does not navigate the portal
let demoPathname = '/'
const demoListeners = new Set<() => void>()

const navigate = (to: string) => {
  demoPathname = to
  demoListeners.forEach((listener) => listener())
}

const subscribe = (listener: () => void) => {
  demoListeners.add(listener)
  return () => {
    demoListeners.delete(listener)
  }
}

const useLocation = () => {
  const pathname = useSyncExternalStore(
    subscribe,
    () => demoPathname,
    () => demoPathname
  )
  return { pathname }
}

const Router = ({ children }: { children: ReactNode }) => {
  const { pathname } = useLocation()
  const routes = Children.toArray(children).filter(
    isValidElement<{
      path?: string
      default?: boolean
    }>
  )

  return (
    routes.find((route) => route.props.path === pathname) ??
    routes.find((route) => route.props.default) ??
    null
  )
}

export const TabsExampleContentOutside = () => (
  <Wrapper>
    <ComponentBox>
      <Tabs
        id="unique-linked-id"
        data={[
          {
            title: 'One',
            key: 'one',
          },
          {
            title: 'Two',
            key: 'two',
          },
        ]}
      />

      <Tabs.Content id="unique-linked-id" key="unique-linked-key">
        {({ key }) => {
          return <H2>{key}</H2>
        }}
      </Tabs.Content>
    </ComponentBox>
  </Wrapper>
)

export const TabsExampleContentObject = () => (
  <Wrapper>
    <ComponentBox
      scope={{ exampleContent }}
      data-visual-test="tabs-tablist"
    >
      <Tabs
        data={[
          { title: 'First', key: 'first' },
          { title: 'Second', key: 'second' },
          { title: 'Third', key: 'third', disabled: true },
          { title: 'Fourth', key: 'fourth' },
        ]}
      >
        {exampleContent /* See Example Content below */}
      </Tabs>
    </ComponentBox>
  </Wrapper>
)

export const TabsExampleKeepInDOM = () => (
  <Wrapper>
    <ComponentBox data-visual-test="tabs-open-on-find">
      <>
        <Tabs keepInDOM contentStyle="information">
          <Tabs.Content title="Tab 1" key="first">
            <H2>Content 1</H2>
          </Tabs.Content>
          <Tabs.Content title="Tab 2" key="second">
            <div
              style={{
                height: '10rem',
                display: 'flex',
                alignItems: 'flex-end',
              }}
            >
              <H2 id="open-on-find-tab-match">Content 2</H2>
            </div>
          </Tabs.Content>
          <Tabs.Content title="Tab 3" key="third">
            <div
              style={{
                height: '20rem',
                display: 'flex',
                alignItems: 'flex-end',
              }}
            >
              <H2>Content 3</H2>
            </div>
          </Tabs.Content>
        </Tabs>
        <P top>Smile at me 📸</P>
      </>
    </ComponentBox>
  </Wrapper>
)

export const TabsExampleUsingData = () => (
  <Wrapper>
    <ComponentBox
      data-visual-test="tabs-clickhandler"
      scope={{ exampleContent }}
    >
      <Tabs
        data={{
          first: {
            title: 'First',
            // See Example Content below
            content: exampleContent.first,
          },
          second: {
            title: 'Second',
            // See Example Content below
            content: exampleContent.second,
          },
        }}
        // Only use "onClick" if you really have to
        onClick={({ selectedKey }) => {
          console.log('onClick', selectedKey)
        }}
        // Preferred way to listen on changes
        onChange={({ selectedKey }) => {
          console.log('onChange', selectedKey)
        }}
      />
    </ComponentBox>
  </Wrapper>
)

export const TabsExampleScrollable = () => (
  <Wrapper>
    <ComponentBox
      data-visual-test="tabs-tablist-scrollable"
      scope={{ manyTabs, manyTabsContent }}
    >
      <Tabs selectedKey="second" data={manyTabs}>
        {manyTabsContent}
      </Tabs>
    </ComponentBox>
  </Wrapper>
)

export const TabsExampleDisabledWithTooltip = () => (
  <Wrapper>
    <ComponentBox data-visual-test="tabs-disabled-tooltip">
      <Tabs
        data={[
          { title: 'Overview', key: 'overview' },
          { title: 'Analysis', key: 'analysis' },
          {
            title: 'Holdings',
            key: 'holdings',
            disabled: true,
            tooltip: 'Coming soon',
          },
          { title: 'Dividends', key: 'dividends' },
        ]}
      />
    </ComponentBox>
  </Wrapper>
)

export const TabsExampleLeftAligned = () => (
  <Wrapper>
    <ComponentBox data-visual-test="tabs-section-styles">
      <Tabs tabsStyle="information" contentStyle="information">
        <Tabs.Content title="First" key="first">
          <Section innerSpace={{ block: 'large' }} top bottom>
            <H2 top={0} bottom>
              First
            </H2>
          </Section>
        </Tabs.Content>
        <Tabs.Content title="Second" key="second">
          <Section innerSpace={{ block: 'large' }} top bottom>
            <H2 top={0} bottom>
              Second
            </H2>
          </Section>
        </Tabs.Content>
      </Tabs>
    </ComponentBox>
  </Wrapper>
)

export const TabsExampleHorizontallyAligned = () => (
  <ComponentBox
    data-visual-test="tabs-horizontally-aligned"
    scope={{ manyTabs }}
  >
    {() => {
      const FlexWrapper = styled.div`
        display: flex;
        flex-direction: row;
      `

      const LeftArea = styled.div`
        /* Ensure no-wrap */
        flex-shrink: 0;
      `
      const RightArea = styled.div`
        /* Ensure the tab bar is hidden outside this area */
        overflow: hidden;

        /* Ensure the focus ring is visible! (because of overflow: hidden) */
        margin: -2px;
        padding: 2px;
      `

      function TabsHorizontalAligned() {
        return (
          <FlexWrapper>
            <LeftArea>
              <Chip.Group value="first" aria-label="Example options">
                <Chip text="first" value="first" />
                <Chip text="second" value="second" />
              </Chip.Group>
            </LeftArea>

            <RightArea>
              <Tabs
                left
                noBorder
                selectedKey="first"
                id="unique-tabs-row"
                data={manyTabs}
              />
            </RightArea>
          </FlexWrapper>
        )
      }

      return <TabsHorizontalAligned />
    }}
  </ComponentBox>
)

export const TabsExampleMaxWidth = () => (
  <ComponentBox data-visual-test="tabs-max-width" scope={{ manyTabs }}>
    {() => {
      const MaxWidthWrapper = styled.div`
        max-width: 30rem;
      `

      function TabsMaxWidth() {
        return (
          <MaxWidthWrapper>
            <Tabs
              top
              noBorder
              selectedKey="fifth"
              id="unique-tabs-max-width"
              data={manyTabs}
            />
          </MaxWidthWrapper>
        )
      }

      return <TabsMaxWidth />
    }}
  </ComponentBox>
)

export const TabsExampleReachRouterNavigation = () => (
  <Wrapper>
    <ComponentBox scope={{ useLocation, Router, navigate }}>
      {() => {
        const Home = ({ path, default: d }) => <H2>Home</H2>
        const About = ({ path }) => <H2>About</H2>
        const Topics = ({ path }) => <H2>Topics</H2>

        const Component = () => {
          const { pathname } = useLocation()

          return (
            <Tabs
              data={[
                { title: 'Home', key: '/' },
                { title: 'About', key: '/about' },
                { title: 'Topics', key: '/topics' },
              ]}
              selectedKey={pathname}
              onChange={({ key }) => navigate(String(key))}
              tabsStyle="information"
            >
              <Suspense fallback={<em>Loading ...</em>}>
                <Router>
                  <Home path="/" default />
                  <About path="/about" />
                  <Topics path="/topics" />
                </Router>
              </Suspense>
            </Tabs>
          )
        }

        return <Component />
      }}
    </ComponentBox>
  </Wrapper>
)

const exampleContent = {
  first: () => <h2 className="dnb-h--large">First</h2>,
  second: () => <Input label="Label">Focus me with next Tab key</Input>,
  third: () => (
    <>
      <p>Paragraph 1</p>
      <p>Paragraph 2</p>
    </>
  ),
  fourth: 'Fourth as a string only',
}

const manyTabs = [
  { title: 'First', key: 'first' },
  { title: 'Second', key: 'second' },
  { title: 'Third', key: 'third', disabled: true },
  { title: 'Fourth', key: 'fourth', selected: true },
  { title: 'Fifth', key: 'fifth' },
  { title: 'Sixth', key: 'sixth' },
  { title: 'Seventh', key: 'seventh' },
  { title: 'Eighth', key: 'eighth' },
  { title: 'Ninth', key: 'ninth' },
  { title: 'Tenth', key: 'tenth' },
]
const manyTabsContent = manyTabs.reduce((acc, { title, key }) => {
  acc[key] = title
  return acc
}, {})

const Wrapper = styled.div`
  .dnb-tabs {
    margin-top: 3rem;
  }
`

export const TabsNoBorder = () => (
  <Wrapper>
    <ComponentBox data-visual-test="tabs-no-border">
      <Tabs noBorder={true}>
        <Tabs.Content title="First" key="first">
          <H2 top={0} bottom>
            First
          </H2>
        </Tabs.Content>
        <Tabs.Content title="Second" key="second">
          <H2 top={0} bottom>
            Second
          </H2>
        </Tabs.Content>
      </Tabs>
    </ComponentBox>
  </Wrapper>
)

export const TabsNoBreakout = () => (
  <Wrapper>
    <ComponentBox data-visual-test="tabs-no-breakout">
      <Tabs breakout={false}>
        <Tabs.Content title="First" key="first">
          <H2 top={0} bottom>
            First
          </H2>
        </Tabs.Content>
        <Tabs.Content title="Second" key="second">
          <H2 top={0} bottom>
            Second
          </H2>
        </Tabs.Content>
      </Tabs>
    </ComponentBox>
  </Wrapper>
)

export const TabsSingleChildrenReactElement = () => (
  <Wrapper>
    <ComponentBox data-visual-test="tabs-single-children-react-element">
      <Tabs>
        <Tabs.Content title="First" key="first">
          <div>hello1</div>
        </Tabs.Content>
      </Tabs>
    </ComponentBox>
  </Wrapper>
)

export const TabsSingleElementData = () => (
  <Wrapper>
    <ComponentBox data-visual-test="tabs-single-element-data">
      <Tabs
        data={[{ title: 'First', key: 1, content: <div>hello1</div> }]}
      />
    </ComponentBox>
  </Wrapper>
)

export const TabsAlignProperty = () => (
  <Wrapper>
    <ComponentBox data-visual-test="tabs-align-property">
      <Tabs
        align="left"
        data={[
          {
            title: 'Left',
            key: 1,
            content: <H2>Content</H2>,
          },
        ]}
      />
      <Tabs
        align="center"
        data={[
          {
            title: 'Center',
            key: 1,
            content: <H2>Content</H2>,
          },
        ]}
      />

      <Tabs
        align="right"
        data={[
          {
            title: 'Right',
            key: 1,
            content: <H2>Content</H2>,
          },
        ]}
      />
    </ComponentBox>
  </Wrapper>
)

export const TabsExampleWithBadgeNotification = () => (
  <Wrapper>
    <ComponentBox data-visual-test="tabs-badge-notification">
      <Tabs
        data={[
          {
            title: 'First',
            key: 'first',
          },
          {
            title: 'Second',
            key: 'second',
          },
          {
            title: (
              <>
                Transaksjoner{' '}
                <Badge
                  content={1}
                  label="Transaksjoner"
                  variant="notification"
                  vertical="top"
                />
              </>
            ),
            key: 'transactions',
          },
        ]}
      />
    </ComponentBox>
  </Wrapper>
)
