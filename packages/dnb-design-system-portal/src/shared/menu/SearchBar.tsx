/**
 * SearchBar
 *
 */

import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react'
import type { KeyboardEvent, MouseEvent } from 'react'
import Search from '@dnb/eufemia/src/components/search/Search'
import { Provider, Translation } from '@dnb/eufemia/src/shared'
import Chip from '@dnb/eufemia/src/components/chip/Chip'
import type { SearchProps } from '@dnb/eufemia/src/components/search/Search'
import type {
  AutocompleteOnChangeParams,
  AutocompleteOnTypeParams,
} from '@dnb/eufemia/src/components/autocomplete/Autocomplete'
import { navigate } from 'portal-query'
import {
  panelClassStyle,
  toolbarClassStyle,
} from './SearchBar.module.scss'
import { isModifiedClickEvent } from '@dnb/eufemia/src/shared/helpers'
import { formatSearchResultMarkdown } from './SearchBarMarkdown'
import { markNextViewFromSearch } from '../../../vite/client/track-page-view'
import { loadPortalRoutes } from '../../../vite/client/load-portal-routes'
import type { PortalPlatform } from './MdxSidebarNavigation'
import type { SearchHit } from 'eufemia-portal-search/config'

const searchDocs = (query: string, platform: PortalPlatform) =>
  import('../../../vite/client/search-docs').then((module) =>
    module.searchDocs(query, platform)
  )

const searchInputId = 'portal-search'
const SearchUnavailableContext = createContext(false)

// Autocomplete stores the empty row content. Context keeps its message current.
function SearchEmptyMessage() {
  const unavailable = useContext(SearchUnavailableContext)
  return unavailable ? (
    'Search is temporarily unavailable. Try again.'
  ) : (
    <Translation id="Search.noOptions" />
  )
}

