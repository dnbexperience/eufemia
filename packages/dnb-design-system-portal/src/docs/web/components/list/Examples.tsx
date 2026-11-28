/**
 * List component examples
 */

import ComponentBox from '../../../../shared/tags/ComponentBox'
import { useState } from 'react'
import {
  Anchor,
  Avatar,
  Badge,
  Button,
  Code,
  DateFormat,
  Drawer,
  Flex,
  Grid,
  Heading,
  List,
  NumberFormat,
  P,
  ProgressIndicator,
  Span,
} from '@dnb/eufemia/src'
import { Field, Form, Value } from '@dnb/eufemia/src/extensions/forms'
import { fish_medium } from '@dnb/eufemia/src/icons'

export const SimpleRows = () => {
  return (
    <ComponentBox>
      {() => {
        const myList = [
          { name: 'List item 1', amount: 10000 },
          { name: 'List item 2', amount: 5000 },
          { name: 'List item 3', amount: 7500 },
        ]

        return (
          <List.Container>
            {myList.map((account) => (
              <List.Item.Basic key={account.name} title={account.name}>
                <List.Cell.End>
                  <Value.Currency value={account.amount} />
                </List.Cell.End>
              </List.Item.Basic>
            ))}
          </List.Container>
        )
      }}
    </ComponentBox>
  )
}

export const SmallRows = () => (
  <ComponentBox>
    <List.Container>
      <List.Item.Accordion title="Account" open>
        <List.Item.Accordion.Content innerSpace>
          <Heading size="small" bottom="small">
            Recent transactions
          </Heading>
          <List.Container size="small" aria-label="Recent transactions">
            <List.Item.Action pending>
              <List.Cell.Start>3 Oct.</List.Cell.Start>
              <List.Cell.Title>Reserved: One Call AS</List.Cell.Title>
              <List.Cell.End fontWeight="regular">
                <NumberFormat.Currency value={-824} />
              </List.Cell.End>
            </List.Item.Action>
            <List.Item.Action href="#transaction">
              <List.Cell.Start>3 Oct.</List.Cell.Start>
              <List.Cell.Title>One Call AS</List.Cell.Title>
              <List.Cell.End fontWeight="regular">
                <NumberFormat.Currency value={-824} />
              </List.Cell.End>
            </List.Item.Action>
          </List.Container>
        </List.Item.Accordion.Content>
      </List.Item.Accordion>
    </List.Container>
  </ComponentBox>
)

const NestedRow = ({
  overline,
  subline,
  twoLineEnd,
}: {
  overline?: boolean
  subline?: boolean
  twoLineEnd?: boolean
}) => (
  <List.Item.Action icon={fish_medium} onClick={() => null}>
    <List.Cell.Title>
      {overline && (
        <List.Cell.Title.Overline>Overline</List.Cell.Title.Overline>
      )}
      Title
      {subline && (
        <List.Cell.Title.Subline>Subline</List.Cell.Title.Subline>
      )}
    </List.Cell.Title>
    <List.Cell.End>
      End
      {twoLineEnd && <span>Second line</span>}
    </List.Cell.End>
  </List.Item.Action>
)

export const NestedAlignment = () => (
  <>
    <List.Container data-testid="subline-in-nested-row">
      <List.Item.Accordion title="Accordion" open>
        <List.Item.Accordion.Content>
          <List.Container>
            <NestedRow />
            <NestedRow subline />
            <NestedRow overline />
            <NestedRow twoLineEnd />
          </List.Container>
        </List.Item.Accordion.Content>
      </List.Item.Accordion>
    </List.Container>

    <List.Container data-testid="subline-in-accordion-header">
      <List.Item.Accordion icon={fish_medium} open>
        <List.Item.Accordion.Header>
          <List.Cell.Title>
            Accordion
            <List.Cell.Title.Subline>Subline</List.Cell.Title.Subline>
          </List.Cell.Title>
        </List.Item.Accordion.Header>
        <List.Item.Accordion.Content>
          <List.Container>
            <NestedRow overline />
            <NestedRow twoLineEnd />
          </List.Container>
        </List.Item.Accordion.Content>
      </List.Item.Accordion>
    </List.Container>
  </>
)

export const PlainTextRows = () => {
  return (
    <ComponentBox data-visual-test="list-plain-text">
      <List.Container>
        <List.Item.Basic>Normal row</List.Item.Basic>
        <List.Item.Basic>
          Another normal row with very very very long text
        </List.Item.Basic>
        <List.Item.Basic title="Another normal row with very very very long text" />
        <List.Item.Basic>
          <List.Cell.Title>
            Another normal row with very very very long text
          </List.Cell.Title>
        </List.Item.Basic>
      </List.Container>
    </ComponentBox>
  )
}

