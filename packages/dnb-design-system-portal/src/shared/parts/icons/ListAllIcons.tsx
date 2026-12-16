/**
 * List all the Icons available
 */

import { Fragment, useMemo, useState, useSyncExternalStore } from 'react'
import type { HTMLAttributes } from 'react'
import { useLocation, useNavigate } from 'react-router'
import {
  Card,
  Flex,
  Grid,
  Icon,
  Input,
  CopyOnClick,
  Chip,
} from '@dnb/eufemia/src/components'
import { isSupportedFilled } from '@dnb/eufemia/src/components/icon/filledIconSet'
import { isSupportedAnimated } from '@dnb/eufemia/src/icons/animated/animatedIconSet'
import { P } from '@dnb/eufemia/src'
import { Provider } from '@dnb/eufemia/src/shared'
import { Hr } from '@dnb/eufemia/src/elements'
import * as PrimaryIcons from '@dnb/eufemia/src/icons/dnb/primary_icons'
import * as SecondaryIcons from '@dnb/eufemia/src/icons/dnb/secondary_icons'
import * as PrimaryIconsMedium from '@dnb/eufemia/src/icons/dnb/primary_icons_medium'
import * as SecondaryIconsMedium from '@dnb/eufemia/src/icons/dnb/secondary_icons_medium'
import AnimatedBell from '@dnb/eufemia/src/icons/animated/bell'
import AnimatedBellMedium from '@dnb/eufemia/src/icons/animated/bell_medium'
import AnimatedArrowRight from '@dnb/eufemia/src/icons/animated/arrow_right'
import AnimatedArrowRightMedium from '@dnb/eufemia/src/icons/animated/arrow_right_medium'
import AnimatedCheck from '@dnb/eufemia/src/icons/animated/check'
import AnimatedCheckMedium from '@dnb/eufemia/src/icons/animated/check_medium'
import AnimatedChevronLeft from '@dnb/eufemia/src/icons/animated/chevron_left'
import AnimatedChevronLeftMedium from '@dnb/eufemia/src/icons/animated/chevron_left_medium'
import AnimatedChevronRight from '@dnb/eufemia/src/icons/animated/chevron_right'
import AnimatedChevronRightMedium from '@dnb/eufemia/src/icons/animated/chevron_right_medium'
import AnimatedHome from '@dnb/eufemia/src/icons/animated/home'
import AnimatedHomeMedium from '@dnb/eufemia/src/icons/animated/home_medium'
import iconsMetaData from '@dnb/eufemia/src/icons/dnb/icons-meta.json'
import AutoLinkHeader from '../../tags/AutoLinkHeader'

const subscribe = () => () => undefined

const animatedIcons = {
  arrow_right: AnimatedArrowRight,
  bell: AnimatedBell,
  check: AnimatedCheck,
  chevron_left: AnimatedChevronLeft,
  chevron_right: AnimatedChevronRight,
  home: AnimatedHome,
}
const animatedIconsMedium = {
  arrow_right_medium: AnimatedArrowRightMedium,
  bell_medium: AnimatedBellMedium,
  check_medium: AnimatedCheckMedium,
  chevron_left_medium: AnimatedChevronLeftMedium,
  chevron_right_medium: AnimatedChevronRightMedium,
  home_medium: AnimatedHomeMedium,
}

export const getListOfIcons = (icons) => {
  return Object.entries(icons)
    .map(([iconName, Svg]) => {
      if (typeof Svg !== 'function') {
        return null
      }
      const meta = iconsMetaData?.[iconName]
        ? iconsMetaData[iconName]
        : { tags: [], created: Date.now() }

      return { iconName, Svg, ...meta }
    })
    .filter(Boolean)
    .sort((a, b) => {
      return a.created > b.created ? 1 : -1
    })
}

const groupByCategory = (sourceIcons) => {
  const cache = {}
  const categories = []
  sourceIcons.forEach((item) => {
    cache[item.category] = cache[item.category] || []
    cache[item.category].push(item)
  })
  Object.entries(cache).forEach(([category, icons]) => {
    const categoryName =
      category.charAt(0).toUpperCase() + category.slice(1)
    categories.push([categoryName, icons])
  })
  return categories
}

// Icon names use underscores: "arrow right" and "arrow-right" find "arrow_right"
const normalizeSearchValue = (value: string) =>
  value
    .trim()
    .toLowerCase()
    .replace(/[\s-]+/g, '_')

type Props = {
  groupBy?: string
  variant?: string
}

function IconList({ children, ...props }: HTMLAttributes<HTMLElement>) {
  return <Card.List {...props}>{children}</Card.List>
}

function IconPreviewItem({
  iconName,
  Svg,
  SvgMedium,
  tags,
  showAnimated,
  showFilled,
}) {
  return (
    <Card.ListItem center>
      <Card
        responsive={false}
        layoutEngine="css"
        align="center"
        gap="x-small"
        data-icon-animation-trigger
      >
        <Flex.Container
          layoutEngine="css"
          align="center"
          top="large"
          bottom="large"
          aria-hidden
        >
          <Icon
            icon={Svg}
            fill={showFilled}
            animateWhen={showAnimated ? 'hover' : undefined}
          />
          <Icon
            icon={SvgMedium}
            size="medium"
            fill={showFilled}
            animateWhen={showAnimated ? 'hover' : undefined}
          />
        </Flex.Container>

        <AutoLinkHeader level={3} size="medium" useSlug={iconName}>
          <CopyOnClick>{iconName}</CopyOnClick>
        </AutoLinkHeader>

        <P>{tags.length > 0 ? tags.join(', ') : '(no tags)'}</P>
      </Card>
    </Card.ListItem>
  )
}

