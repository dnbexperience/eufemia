import {
  Search,
  Flex,
  Chip,
  Menu,
  P,
  Button,
  ToggleButton,
} from '@dnb/eufemia/src'
import { useRef, useState } from 'react'
import styled from '@emotion/styled'
import ComponentBox from '../../../../shared/tags/ComponentBox'

// Matches the filter area of the Figma Search panel.
const PanelToolbar = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem;

  padding: 1rem;

  background-color: var(--token-color-background-neutral-subtle);
  border-bottom: 0.0625rem solid var(--token-color-stroke-neutral-subtle);
`

const PanelHeader = styled(PanelToolbar)`
  padding-block: 0.5rem;
`

const PanelFooter = styled.div`
  padding: 0.5rem 1rem;
  border-top: 0.0625rem solid var(--token-color-stroke-neutral-subtle);
`

export const SearchDefault = () => (
  <ComponentBox
    hideCode
    scope={{ PanelFooter }}
    data-visual-test="search-default-group"
  >
    <Flex.Stack layoutEngine="css" wrap={false}>
      <Flex.Stack
        layoutEngine="css"
        wrap={false}
        gap="x-small"
        data-visual-test="search-default"
        data-testid="search-default"
      >
        <P>Search.Input</P>
        <Search.Input label="Search content" />
      </Flex.Stack>
      <Flex.Stack
        layoutEngine="css"
        wrap={false}
        gap="x-small"
        data-visual-test="search-autocomplete"
        data-testid="search-autocomplete"
      >
        <P>Search.Autocomplete</P>
        <Search.Autocomplete
          label="Search components"
          data={['Button', 'Input', 'Table']}
        />
      </Flex.Stack>
      <Flex.Stack
        layoutEngine="css"
        wrap={false}
        gap="x-small"
        data-visual-test="search-panel-default"
        data-testid="search-panel-default"
      >
        <P>Search.Panel</P>
        <Search.Panel
          label="Search components in a panel"
          minHeight={0}
          panelDescription="Search results with a button to show all results. Use the arrow keys to navigate results and press Tab to reach the button."
          data={['Button', 'Input', 'Table']}
        >
          {({ results, close }) => (
            <>
              {results}
              <PanelFooter>
                <Button
                  variant="tertiary"
                  icon="chevron_right"
                  text="Show all results"
                  onClick={() => {
                    // Show the full results in your application here.
                    close()
                  }}
                />
              </PanelFooter>
            </>
          )}
        </Search.Panel>
      </Flex.Stack>
    </Flex.Stack>
  </ComponentBox>
)

export const SearchRounded = () => (
  <ComponentBox data-visual-test="search-rounded">
    <Search.Input label="Search content" shape="rounded" shortcut />
  </ComponentBox>
)

export const SearchHero = () => (
  <ComponentBox
    hideCode
    scope={{ PanelToolbar }}
    data-visual-test="search-hero-group"
  >
    {() => {
      const ScopedSearchPanel = () => {
        const [scope, setScope] = useState<'components' | 'guidance'>(
          'components'
        )
        const resultsByScope = {
          components: [
            { content: ['Button', 'Trigger an action or submit a form'] },
            { content: ['Input', 'Enter a single line of text'] },
            { content: ['Table', 'Compare data in rows and columns'] },
          ],
          guidance: [
            {
              content: [
                'Accessibility',
                'Make content usable for everyone',
              ],
            },
            { content: ['Colors', 'Use the color palette and tokens'] },
            { content: ['Typography', 'Set text with the type scale'] },
          ],
        }

        return (
          <Search.Panel
            variant="hero"
            shortcut
            label="Search components and guidance in a panel"
            placeholder="Search components and guidance"
            panelDescription="Search results with a choice between components and guidance. Use the arrow keys to navigate results and press Tab to reach the choice."
            data={resultsByScope[scope]}
          >
            {({ results }) => (
              <>
                <PanelToolbar>
                  <ToggleButton.Group
                    label="Search in"
                    labelSrOnly
                    value={scope}
                    onChange={({ value }) =>
                      setScope(value as 'components' | 'guidance')
                    }
                  >
                    <ToggleButton text="Components" value="components" />
                    <ToggleButton text="Guidance" value="guidance" />
                  </ToggleButton.Group>
                </PanelToolbar>
                {results}
              </>
            )}
          </Search.Panel>
        )
      }

      return (
        <Flex.Stack layoutEngine="css" wrap={false}>
          <Flex.Stack
            layoutEngine="css"
            wrap={false}
            gap="x-small"
            data-visual-test="search-hero"
            data-testid="search-hero"
          >
            <P>Search.Input</P>
            <Search.Input
              variant="hero"
              shortcut
              label="Search components and guidance"
              placeholder="Search components and guidance"
            />
          </Flex.Stack>
          <Flex.Stack
            layoutEngine="css"
            wrap={false}
            gap="x-small"
            data-visual-test="search-autocomplete-hero"
            data-testid="search-autocomplete-hero"
          >
            <P>Search.Autocomplete</P>
            <Search.Autocomplete
              variant="hero"
              shortcut
              label="Search components and guidance"
              placeholder="Search components and guidance"
              data={['Button', 'Input', 'Table']}
            />
          </Flex.Stack>
          <Flex.Stack
            layoutEngine="css"
            wrap={false}
            gap="x-small"
            data-visual-test="search-panel-hero"
            data-testid="search-panel-hero"
          >
            <P>Search.Panel</P>
            <ScopedSearchPanel />
          </Flex.Stack>
        </Flex.Stack>
      )
    }}
  </ComponentBox>
)

export const SearchCompact = () => (
  <ComponentBox
    hideCode
    scope={{ PanelHeader }}
    data-visual-test="search-compact-group"
  >
    {() => {
      const RecentSearchesPanel = () => {
        const [recent, setRecent] = useState(['Button', 'Input', 'Table'])
        const inputRef = useRef<HTMLInputElement>(null)

        return (
          <Search.Panel
            variant="compact"
            shortcut
            label="Search components in a panel"
            minHeight={0}
            panelDescription="Recent searches with a button to clear them. Use the arrow keys to navigate searches and press Tab to reach the button."
            data={recent}
            inputRef={inputRef}
          >
            {({ results, close }) => (
              <>
                {recent.length > 0 && (
                  <PanelHeader>
                    <P>Recent searches</P>
                    <Button
                      variant="tertiary"
                      text="Clear"
                      onClick={() => {
                        setRecent([])
                        close()
                        inputRef.current?.focus()
                      }}
                    />
                  </PanelHeader>
                )}
                {results}
              </>
            )}
          </Search.Panel>
        )
      }

      return (
        <Flex.Stack layoutEngine="css" wrap={false}>
          <Flex.Stack
            layoutEngine="css"
            wrap={false}
            gap="x-small"
            data-visual-test="search-compact"
            data-testid="search-compact"
          >
            <P>Search.Input</P>
            <Search.Input
              variant="compact"
              shortcut
              label="Search content"
            />
          </Flex.Stack>
          <Flex.Stack
            layoutEngine="css"
            wrap={false}
            gap="x-small"
            data-visual-test="search-autocomplete-compact"
            data-testid="search-autocomplete-compact"
          >
            <P>Search.Autocomplete</P>
            <Search.Autocomplete
              variant="compact"
              shortcut
              label="Search components"
              data={['Button', 'Input', 'Table']}
            />
          </Flex.Stack>
          <Flex.Stack
            layoutEngine="css"
            wrap={false}
            gap="x-small"
            data-visual-test="search-panel-compact"
            data-testid="search-panel-compact"
          >
            <P>Search.Panel</P>
            <RecentSearchesPanel />
          </Flex.Stack>
        </Flex.Stack>
      )
    }}
  </ComponentBox>
)

export const SearchHeroWithoutShortcut = () => (
  <Search.Input variant="hero" label="Search components and guidance" />
)

export const SearchHeroWithSubmitButton = () => (
  <Search.Input
    variant="hero"
    showSubmitButton
    label="Search components and guidance"
    value="Search components, patterns, guidance and design tokens across all themes"
  />
)

export const SearchFixedPanel = () => (
  <Search.Panel
    variant="compact"
    label="Search components in a fixed panel"
    popoverProps={{ fixedPosition: true, hideCloseButton: false }}
    panelDescription="Use the arrow keys to navigate search results."
    data={['Button', 'Input', 'Table']}
  />
)

export const SearchAsync = () => (
  <ComponentBox hideCode data-visual-test="search-async">
    {() => {
      const onType = ({
        value,
        event,
        updateData,
        setHidden,
        setVisible,
        showIndicator,
        hideIndicator,
        showNoOptionsItem,
        debounce,
      }) => {
        if (value.trim()) {
          showIndicator()
        } else {
          updateData([])
          setHidden()
          hideIndicator()
        }

        debounce(
          ({ value, input }) => {
            if (!value.trim()) {
              return
            }

            const results = ['Button', 'Input', 'Table'].filter((item) =>
              item.toLowerCase().includes(value.trim().toLowerCase())
            )
            if (document.activeElement === input) {
              setVisible()
            }
            updateData(results)
            hideIndicator()
            if (!results.length) {
              showNoOptionsItem()
            }
          },
          { value, input: event.target },
          500
        )
      }

      return (
        <Flex.Stack
          layoutEngine="css"
          wrap={false}
          data-testid="search-async"
        >
          <Search.Autocomplete
            label="Search components asynchronously"
            labelSrOnly={false}
            mode="async"
            onType={onType}
          />
          <Search.Panel
            label="Search components asynchronously in a panel"
            panelDescription="Search results appear after typing. Use the arrow keys to navigate results."
            labelSrOnly={false}
            variant="compact"
            shortcut
            mode="async"
            onType={onType}
          />
        </Flex.Stack>
      )
    }}
  </ComponentBox>
)

const FilteredSearchPanel = styled(Search.Panel)`
  && {
    --search-width: 30rem;
  }