export const CustomTitleSpacing = () => {
  return (
    <ComponentBox
      data-visual-test="list-title-spacing"
      scope={{ fish_medium }}
    >
      <List.Container>
        <List.Item.Basic icon={fish_medium} title="Title with an icon" />
        <List.Item.Basic>
          <List.Cell.Start>Start</List.Cell.Start>
          <List.Cell.Title>Title after the leading cell</List.Cell.Title>
        </List.Item.Basic>
        <List.Item.Basic>
          <List.Cell.Title innerSpace={{ left: 'small', right: 'large' }}>
            Title with custom right padding
          </List.Cell.Title>
        </List.Item.Basic>
        <List.Item.Basic>
          <List.Cell.Title innerSpace={{ left: 'small', right: false }}>
            Title without right padding
          </List.Cell.Title>
        </List.Item.Basic>
      </List.Container>
    </ComponentBox>
  )
}

export const RowsWithSlots = () => {
  return (
    <ComponentBox data-visual-test="list-slots" scope={{ fish_medium }}>
      <List.Container>
        <List.Item.Basic>
          <List.Cell.Start>Start</List.Cell.Start>
          <List.Cell.Center>Center</List.Cell.Center>
          <List.Cell.End>End</List.Cell.End>
        </List.Item.Basic>

        <List.Item.Basic title="Title" icon={fish_medium}>
          <List.Cell.End>End</List.Cell.End>
        </List.Item.Basic>

        <List.Item.Basic>
          <List.Cell.Title>
            <List.Cell.Title.Overline>Overline</List.Cell.Title.Overline>
            Title
            <List.Cell.Title.Subline variant="description">
              Subline
            </List.Cell.Title.Subline>
          </List.Cell.Title>
          <List.Cell.End>End</List.Cell.End>
          <List.Cell.Footer
            style={{
              background: 'var(--token-color-background-neutral-subtle)',
            }}
          >
            <P>Footer</P>
          </List.Cell.Footer>
        </List.Item.Basic>
      </List.Container>
    </ComponentBox>
  )
}

export const FooterWithButtons = () => {
  return (
    <ComponentBox data-visual-test="list-footer" scope={{ fish_medium }}>
      <List.Container>
        <List.Item.Basic title="Item with actions" icon={fish_medium}>
          <List.Cell.End>
            <NumberFormat.Currency value={1234} />
          </List.Cell.End>
          <List.Cell.Footer>
            <Flex.Horizontal>
              <Button text="Save" />
              <Button variant="tertiary" text="Delete" />
            </Flex.Horizontal>
          </List.Cell.Footer>
        </List.Item.Basic>

        <List.Item.Action
          icon={fish_medium}
          title="Action item with footer"
        >
          <List.Cell.End>
            <Value.Currency value={5678} />
          </List.Cell.End>
          <List.Cell.Footer>
            <Span>
              Do not put interactive elements (e.g. Button) inside a footer
              when using List.Item.Action.
            </Span>
          </List.Cell.Footer>
        </List.Item.Action>

        <List.Item.Accordion
          chevronPosition="left"
          title="Accordion title"
        >
          <List.Item.Accordion.Header>
            <List.Cell.End>
              <NumberFormat.Currency value={1234} />
            </List.Cell.End>
          </List.Item.Accordion.Header>
          <List.Cell.Footer
            style={{
              background: 'var(--token-color-background-neutral-subtle)',
            }}
          >
            <P>
              Do not put interactive elements (e.g. Button) inside a footer
              when using List.Item.Accordion.
            </P>
          </List.Cell.Footer>

          <List.Item.Accordion.Content innerSpace>
            <P>Accordion content goes here.</P>
          </List.Item.Accordion.Content>
        </List.Item.Accordion>
      </List.Container>
    </ComponentBox>
  )
}

