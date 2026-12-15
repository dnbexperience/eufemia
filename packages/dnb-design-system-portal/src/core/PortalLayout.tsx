/**
 * MDX Template
 */

import { useMemo } from 'react'
import type { ReactNode } from 'react'
import useMediaQuery from '@dnb/eufemia/src/shared/useMediaQuery'
import { useFocusModeCode } from './FocusModeCodeContext'
import { MDXProvider } from '@mdx-js/react'
import { graphql, useStaticQuery } from 'portal-query'
import Layout from '../shared/parts/Layout'
import TabBar, { getVisibleTabs } from '../shared/tags/TabBar'
import AutoLinkHeader from '../shared/tags/AutoLinkHeader'
import PortalToc from '../shared/parts/PortalToc'
import pageLayoutStyles from './PortalLayout.module.scss'
import { defaultTabsValue } from '../shared/tags/defaultValues'
import { Link } from '../shared/tags/Anchor'
import tags from '../shared/tags'
import Heading, { resetLevels } from '@dnb/eufemia/src/components/Heading'
import { setPortalHeadData, usePortalHead } from './PortalHead'
import { Breadcrumb, Button, P } from '@dnb/eufemia/src'
import { Provider } from '@dnb/eufemia/src/shared'
import { edit as EditIcon } from '@dnb/eufemia/src/icons'
import PropertiesUsage from '../docs/_shared/_properties-usage.mdx'
import { resolveEditSourcePath } from './editSourcePath'
import { getSuggestEditUrl } from './suggestEdit'
import ChatExperimentalNotice from '../docs/web/patterns-and-extensions/chat/ExperimentalNotice'
import type { KnownFrontmatter } from '../../vite/client/plugins/portal-pages.shared'

const ContentWrapper = TabBar.ContentWrapper
const propertiesUsageTags = {
  ...tags,
  p: (props) => <P size="small" top="medium" bottom="medium" {...props} />,
}

export type PortalLayoutProps = {
  location: Location
  pageContext: { frontmatter: KnownFrontmatter; fullscreen?: boolean }
  children: ReactNode
}