export default function ListAllIcons(props: Props) {
  const { groupBy, variant } = props
  const { pathname, search, state } = useLocation()
  const navigate = useNavigate()
  const [filled, setShowFilled] = useState(false)
  const [query, setQuery] = useState('')

  // Hydrate the prerendered library before applying the visitor's filter.
  const isClient = useSyncExternalStore(
    subscribe,
    () => true,
    () => false
  )
  const showAnimated =
    isClient && new URLSearchParams(search).get('animated') === '1'
  const showFilled = filled && !showAnimated

  const setShowAnimated = (checked: boolean) => {
    const params = new URLSearchParams(search)
    if (checked) {
      params.set('animated', '1')
    } else {
      params.delete('animated')
    }
    void navigate(
      { pathname, search: params.toString(), hash: window.location.hash },
      { replace: true, state: { ...state, keepFocus: true } }
    )
  }

  const iconsToRender = useMemo(() => {
    let icons: typeof PrimaryIcons | typeof SecondaryIcons
    switch (variant) {
      case 'primary':
        icons = PrimaryIcons
        break

      case 'secondary':
        icons = SecondaryIcons
        break

      default:
        icons = { ...PrimaryIcons, ...SecondaryIcons }
        break
    }

    let all = getListOfIcons(icons)

    if (showAnimated) {
      all = all.filter(({ iconName }) => isSupportedAnimated(iconName))
    } else if (showFilled) {
      all = all.filter(({ iconName }) => isSupportedFilled(iconName))
    }

    const searchTerm = normalizeSearchValue(query)

    if (searchTerm) {
      all = all.filter(({ iconName, tags }) =>
        [iconName, ...tags].some((value) =>
          normalizeSearchValue(value).includes(searchTerm)
        )
      )
    }

    return all
  }, [variant, showAnimated, showFilled, query])

  const renderList = (icons) => (
    <Grid.Container
      element={IconList}
      columns={{ small: 2, medium: 2, large: 3 }}
      rowGap="small"
      columnGap="small"
    >
      {icons.map(({ iconName, Svg, variant, tags }) => {
        let SvgMedium = (
          variant === 'primary' ? PrimaryIconsMedium : SecondaryIconsMedium
        )[`${iconName}_medium`]

        if (showAnimated) {
          Svg = animatedIcons[iconName]
          SvgMedium = animatedIconsMedium[`${iconName}_medium`]
        }

        // remove duplications
        tags = tags.filter((item, index) => {
          if (item === iconName) {
            return false
          }
          return tags.indexOf(item) === index
        })

        return (
          <IconPreviewItem
            key={iconName}
            iconName={iconName}
            Svg={Svg}
            SvgMedium={SvgMedium}
            tags={tags}
            showAnimated={showAnimated}
            showFilled={showFilled}
          />
        )
      })}
    </Grid.Container>
  )

  const toggle = (
    <>
      <Hr bottom="medium" />
      <Flex.Horizontal align="center" wrap bottom="medium">
        <Flex.Item grow>
          <Input
            type="search"
            label="Search icons"
            labelSrOnly
            placeholder="Search icons"
            value={query}
            onChange={({ value }) => setQuery(value)}
            showClearButton
            stretch
          />
        </Flex.Item>
        <Chip
          checked={showFilled}
          onChange={({ checked }) => {
            setShowFilled(checked)
            if (showAnimated) {
              setShowAnimated(false)
            }
          }}
        >
          Show filled
        </Chip>
        <Chip
          checked={showAnimated}
          onChange={({ checked }) => {
            setShowAnimated(checked)
            setShowFilled(false)
          }}
        >
          Show animated
        </Chip>
      </Flex.Horizontal>
    </>
  )

  const hasNoResults = iconsToRender.length === 0

  // Keep the live region in the page, so screen readers announce the message
  const noResults = (
    <div role="status">
      {hasNoResults && (
        <P>
          No icons found{query.trim() ? ` for "${query.trim()}"` : ''}.
        </P>
      )}
    </div>
  )

  if (groupBy === 'category') {
    return (
      <Provider locale="en-GB">
        {toggle}
        {noResults}
        {groupByCategory(iconsToRender).map(([categoryName, icons]) => (
          <Fragment key={categoryName}>
            <AutoLinkHeader level={2} size="large" useSlug={categoryName}>
              {categoryName}
            </AutoLinkHeader>
            {renderList(icons)}
          </Fragment>
        ))}
      </Provider>
    )
  }

  return (
    <Provider locale="en-GB">
      {toggle}
      {noResults}
      {!hasNoResults && renderList(iconsToRender)}
    </Provider>
  )
}