export const ActionWithFooter = () => (
  <ComponentBox
    data-visual-test="list-action-footer"
    scope={{ fish_medium }}
  >
    {() => {
      const Example = () => {
        const [open, setOpen] = useState(false)

        return (
          <>
            <List.Container>
              <List.Item.Accordion title="Payments" open>
                <List.Item.Accordion.Content>
                  <List.Container>
                    <List.Item.Action
                      icon={fish_medium}
                      onClick={() => setOpen(true)}
                      footer={
                        <List.Cell.Footer
                          style={{ justifyContent: 'flex-end' }}
                        >
                          <Button
                            variant="secondary"
                            text="Save payment"
                          />
                        </List.Cell.Footer>
                      }
                    >
                      <List.Cell.Title>
                        Payment details
                        <List.Cell.Title.Subline>
                          Due tomorrow
                        </List.Cell.Title.Subline>
                      </List.Cell.Title>
                      <List.Cell.End>1 234 kr</List.Cell.End>
                    </List.Item.Action>
                    <List.Item.Action
                      title="Payment history"
                      id="footer-details"
                      href="#footer-details"
                      footer={
                        <List.Cell.Footer>
                          <Anchor id="footer-help" href="#footer-help">
                            Payment help
                          </Anchor>
                        </List.Cell.Footer>
                      }
                    />
                  </List.Container>
                </List.Item.Accordion.Content>
              </List.Item.Accordion>
            </List.Container>
            <Drawer
              title="Payment details"
              open={open}
              onClose={() => setOpen(false)}
              omitTriggerButton
            >
              <P>Details about the payment.</P>
            </Drawer>
          </>
        )
      }

      return <Example />
    }}
  </ComponentBox>
)

export const NavigableItem = () => {
  return (
    <ComponentBox data-visual-test="list-action" scope={{ fish_medium }}>
      <List.Container>
        <List.Item.Action
          icon={fish_medium}
          title="Navigate to details"
          onClick={() => console.log('Clicked')}
        >
          <List.Cell.End>
            <NumberFormat.Currency value={1234} />
          </List.Cell.End>
        </List.Item.Action>

        <List.Item.Action
          chevronPosition="left"
          title="Left aligned chevron"
          onClick={() => console.log('Clicked')}
        >
          <List.Cell.End>
            <NumberFormat.Currency value={1234} />
          </List.Cell.End>
        </List.Item.Action>
      </List.Container>
    </ComponentBox>
  )
}

export const NavigableItemWithHref = () => {
  return (
    <ComponentBox
      data-visual-test="list-action-href"
      scope={{ fish_medium }}
    >
      <List.Container>
        <List.Item.Action
          icon={fish_medium}
          title="Link to details"
          href="#details"
        >
          <List.Cell.End>
            <NumberFormat.Currency value={1234} />
          </List.Cell.End>
        </List.Item.Action>

        <List.Item.Action
          icon={fish_medium}
          title="External link (opens in new tab)"
          href="https://eufemia.dnb.no/"
          target="_blank"
          rel="noopener noreferrer"
        >
          <List.Cell.End>
            <NumberFormat.Currency value={5678} />
          </List.Cell.End>
        </List.Item.Action>
      </List.Container>
    </ComponentBox>
  )
}

export const NavigableItemWithCustomElement = () => {
  return (
    <ComponentBox scope={{ fish_medium }}>
      {() => {
        // Example using a custom link component (e.g. React Router's Link).
        // Pass the component via the `element` prop and the route via `to`.
        function MyLink({ to, children, ...rest }) {
          return (
            <a href={to} {...rest}>
              {children}
            </a>
          )
        }

        return (
          <List.Container>
            <List.Item.Action
              element={MyLink}
              to="#custom-route"
              icon={fish_medium}
              title="Navigate with custom element"
            >
              <List.Cell.End>
                <NumberFormat.Currency value={1234} />
              </List.Cell.End>
            </List.Item.Action>
          </List.Container>
        )
      }}
    </ComponentBox>
  )
}

export const WithAnchor = () => {
  return (
    <ComponentBox scope={{ fish_medium }}>
      <List.Container>
        <List.Item.Basic
          title={<Anchor href="#">Link to page one</Anchor>}
        />

        <List.Item.Basic
          icon={fish_medium}
          title={<Anchor href="#">Link with icon and end value</Anchor>}
        >
          <List.Cell.End>
            <NumberFormat.Currency value={1234} />
          </List.Cell.End>
        </List.Item.Basic>
      </List.Container>
    </ComponentBox>
  )
}