export default function PortalLayout(props: PortalLayoutProps) {
  const { pageContext, location, children } = props
  // Render the outline first on the server, so it is parsed before the
  // content that the mobile layout shows below it.
  const desktopToc = useMediaQuery({ when: { min: 'large' } })

  const data = useStaticQuery(graphql`
    query {
      allMdx {
        edges {
          node {
            fields {
              slug
              sourcePath
            }
            frontmatter {
              title
              contentTitle
              description
              fullscreen
              printLayout
              hideToc
              tocDepth
              showTabs
              hideEditLink
              hidePropertiesUsage
              breadcrumb {
                text
                href
              }
              hideTabs {
                title
              }
              tabs {
                title
                key
              }
            }
            siblings {
              fields {
                slug
              }
              frontmatter {
                menuTitle
                hideInMenu
                title
                description
                fullscreen
                printLayout
                hideToc
                tocDepth
                showTabs
                hideEditLink
                breadcrumb {
                  text
                  href
                }
                hideTabs {
                  title
                }
                tabs {
                  title
                  key
                }
              }
            }
          }
        }
      }
    }
  `)

  const slug = location.pathname.replace(/^\/|\/$/g, '')
  const mdxEdges = data.allMdx.edges
  const pageMdx = useMemo(() => {
    return mdxEdges.find(({ node }) => {
      return slug === node.fields.slug
    })
  }, [mdxEdges, slug])?.node

  const mdxParents = pageMdx?.siblings
  const parentMdx = mdxParents?.[0]
  const parentFm = parentMdx?.frontmatter || {}
  const pageFm = pageMdx?.frontmatter || {}
  const fmData = Object.entries(parentFm).reduce(
    (acc, [key, value]) => {
      if (acc[key] === undefined) {
        acc[key] = value
      }
      return acc
    },
    { ...pageFm }
  )

  // For tab pages without their own title, construct a title like "ComponentName → TabName"
  const headData = {
    title: pageFm.title ?? pageFm.contentTitle ?? fmData.title,
    description: fmData.description,
  }
  if (!pageFm.title && pageFm.showTabs && parentFm.title) {
    const tabs = fmData.tabs || defaultTabsValue
    const currentTabKey = slug.split('/').pop()
    // Keys can be relative (`/properties`) or full paths, like TabBar accepts
    const currentTab = tabs.find(
      ({ key }) => key.split('/').filter(Boolean).pop() === currentTabKey
    )
    if (currentTab?.title) {
      headData.title = `${parentFm.title} → ${currentTab.title}`
      if (!pageFm.description && parentFm.description) {
        headData.description = `${currentTab.title} for ${parentFm.title}. ${parentFm.description}`
      }
    }
  }

  // Ensure heading levels are reset before each page renders
  resetLevels(1)

  usePortalHead(headData)

  const tabsFromParent = Boolean(!pageFm.title && pageFm.showTabs)
  const hideToc =
    pageFm.hideToc ?? (tabsFromParent ? parentFm.hideToc : undefined)
  const tocDepth =
    pageFm.tocDepth ?? (tabsFromParent ? parentFm.tocDepth : undefined)

  const rootPath =
    '/' +
    (tabsFromParent ? parentMdx?.fields?.slug : pageMdx?.fields?.slug)
  const fullscreen = Boolean(fmData?.fullscreen) || pageContext?.fullscreen

  const { focusModeCodeId } = useFocusModeCode()
  const codeFocusMode = focusModeCodeId !== null

  const renderTitle =
    pageFm.contentTitle ?? (tabsFromParent ? fmData.title : pageFm.title)
  const titleNode = renderTitle ? (
    <AutoLinkHeader className="dnb-no-focus" level={1}>
      {renderTitle}
    </AutoLinkHeader>
  ) : undefined

  if (!pageMdx?.frontmatter) {
    return <>{children}</> // looks like it was not a MDX, so we just return children
  }

  const editSourcePath = resolveEditSourcePath(
    pageMdx,
    mdxEdges.map(({ node }) => node)
  )

  // Share frontmatter in pageContext during SSR/SSG
  if (pageContext?.frontmatter) {
    setPortalHeadData(pageContext, headData)
  }

  const toc = !hideToc && (
    <div
      key="toc"
      className={
        pageLayoutStyles['content-grid__sidebar'] + ' dnb-print-hidden'
      }
      id="content-grid-sidebar"
    >
      <PortalToc pathname={location.pathname} maxDepth={tocDepth} />
    </div>
  )
  const content = (
    <div
      key="content"
      className={pageLayoutStyles['content-grid__content']}
    >
      <Heading.Level reset={2}>
        <Content
          sourcePath={editSourcePath}
          pagePath={`${location.pathname}${location.hash || ''}`}
          showEditLink={!fmData.hideEditLink}
          hasTabBar={
            Boolean(pageFm.showTabs) &&
            getVisibleTabs(
              fmData.tabs,
              fmData.defaultTabs,
              fmData.hideTabs
            ).length > 1
          }
          showPropertiesUsage={
            !pageFm.hidePropertiesUsage &&
            slug.startsWith('web/') &&
            slug.endsWith('/properties')
          }
        >
          {!codeFocusMode &&
            (slug === 'web/patterns-and-extensions/chat' ||
              slug.startsWith('web/patterns-and-extensions/chat/')) && (
              <ChatExperimentalNotice />
            )}
          {children}
        </Content>
      </Heading.Level>
    </div>
  )

  return (
    <Layout
      key="layout"
      location={location}
      fullscreen={fullscreen}
      printLayout={fmData.printLayout}
    >
      {codeFocusMode ? (
        <Content>{children}</Content>
      ) : (
        <div
          className={`${pageLayoutStyles['content-grid']} ${
            hideToc ? pageLayoutStyles['content-grid--without-toc'] : ''
          }`}
        >
          <div
            className={pageLayoutStyles['content-grid__header']}
            id="content-grid-header"
          >
            <Provider locale="en-GB">
              {fmData.breadcrumb && (
                <Breadcrumb
                  key="breadcrumb"
                  top="large"
                  className="dnb-print-hidden"
                >
                  {fmData.breadcrumb.map((item, i, a) => {
                    return (
                      <Breadcrumb.Item
                        key={item.href}
                        variant={
                          (i === a.length - 1 && 'current') ||
                          (i === 0 && 'home') ||
                          null
                        }
                        // @ts-expect-error -- strictFunctionTypes
                        element={Link}
                        text={item.text}
                        href={item.href}
                      />
                    )
                  })}
                </Breadcrumb>
              )}

              {pageFm.showTabs ? (
                <TabBar
                  key="tab-bar"
                  location={location}
                  rootPath={rootPath}
                  title={titleNode}
                  tabs={fmData.tabs}
                  defaultTabs={fmData.defaultTabs}
                  hideTabs={fmData.hideTabs}
                />
              ) : (
                titleNode
              )}
            </Provider>
          </div>

          {desktopToc ? [content, toc] : [toc, content]}
        </div>
      )}
    </Layout>
  )
}

function Content({
  sourcePath = undefined,
  pagePath = undefined,
  showEditLink = false,
  showPropertiesUsage = false,
  hasTabBar = false,
  children,
}) {
  return (
    <ContentWrapper hasTabBar={hasTabBar}>
      {showPropertiesUsage && (
        <MDXProvider components={propertiesUsageTags}>
          <PropertiesUsage />
        </MDXProvider>
      )}

      <MDXProvider components={tags}>{children}</MDXProvider>

      {showEditLink && (
        <Button
          variant="secondary"
          text="Suggest an edit"
          className="dnb-print-hidden"
          icon={EditIcon}
          iconPosition="left"
          href={getSuggestEditUrl(pagePath, sourcePath)}
          top="large"
          bottom="large"
        />
      )}
    </ContentWrapper>
  )
}
