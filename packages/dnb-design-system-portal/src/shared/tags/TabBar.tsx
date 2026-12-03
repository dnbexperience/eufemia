/**
 * Inline Tag
 *
 */

import { useEffect, useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import { Button, Tabs } from '@dnb/eufemia/src/components'
import type { TabsTabElement } from '@dnb/eufemia/src/components/tabs/Tabs'
import { fullscreen as fullscreenIcon } from '@dnb/eufemia/src/icons'
import { tabsWrapperStyle, titleRowStyle } from './TabBar.module.scss'
import { Link } from './Anchor'
import { navigate } from 'portal-query'
import { defaultTabsValue } from './defaultValues'

type TabbarTabs = Array<{ title: string; key: string }>
type TabbarProps = {
  location: Location
  tabs: TabbarTabs
  defaultTabs?: TabbarTabs
  title: ReactNode
  hideTabs: Array<{ title: string }>
  rootPath: string
  children?: ReactNode
}

/**
 * The tabs a page shows, without the ones hidden in its frontmatter.
 */
export function getVisibleTabs(
  tabs: TabbarTabs | undefined,
  defaultTabs: TabbarTabs = defaultTabsValue,
  hideTabs?: Array<{ title: string }>
) {
  return (tabs || defaultTabs).filter(
    ({ title }) => !hideTabs?.find(({ title: t }) => t === title)
  )
}

export default function TabBar({
  location,
  title,
  hideTabs,
  rootPath,
  tabs,
  defaultTabs = defaultTabsValue,
  children,
}: TabbarProps) {
  const [wasFullscreen, setFullscreen] = useState(false)

  useEffect(() => {
    setFullscreen(/fullscreen/.test(location.search))
  }, [location.search])

  const cleanFullscreen = (s) =>
    s.replace(/\?fullscreen$|&fullscreen|fullscreen|\?$/, '')

  const openFullscreen = () => {
    setFullscreen(true)
  }

  const quitFullscreen = () => {
    setFullscreen(false)
  }

  const fullscreenPath = [
    location.pathname,
    location.search ? location.search + '&' : '?',
    'fullscreen',
    location.hash,
  ].join('')

  const quitFullscreenPath = [
    location.pathname,
    cleanFullscreen(location.search),
    location.hash,
  ].join('')

  const preparedTabs = useMemo(() => {
    return getVisibleTabs(tabs, defaultTabs, hideTabs).map(
      ({ key, ...rest }, index) => {
        const search = cleanFullscreen(location.search)
        // First tab links to the parent path instead of a sub-page
        const tabPath =
          index === 0
            ? ''
            : key.replace(rootPath, '').replace(/(\/+)$/, '')
        const pathname = [rootPath, tabPath].join('')
        const tabSearch = [
          search,
          wasFullscreen ? (search ? '&' : '?') + 'fullscreen' : '',
        ].join('')

        key = [rootPath, tabPath, tabSearch].join('')

        return {
          ...rest,
          key,
          to: { pathname, search: tabSearch, hash: '' },
        }
      }
    )
  }, [
    wasFullscreen,
    rootPath,
    defaultTabs,
    hideTabs,
    tabs,
    location.search,
  ])

  const selectedKey = [
    location.pathname.replace(/(\/+)$/, ''),
    cleanFullscreen(location.search),
    wasFullscreen
      ? (cleanFullscreen(location.search) ? '&' : '?') + 'fullscreen'
      : '',
  ].join('')

  const fullscreenButton = (
    <Button
      onClick={wasFullscreen ? quitFullscreen : openFullscreen}
      href={wasFullscreen ? quitFullscreenPath : fullscreenPath}
      // @ts-expect-error -- strictFunctionTypes
      element={Link}
      variant="tertiary"
      title={wasFullscreen ? 'Quit Fullscreen' : 'Fullscreen'}
      aria-label={wasFullscreen ? 'Quit Fullscreen' : 'Fullscreen'}
      icon={wasFullscreen ? 'close' : fullscreenIcon}
      className="fullscreen"
    />
  )

  // A single tab has nothing to switch to, so only the fullscreen button stays, next to the title
  if (preparedTabs.length < 2) {
    return (
      <div className={titleRowStyle} data-portal-page-title-row>
        {title}
        <div className="dnb-print-hidden">{fullscreenButton}</div>
      </div>
    )
  }

  return (
    <div className="dnb-tab-bar dnb-tabs">
      {title}
      <Tabs
        id="tab-bar"
        // @ts-expect-error -- navigate expects string, TabsSelectedKey includes number
        onOpenTabNavigationFn={navigate}
        tabElement={Link as unknown as TabsTabElement}
        data={preparedTabs}
        selectedKey={selectedKey}
        breakout={false}
        render={({ Wrapper, Content, TabsList, Tabs }) => {
          return (
            <Wrapper className={tabsWrapperStyle}>
              <TabsList className="dnb-print-hidden" data-portal-page-tabs>
                <Tabs />
                {fullscreenButton}
              </TabsList>
              {children}
              <Content />
            </Wrapper>
          )
        }}
      />
    </div>
  )
}

TabBar.ContentWrapper = ({ hasTabBar = true, ...props }) => (
  <Tabs.ContentWrapper
    id="tab-bar"
    contentInnerSpace={false}
    data-portal-page-content
    // Without a tab bar, the page content is not a tab panel
    role={hasTabBar ? 'tabpanel' : undefined}
    {...props}
  />
)