export const WithAvatar = () => {
  return (
    <ComponentBox data-visual-test="list-avatar">
      <List.Container>
        <List.Item.Basic title="Alice Andersen">
          <List.Cell.Start>
            <Avatar size="medium" hasLabel>
              A
            </Avatar>
          </List.Cell.Start>
          <List.Cell.End>
            <NumberFormat.Currency value={1234} />
          </List.Cell.End>
        </List.Item.Basic>

        <List.Item.Action title="Bob Berg" onClick={() => {}}>
          <List.Cell.Start>
            <Avatar size="medium" hasLabel>
              B
            </Avatar>
          </List.Cell.Start>
          <List.Cell.End>
            <Value.Currency value={5678} />
          </List.Cell.End>
        </List.Item.Action>

        <List.Item.Accordion title="Carol with image">
          <List.Item.Accordion.Header>
            <List.Cell.Start>
              <Avatar size="medium" hasLabel>
                C
              </Avatar>
            </List.Cell.Start>
            <List.Cell.End>Value</List.Cell.End>
          </List.Item.Accordion.Header>
          <List.Item.Accordion.Content innerSpace>
            <P>Content goes here.</P>
          </List.Item.Accordion.Content>
        </List.Item.Accordion>
      </List.Container>
    </ComponentBox>
  )
}

export const SelectedState = () => {
  return (
    <ComponentBox data-visual-test="list-selected">
      <List.Container>
        <List.Item.Basic>Normal row</List.Item.Basic>

        <List.Item.Basic selected>Selected row</List.Item.Basic>

        <List.Item.Basic>Another normal row</List.Item.Basic>
      </List.Container>
    </ComponentBox>
  )
}

export const BackgroundColor = () => {
  return (
    <ComponentBox>
      <List.Container>
        <List.Item.Basic>Normal row</List.Item.Basic>

        <List.Item.Basic
          style={{
            ['--list-item-background-color' as string]:
              'var(--token-color-background-positive-subtle)',
          }}
        >
          Custom background color (not selected)
        </List.Item.Basic>

        <List.Item.Basic>Another normal row</List.Item.Basic>
      </List.Container>
    </ComponentBox>
  )
}

export const SkeletonState = () => {
  return (
    <ComponentBox scope={{ fish_medium }} background="plain">
      <List.Container>
        <List.Item.Action
          icon={fish_medium}
          title="Loading item…"
          skeleton
        >
          <List.Cell.End>
            <NumberFormat.Currency value={1234} />
          </List.Cell.End>
        </List.Item.Action>
      </List.Container>
    </ComponentBox>
  )
}

export const PendingState = () => {
  return (
    <ComponentBox data-visual-test="list-pending" scope={{ fish_medium }}>
      <List.Container>
        <List.Item.Action
          icon={fish_medium}
          title="Pending item ..."
          pending
        >
          <List.Cell.End>
            <NumberFormat.Currency value={1234} />
          </List.Cell.End>
        </List.Item.Action>
      </List.Container>
    </ComponentBox>
  )
}

export const DisabledState = () => {
  return (
    <ComponentBox data-visual-test="list-disabled" scope={{ fish_medium }}>
      <List.Container>
        <List.Item.Action
          icon={fish_medium}
          title="Navigate to details 1"
          onClick={() => console.log('Clicked')}
        >
          <List.Cell.End>
            <NumberFormat.Currency value={1234} />
          </List.Cell.End>
        </List.Item.Action>

        <List.Item.Action
          icon={fish_medium}
          title="Navigate to details 2"
          disabled
        >
          <List.Cell.End>
            <NumberFormat.Currency value={1234} />
          </List.Cell.End>
        </List.Item.Action>

        <List.Item.Action
          icon={fish_medium}
          title="Navigate to details 3"
          onClick={() => console.log('Clicked')}
        >
          <List.Cell.End>
            <NumberFormat.Currency value={1234} />
          </List.Cell.End>
        </List.Item.Action>
      </List.Container>
    </ComponentBox>
  )
}

export const ProgressIndicatorRow = () => {
  return (
    <ComponentBox>
      <List.Container>
        <List.Item.Basic>
          <List.Cell.Start>
            <ProgressIndicator
              size="medium"
              showDefaultLabel
              labelDirection="horizontal"
            />
          </List.Cell.Start>
        </List.Item.Basic>
      </List.Container>
    </ComponentBox>
  )
}

export const SeparatedLists = () => {
  return (
    <ComponentBox
      data-visual-test="list-separated"
      scope={{ fish_medium }}
    >
      <List.Container separated>
        <List.Item.Basic icon={fish_medium} title="Title 1">
          <List.Cell.End>
            <Value.Currency value={1234} />
          </List.Cell.End>
        </List.Item.Basic>

        <List.Item.Basic icon={fish_medium} title="Title 2">
          <List.Cell.End>
            <Value.Currency value={4567} />
          </List.Cell.End>
        </List.Item.Basic>
      </List.Container>
    </ComponentBox>
  )
}