export const SearchBarInput = ({
  id = searchInputId,
  placeholder = 'Search ...',
  variant = 'compact',
  onQuery,
}: {
  id?: string
  placeholder?: string
  variant?: SearchProps['variant']
  onQuery?: (value: string) => boolean | void
} = {}) => {
  const searchRevision = useRef(0)
  const latestQuery = useRef<AutocompleteOnTypeParams>(null)
  const hideTimer = useRef<ReturnType<typeof setTimeout>>(undefined)
  const [status, setStatus] = useState<string>(null)
  const [searchUnavailable, setSearchUnavailable] = useState(false)
  const [platform, setPlatform] = useState<PortalPlatform>('web')

  useEffect(() => () => clearTimeout(hideTimer.current), [])

  const searchForQuery = (
    {
      value,
      setHidden,
      setVisible,
      showIndicator,
      showIndicatorItem,
      hideIndicator,
      showNoOptionsItem,
      updateData,
      debounce,
    }: AutocompleteOnTypeParams,
    platform: PortalPlatform,
    queryChanged = true
  ) => {
    const revision = ++searchRevision.current
    clearTimeout(hideTimer.current)
    setStatus(null)
    setSearchUnavailable(false)
    if (queryChanged && onQuery?.(value)) {
      hideTimer.current = setTimeout(() => {
        if (revision === searchRevision.current) {
          searchRevision.current++
          setHidden()
          hideIndicator()
        }
      }, 1500)
    }
    if (!value.trim()) {
      setHidden()
      hideIndicator()
      updateData([])
      return
    }
    if (!queryChanged) {
      showIndicatorItem()
    }

    debounce(
      (params) => {
        const { value, revision, platform } = params as {
          value: string
          revision: number
          platform: PortalPlatform
        }
        if (revision !== searchRevision.current) {
          return
        }
        searchDocs(value, platform)
          .then((hits) => {
            if (revision !== searchRevision.current) {
              return
            }
            if (document.activeElement?.id === id) {
              setVisible()
            }
            updateData(hits.map(toSearchOption))
            hideIndicator()
            if (hits.length === 0) {
              showNoOptionsItem()
            }
          })
          .catch(() => {
            if (revision !== searchRevision.current) {
              return
            }
            updateData([])
            setSearchUnavailable(true)
            hideIndicator()
            showNoOptionsItem()
          })
      },
      { value, revision, platform }
    )
    showIndicator()
  }

  const onChangeHandler = ({
    data,
    emptyData,
    setHidden,
    event,
  }: AutocompleteOnChangeParams) => {
    try {
      const hit =
        data && typeof data === 'object' && 'hit' in data && data.hit
      if (
        !hit ||
        typeof hit.url !== 'string' ||
        !/^\/(?![/\\])[^\\\r\n\t]*$/.test(hit.url)
      ) {
        return // stop here
      }

      handleSearchResultNavigation({
        event: event as unknown as SearchResultNavigationArgs['event'],
        url: hit.url,
        setHidden,
        emptyData,
      })
    } catch (e) {
      setStatus(e instanceof Error ? e.message : String(e))
    }
  }

  const onFocusHandler = () => {
    void loadPortalRoutes().catch(() => undefined)
  }

  return (
    <Provider locale="en-GB">
      <SearchUnavailableContext value={searchUnavailable}>
        <Search.Panel
          id={id}
          variant={variant}
          shortcut
          className="portal-search"
          mode="async"
          search={{ filter: false }}
          align={variant === 'compact' ? 'right' : 'left'}
          panelDescription="Documentation results with a platform filter. While the search input is focused, use the arrow keys to browse results and Enter to open a section. Press Tab to reach the platform chips, then use the arrow keys to change platform. Press Shift+Tab to return, or Escape to close the panel."
          popoverProps={{
            fixedPosition: variant === 'compact',
            placement: 'bottom',
            autoAlignMode: variant === 'compact' ? 'never' : 'initial',
            className: panelClassStyle,
          }}
          placeholder={placeholder}
          label="Search the Eufemia documentation"
          noOptions={<SearchEmptyMessage />}
          status={status}
          onType={(params) => {
            latestQuery.current = params
            searchForQuery(params, platform)
          }}
          onChange={onChangeHandler}
          onFocus={onFocusHandler}
          onClear={() => {
            clearTimeout(hideTimer.current)
            searchRevision.current++
            latestQuery.current = null
            setSearchUnavailable(false)
            onQuery?.('')
          }}
        >
          {({ results }) => (
            <>
              <div className={toolbarClassStyle}>
                <Chip.Group
                  aria-label="Search platform"
                  rowGap="x-small"
                  value={platform}
                  onChange={({ value }) => {
                    const nextPlatform = value as PortalPlatform
                    setPlatform(nextPlatform)
                    if (latestQuery.current) {
                      searchForQuery(
                        latestQuery.current,
                        nextPlatform,
                        false
                      )
                    }
                  }}
                >
                  <Chip value="web">Web</Chip>
                  <Chip value="ios">iOS</Chip>
                  <Chip value="android">Android</Chip>
                </Chip.Group>
              </div>
              {results}
            </>
          )}
        </Search.Panel>
      </SearchUnavailableContext>
    </Provider>
  )
}

function toSearchOption(hit: SearchHit) {
  const context = [
    ...(hit.pageTitle !== hit.title
      ? (hit.pageTitle?.split(' → ') ?? [])
      : []),
    ...(hit.headings ?? []),
  ]
    .filter(
      (heading, index, headings) =>
        heading && heading !== headings[index - 1]
    )
    .join(' → ')

  return {
    hit,
    content: [hit.title, context, hit.snippet]
      .map(formatSearchResultMarkdown)
      .filter(Boolean),
  }
}

type SearchResultNavigationArgs = {
  event?:
    | MouseEvent<HTMLElement>
    | KeyboardEvent<HTMLElement>
    | MouseEvent<HTMLAnchorElement | HTMLLinkElement>
  url: string
  setHidden?: () => void
  emptyData?: () => void
}

const handleSearchResultNavigation = ({
  event,
  url,
  setHidden,
  emptyData,
}: SearchResultNavigationArgs) => {
  const modifiedClick = isModifiedClickEvent(event)

  if (modifiedClick) {
    if (typeof window !== 'undefined') {
      window.open(url, '_blank', 'noopener')
    }
    setHidden?.()
    emptyData?.()
    return true
  }

  event?.preventDefault?.()
  setHidden?.()
  emptyData?.()
  markNextViewFromSearch()
  navigate(url)

  return true
}