`

const SearchPanelChips = styled(Chip.Group)`
  .dnb-chip__text {
    white-space: nowrap;
  }
`

// Reserve the width of the widest label, so Sort keeps its place when the
// sorting changes. When it wraps, it stays at the end of the row.
const SortReserve = styled.span`
  display: inline-grid;
  justify-items: end;
  margin-inline-start: auto;

  > * {
    grid-area: 1 / 1;
  }

  > [aria-hidden] {
    visibility: hidden;
  }
`

export const SearchPanel = () => (
  <ComponentBox
    hideCode
    scope={{
      FilteredSearchPanel,
      SearchPanelChips,
      PanelToolbar,
      SortReserve,
    }}
    data-visual-test="search-panel"
  >
    {() => {
      const Example = () => {
        const [category, setCategory] = useState('all')
        const [sort, setSort] = useState('relevance')
        const sortLabel = sort === 'relevance' ? 'Sort' : 'Sorted: A–Z'
        const [selected, setSelected] = useState('')
        const items = [
          { content: 'Input', category: 'components' },
          { content: 'Button', category: 'components' },
          { content: 'Table', category: 'components' },
          { content: 'Accessibility', category: 'guidance' },
          { content: 'Getting started', category: 'guidance' },
          { content: 'Card', category: 'components' },
          { content: 'Checkbox', category: 'components' },
          { content: 'Dialog', category: 'components' },
          { content: 'Drawer', category: 'components' },
          { content: 'Dropdown', category: 'components' },
          { content: 'Icon', category: 'components' },
          { content: 'Radio', category: 'components' },
          { content: 'Slider', category: 'components' },
          { content: 'Switch', category: 'components' },
          { content: 'Tooltip', category: 'components' },
          { content: 'Colors', category: 'guidance' },
          { content: 'Forms', category: 'guidance' },
          { content: 'Layout', category: 'guidance' },
          { content: 'Spacing', category: 'guidance' },
          { content: 'Typography', category: 'guidance' },
        ]
        const data = items.filter(
          (item) => category === 'all' || item.category === category
        )
        if (sort === 'alphabetical') {
          data.sort((a, b) => a.content.localeCompare(b.content))
        }

        return (
          <Flex.Stack
            layoutEngine="css"
            wrap={false}
            data-testid="search-panel"
          >
            <FilteredSearchPanel
              variant="compact"
              shortcut
              label="Search with filters"
              panelDescription="Search results include category filters and sorting. Use the arrow keys to navigate results and press Tab to reach the filters and sorting controls."
              data={data}
              search={{ reorder: sort === 'relevance' }}
              onChange={({ data }) => {
                if (data && typeof data !== 'string') {
                  setSelected(String(data.content))
                }
              }}
            >
              {({ results }) => (
                <>
                  <PanelToolbar data-testid="search-panel-toolbar">
                    <SearchPanelChips
                      aria-label="Show results from"
                      rowGap="x-small"
                      value={category}
                      onChange={({ value }) => setCategory(String(value))}
                    >
                      <Chip value="all">All</Chip>
                      <Chip value="components">Components</Chip>
                      <Chip value="guidance">Guidance</Chip>
                    </SearchPanelChips>
                    <SortReserve>
                      <Menu.Root
                        alignOnTarget="right"
                        arrowPosition="right"
                        arrowPositionSelector=".dnb-button__icon"
                      >
                        <Menu.Button
                          variant="tertiary"
                          icon="chevron_down"
                          text={sortLabel}
                          aria-label={
                            sort === 'relevance'
                              ? 'Sort results: Relevance'
                              : 'Sorted: A–Z (alphabetical)'
                          }
                        />
                        <Menu.List
                          aria-label="Sort results"
                          style={{ whiteSpace: 'nowrap' }}
                        >
                          <Menu.Action
                            text="Relevance"
                            icon={
                              sort === 'relevance' ? 'check' : undefined
                            }
                            onClick={() => setSort('relevance')}
                          />
                          <Menu.Action
                            text="Alphabetical"
                            icon={
                              sort === 'alphabetical' ? 'check' : undefined
                            }
                            onClick={() => setSort('alphabetical')}
                          />
                        </Menu.List>
                      </Menu.Root>
                      <Button
                        aria-hidden
                        tabIndex={-1}
                        variant="tertiary"
                        icon="chevron_down"
                        text="Sorted: A–Z"
                      />
                    </SortReserve>
                  </PanelToolbar>
                  {results}
                </>
              )}
            </FilteredSearchPanel>
            <P aria-live="polite">
              {selected
                ? `Selected: ${selected}`
                : 'Select a result to try the search.'}
            </P>
          </Flex.Stack>
        )
      }

      return <Example />
    }}
  </ComponentBox>
)