export const StripedRows = () => {
  return (
    <ComponentBox data-visual-test="list-striped">
      <List.Container striped>
        <List.Item.Action title="Alice Andersen" onClick={() => {}}>
          <List.Cell.Start>
            <Avatar size="medium" hasLabel>
              A
            </Avatar>
          </List.Cell.Start>
          <List.Cell.End>Administrator</List.Cell.End>
        </List.Item.Action>

        <List.Item.Action title="Bob Berg" onClick={() => {}}>
          <List.Cell.Start>
            <Avatar size="medium" hasLabel>
              B
            </Avatar>
          </List.Cell.Start>
          <List.Cell.End>Editor</List.Cell.End>
        </List.Item.Action>

        <List.Item.Action title="Carol Christensen" onClick={() => {}}>
          <List.Cell.Start>
            <Avatar size="medium" hasLabel>
              C
            </Avatar>
          </List.Cell.Start>
          <List.Cell.End>Viewer</List.Cell.End>
        </List.Item.Action>

        <List.Item.Action title="David Dahl" onClick={() => {}}>
          <List.Cell.Start>
            <Avatar size="medium" hasLabel>
              D
            </Avatar>
          </List.Cell.Start>
          <List.Cell.End>Editor</List.Cell.End>
        </List.Item.Action>
      </List.Container>
    </ComponentBox>
  )
}

export const Accordion = () => {
  return (
    <ComponentBox
      data-visual-test="list-accordion"
      scope={{ fish_medium }}
    >
      <List.Container>
        <List.Item.Accordion icon={fish_medium} title="Accordion title">
          <List.Item.Accordion.Header>
            <List.Cell.End>
              <NumberFormat.Currency value={1234} />
            </List.Cell.End>
          </List.Item.Accordion.Header>

          <List.Item.Accordion.Content innerSpace>
            <P>Accordion content goes here.</P>
          </List.Item.Accordion.Content>
        </List.Item.Accordion>

        <List.Item.Accordion open title="Opened by default">
          <List.Item.Accordion.Content innerSpace>
            <P>This section is open initially.</P>
          </List.Item.Accordion.Content>
        </List.Item.Accordion>

        <List.Item.Accordion
          chevronPosition="left"
          title="Chevron on the left"
        >
          <List.Item.Accordion.Header>
            <List.Cell.End>
              <NumberFormat.Currency value={1234} />
            </List.Cell.End>
          </List.Item.Accordion.Header>
          <List.Item.Accordion.Content innerSpace>
            <P>
              Use <Code>chevronPosition="left"</Code> to place the chevron
              on the left.
            </P>
          </List.Item.Accordion.Content>
        </List.Item.Accordion>
      </List.Container>
    </ComponentBox>
  )
}

export const WithDateFormat = () => {
  return (
    <ComponentBox data-visual-test="list-overline">
      <List.Container>
        <List.Item.Basic title="In Basic Item">
          <List.Cell.Start fontSize="small">
            <DateFormat
              value={new Date('2026-02-07')}
              dateStyle="medium"
              hideCurrentYear
            />
          </List.Cell.Start>
          <List.Cell.End>
            <Value.Currency value={1234} />
          </List.Cell.End>
        </List.Item.Basic>

        <List.Item.Action>
          <List.Cell.Title>
            <List.Cell.Title.Overline>
              <DateFormat
                value={new Date('2026-02-07')}
                dateStyle="medium"
                hideCurrentYear
              />
            </List.Cell.Title.Overline>
            In Action Item
          </List.Cell.Title>
          <List.Cell.End>
            <Value.Currency value={5678} />
          </List.Cell.End>
        </List.Item.Action>

        <List.Item.Accordion>
          <List.Item.Accordion.Header>
            <List.Cell.Title>
              <List.Cell.Title.Overline>
                <DateFormat
                  value={new Date('2026-02-07')}
                  dateStyle="medium"
                  hideCurrentYear
                />
              </List.Cell.Title.Overline>
              In Accordion Item
            </List.Cell.Title>
            <List.Cell.End>
              <Value.Currency value={1234} />
            </List.Cell.End>
          </List.Item.Accordion.Header>
          <List.Item.Accordion.Content innerSpace>
            <P>
              Use <Code>chevronPosition="left"</Code> to place the chevron
              on the left.
            </P>
          </List.Item.Accordion.Content>
        </List.Item.Accordion>
      </List.Container>
    </ComponentBox>
  )
}

export const ListSubline = () => {
  return (
    <ComponentBox data-visual-test="list-subline" scope={{ fish_medium }}>
      <List.Container>
        <List.Item.Action icon={fish_medium}>
          <List.Cell.Title>
            <span>Item 1</span>
            <List.Cell.Title.Subline>
              <DateFormat
                value={new Date('2026-02-07')}
                dateStyle="medium"
                hideCurrentYear
              />
            </List.Cell.Title.Subline>
          </List.Cell.Title>
          <List.Cell.End>
            <Value.Currency value={5678} />
          </List.Cell.End>
        </List.Item.Action>

        <List.Item.Accordion icon={fish_medium}>
          <List.Item.Accordion.Header>
            <List.Cell.Title>
              <span>Item 2</span>
              <List.Cell.Title.Subline>Detail 1</List.Cell.Title.Subline>
              <List.Cell.Title.Subline variant="description">
                Detail 2
              </List.Cell.Title.Subline>
              <List.Cell.Title.Subline>
                <Flex.Horizontal rowGap="x-small">
                  <Badge status="neutral" subtle content="Detail 3" />
                  <Badge status="neutral" subtle content="Detail 3" />
                </Flex.Horizontal>
              </List.Cell.Title.Subline>
            </List.Cell.Title>
            <List.Cell.End>
              <Value.Currency value={5678} />
            </List.Cell.End>
          </List.Item.Accordion.Header>
          <List.Item.Accordion.Content innerSpace>
            <P>Accordion content goes here.</P>
          </List.Item.Accordion.Content>
        </List.Item.Accordion>

        <List.Item.Action title="Title" icon={fish_medium}>
          <List.Cell.End>
            <Value.Currency value={5678} />
            <List.Cell.Title.Subline variant="description">
              Subline
            </List.Cell.Title.Subline>
          </List.Cell.End>
        </List.Item.Action>
      </List.Container>
    </ComponentBox>
  )
}

export const WithBadge = () => {
  return (
    <ComponentBox scope={{ fish_medium }}>
      <List.Container>
        <List.Item.Action title="In Action Item" icon={fish_medium}>
          <List.Cell.End>
            <Badge content="Badge" />
          </List.Cell.End>
        </List.Item.Action>

        <List.Item.Accordion title="In Accordion Item" icon={fish_medium}>
          <List.Item.Accordion.Header>
            <List.Cell.End>
              <Flex.Horizontal>
                <Badge
                  content={3}
                  label="Notifications"
                  variant="notification"
                />
                <Value.Currency value={1234} />
              </Flex.Horizontal>
            </List.Cell.End>
          </List.Item.Accordion.Header>
          <List.Item.Accordion.Content innerSpace>
            <P>Accordion content goes here.</P>
          </List.Item.Accordion.Content>
        </List.Item.Accordion>
      </List.Container>
    </ComponentBox>
  )
}

export const ResponsiveTaskCards = () => {
  return (
    <ComponentBox background="plain">
      <Grid.Container rowGap="small" columnGap="small">
        <Grid.Item span={{ small: 'full', medium: [1, 3], large: [1, 6] }}>
          <List.Container aria-label="Payments">
            <List.Item.Action onClick={() => console.log('Open payments')}>
              <List.Cell.Start>
                <Avatar hasLabel role="img" aria-label="One payment">
                  {1}
                </Avatar>
              </List.Cell.Start>
              <List.Cell.Title>
                <Flex.Horizontal
                  layoutEngine="css"
                  gap="small"
                  rowGap="x-small"
                  align="center"
                  justify="space-between"
                >
                  <Span>Payment awaiting approval</Span>
                  <Flex.Horizontal
                    layoutEngine="css"
                    gap="small"
                    rowGap="x-small"
                    align="center"
                  >
                    <Badge
                      content="Due today"
                      status="warning"
                      role="none"
                    />
                    <Span weight="medium">
                      <NumberFormat.Currency value={12345} />
                    </Span>
                  </Flex.Horizontal>
                </Flex.Horizontal>
              </List.Cell.Title>
            </List.Item.Action>
          </List.Container>
        </Grid.Item>
        <Grid.Item
          span={{ small: 'full', medium: [4, 6], large: [7, 12] }}
        >
          <List.Container aria-label="Agreements">
            <List.Item.Action
              onClick={() => console.log('Open agreements')}
            >
              <List.Cell.Start>
                <Avatar hasLabel role="img" aria-label="Two agreements">
                  {2}
                </Avatar>
              </List.Cell.Start>
              <List.Cell.Title>
                <Flex.Horizontal
                  layoutEngine="css"
                  gap="small"
                  rowGap="x-small"
                  align="center"
                  justify="space-between"
                >
                  <Span>Agreements awaiting signature</Span>
                  <Badge content="1 unread" status="neutral" role="none" />
                </Flex.Horizontal>
              </List.Cell.Title>
            </List.Item.Action>
          </List.Container>
        </Grid.Item>
      </Grid.Container>
    </ComponentBox>
  )
}

export const WithFormElements = () => {
  return (
    <ComponentBox data-visual-test="list-form-elements">
      {() => {
        return (
          <Form.Handler
            defaultData={{
              mySelection: 'bar',
              myArraySelection: ['bar'],
              myDataPath: [
                { value: 'foo', title: 'Foo!', amount: 1234 },
                { value: 'bar', title: 'Baar!', amount: 5678 },
                { value: 'baz', title: 'Baz!', amount: 9999 },
              ],
            }}
          >
            <Flex.Stack>
              <Field.Selection
                label="Single choice"
                variant="radio"
                path="/mySelection"
                dataPath="/myDataPath"
                width="large"
              >
                {({ value: selectedValue, options = [] }) => {
                  return (
                    <List.Container>
                      {options.map(({ value, title, amount }) => {
                        return (
                          <List.Item.Basic
                            key={value}
                            selected={value === selectedValue}
                          >
                            <List.Cell.Start>
                              <Field.Option value={value} title={title} />
                            </List.Cell.Start>
                            <List.Cell.End>
                              <Value.Currency value={amount} />
                            </List.Cell.End>
                          </List.Item.Basic>
                        )
                      })}
                    </List.Container>
                  )
                }}
              </Field.Selection>

              <Field.ArraySelection
                label="Multiple choice"
                variant="checkbox"
                path="/myArraySelection"
                dataPath="/myDataPath"
                width="large"
              >
                {({ value = [], options = [] }) => {
                  return (
                    <List.Container>
                      {options.map(
                        ({ value: optionValue, title, amount }) => {
                          return (
                            <List.Item.Basic
                              key={optionValue}
                              selected={value.includes(optionValue)}
                            >
                              <List.Cell.Start>
                                <Field.Option
                                  value={optionValue}
                                  title={title}
                                />
                              </List.Cell.Start>
                              <List.Cell.End>
                                <Value.Currency value={amount} />
                              </List.Cell.End>
                            </List.Item.Basic>
                          )
                        }
                      )}
                    </List.Container>
                  )
                }}
              </Field.ArraySelection>
            </Flex.Stack>
          </Form.Handler>
        )
      }}
    </ComponentBox>
  )
}

export const GridColumns = () => {
  return (
    <ComponentBox scope={{ fish_medium }} background="plain">
      <Grid.Container
        rowGap
        columnGap
        style={{
          marginInline: 'auto',
          maxInlineSize: 'var(--layout-medium)',
        }}
      >
        <Grid.Item
          span={{
            small: 'full',
            medium: [1, 4],
            large: [5, 12],
          }}
        >
          <List.Container>
            <List.Item.Action
              icon={fish_medium}
              title="Navigate to details"
            >
              <List.Cell.End>
                <NumberFormat.Currency value={1234} />
              </List.Cell.End>
            </List.Item.Action>

            <List.Item.Action
              icon={fish_medium}
              title="Navigate to details"
            >
              <List.Cell.End>
                <NumberFormat.Currency value={1234} />
              </List.Cell.End>
            </List.Item.Action>
          </List.Container>
        </Grid.Item>

        <Grid.Item
          span={{
            small: 'full',
            medium: [5, 6],
            large: [1, 4],
          }}
          style={{
            display: 'gid',
            placeContent: 'center',
            textAlign: 'center',
            background: 'var(--token-color-background-neutral-subtle)',
          }}
        >
          <P>Second Grid Item</P>
        </Grid.Item>
      </Grid.Container>
    </ComponentBox>
  )
}

export const InsideCard = () => {
  return (
    <ComponentBox data-visual-test="list-card" scope={{ fish_medium }}>
      <List.Card>
        <Heading size="medium">Transactions</Heading>

        <List.ScrollView maxVisibleListItems={4}>
          <List.Container>
            <List.Item.Action icon={fish_medium} title="Payment received">
              <List.Cell.End>
                <Value.Currency value={1234} />
              </List.Cell.End>
            </List.Item.Action>

            <List.Item.Action icon={fish_medium} title="Transfer sent">
              <List.Cell.End>
                <Value.Currency value={-500} />
              </List.Cell.End>
            </List.Item.Action>

            <List.Item.Action icon={fish_medium} title="Subscription">
              <List.Cell.End>
                <Value.Currency value={-99} />
              </List.Cell.End>
            </List.Item.Action>

            <List.Item.Action icon={fish_medium} title="Refund">
              <List.Cell.End>
                <Value.Currency value={250} />
              </List.Cell.End>
            </List.Item.Action>

            <List.Item.Action icon={fish_medium} title="Salary">
              <List.Cell.End>
                <Value.Currency value={45000} />
              </List.Cell.End>
            </List.Item.Action>

            <List.Item.Action icon={fish_medium} title="Groceries">
              <List.Cell.End>
                <Value.Currency value={-320} />
              </List.Cell.End>
            </List.Item.Action>
          </List.Container>
        </List.ScrollView>
      </List.Card>
    </ComponentBox>
  )
}

export const InsideCardWithoutScrollView = () => {
  return (
    <ComponentBox
      data-visual-test="list-card-no-scroll-view"
      scope={{ fish_medium }}
    >
      <List.Card innerSpace="x-small">
        <List.Container>
          <List.Item.Action
            icon={fish_medium}
            title="Payment received"
            onClick={() => {}}
          >
            <List.Cell.End>
              <Value.Currency value={1234} />
            </List.Cell.End>
          </List.Item.Action>

          <List.Item.Action
            icon={fish_medium}
            title="Transfer sent"
            onClick={() => {}}
          >
            <List.Cell.End>
              <Value.Currency value={-500} />
            </List.Cell.End>
          </List.Item.Action>

          <List.Item.Basic icon={fish_medium} title="Subscription">
            <List.Cell.End>
              <Value.Currency value={-99} />
            </List.Cell.End>
          </List.Item.Basic>
        </List.Container>
      </List.Card>
    </ComponentBox>
  )
}

export const WithShowMoreButton = () => {
  return (
    <ComponentBox scope={{ fish_medium }} background="plain">
      <Flex.Horizontal justify="space-between" align="center" bottom>
        <Heading size="medium" top={false} bottom={false}>
          Transactions
        </Heading>
        <List.ShowMoreButton id="my-limited-list" />
      </Flex.Horizontal>

      <List.Container id="my-limited-list" visibleCount={3}>
        <List.Item.Action icon={fish_medium} title="Payment received">
          <List.Cell.End>
            <Value.Currency value={1234} />
          </List.Cell.End>
        </List.Item.Action>

        <List.Item.Accordion
          icon={fish_medium}
          title="Transfer sent (Accordion)"
        >
          <List.Item.Accordion.Header>
            <List.Cell.End>
              <Value.Currency value={-500} />
            </List.Cell.End>
          </List.Item.Accordion.Header>
          <List.Item.Accordion.Content innerSpace>
            <P>Details about the transfer go here.</P>
          </List.Item.Accordion.Content>
        </List.Item.Accordion>

        <List.Item.Basic icon={fish_medium} title="Subscription">
          <List.Cell.End>
            <Value.Currency value={-99} />
          </List.Cell.End>
        </List.Item.Basic>

        <List.Item.Action icon={fish_medium} title="Refund">
          <List.Cell.End>
            <Value.Currency value={250} />
          </List.Cell.End>
        </List.Item.Action>

        <List.Item.Action icon={fish_medium} title="Salary">
          <List.Cell.End>
            <Value.Currency value={45000} />
          </List.Cell.End>
        </List.Item.Action>

        <List.Item.Accordion
          icon={fish_medium}
          title="Groceries (Accordion)"
        >
          <List.Item.Accordion.Header>
            <List.Cell.End>
              <Value.Currency value={-320} />
            </List.Cell.End>
          </List.Item.Accordion.Header>
          <List.Item.Accordion.Content innerSpace>
            <P>Details about the transfer go here.</P>
          </List.Item.Accordion.Content>
        </List.Item.Accordion>
      </List.Container>
    </ComponentBox>
  )
}

export const CustomItemComponent = () => {
  return (
    <ComponentBox>
      {() => {
        const CustomListItem = (props) => {
          return <List.Item.Action {...props} />
        }

        return (
          <List.Container>
            <CustomListItem title="Row one" />
            <CustomListItem title="Row two" />
            <CustomListItem title="Row three" />
          </List.Container>
        )
      }}
    </ComponentBox>
  )
}
