/**
 * UI lib Component Example
 *
 */

import { useCallback, useEffect, useState } from 'react'
import styled from '@emotion/styled'
import ComponentBox from '../../../../shared/tags/ComponentBox'
import { useMedia } from '@dnb/eufemia/src/shared'
import {
  H2,
  P,
  Dl,
  Dt,
  Dd,
  Code,
  Anchor,
  Card,
  Flex,
  Badge,
  Heading,
  Icon,
  Menu,
} from '@dnb/eufemia/src'
import {
  stop as stopIcon,
  compose as composeIcon,
  view as eyeIcon,
  launch as launchIcon,
  trash as trashIcon,
} from '@dnb/eufemia/src/icons'
import {
  Button,
  Pagination,
  Checkbox,
  Input,
  Section,
  Stat,
  VisuallyHidden,
} from '@dnb/eufemia/src/components'
import TableContainer from '@dnb/eufemia/src/components/table/TableContainer'
import useHandleSortState from '@dnb/eufemia/src/components/table/useHandleSortState'
import Table, {
  Th,
  Td,
  Tr,
  useTableKeyboardNavigation,
  useTableHighlight,
} from '@dnb/eufemia/src/components/Table'
import { Field } from '@dnb/eufemia/src/extensions/forms'
export const VariantBasic = () => (
  <ComponentBox
    hideCode
    data-visual-test="table-default"
    scope={{ useHandleSortState }}
  >
    {() => {
      const BasicTable = () => {
        const { sortState, sortHandler } = useHandleSortState({
          column1: { direction: 'asc', active: true },
          column2: { direction: 'desc', modes: ['asc', 'desc'] },
        })

        // Handle your "column1" logic
        useEffect(() => {
          switch (sortState.column1.direction) {
            case 'asc':
              break

            case 'desc':
              break

            default:
            case 'off':
              break
          }
        }, [sortState.column1.direction])

        return (
          <Table.ScrollView>
            <Table>
              <caption className="dnb-sr-only">A Table Caption</caption>
              <thead>
                <Tr>
                  <Th>Column</Th>
                  <Th>
                    <Th.Horizontal>
                      Help Button
                      <Th.HelpButton>Help Content</Th.HelpButton>
                    </Th.Horizontal>
                  </Th>
                  <Th
                    sortable
                    active={sortState.column1.active}
                    reversed={sortState.column1.reversed}
                  >
                    <Th.SortButton
                      text="Sortable Active"
                      title="Sort table column"
                      onClick={sortHandler.column1}
                    />
                  </Th>
                  <Th
                    sortable
                    active={sortState.column2.active}
                    reversed={sortState.column2.reversed}
                    align="right"
                  >
                    <Th.SortButton
                      text="Sortable"
                      title="Sort table column"
                      onClick={sortHandler.column2}
                    />
                  </Th>
                </Tr>
              </thead>
              <tbody>
                <Tr>
                  <Td>Row 1</Td>
                  <Td>Row 1</Td>
                  <Td>Row 1</Td>
                  <Td align="right">Row 1</Td>
                </Tr>
                <Tr>
                  <Td>Row 2</Td>
                  <Td>Row 2</Td>
                  <Td>Row 2</Td>
                  <Td align="right">Row 2</Td>
                </Tr>
                <Tr>
                  <Td>
                    <P>Row 3 with paragraph</P>
                  </Td>
                  <Td>
                    Row 3 with <Code>code</Code>
                  </Td>
                  <Td>
                    <P>
                      Row 3 with <b>medium paragraph</b>
                    </P>
                  </Td>
                  <Td align="right">
                    Row 3 with <b>medium text</b>
                  </Td>
                </Tr>
              </tbody>
            </Table>
          </Table.ScrollView>
        )
      }

      return <BasicTable />
    }}
  </ComponentBox>
)

export const HorizontalScroll = () => (
  <ComponentBox hideCode data-visual-test="table-horizontal-scroll">
    <Table.ScrollView style={{ maxWidth: '32rem' }}>
      <Table style={{ minWidth: '48rem' }}>
        <caption className="dnb-sr-only">Account transactions</caption>
        <thead>
          <Tr>
            <Th>Date</Th>
            <Th>Description</Th>
            <Th>Account</Th>
            <Th>Status</Th>
            <Th align="right">Amount</Th>
          </Tr>
        </thead>
        <tbody>
          <Tr>
            <Td>9 Nov 2026</Td>
            <Td>Monthly savings</Td>
            <Td>Savings account</Td>
            <Td>Completed</Td>
            <Td align="right">2 500,00 kr</Td>
          </Tr>
          <Tr>
            <Td>8 Nov 2026</Td>
            <Td>Electricity bill</Td>
            <Td>Everyday account</Td>
            <Td>Completed</Td>
            <Td align="right">−850,00 kr</Td>
          </Tr>
          <Tr>
            <Td>7 Nov 2026</Td>
            <Td>Grocery shopping</Td>
            <Td>Everyday account</Td>
            <Td>Completed</Td>
            <Td align="right">−624,50 kr</Td>
          </Tr>
        </tbody>
      </Table>
    </Table.ScrollView>
  </ComponentBox>
)

export const SizeMedium = () => (
  <ComponentBox hideCode data-visual-test="table-size-medium">
    <Table.ScrollView>
      <Table size="medium">
        <caption className="dnb-sr-only">A Table Caption</caption>
        <thead>
          <Tr>
            <Th>Column</Th>
            <Th sortable>
              <Th.SortButton text="Sortable" title="Sort table column" />
            </Th>
            <Th align="right">Column</Th>
          </Tr>
        </thead>
        <tbody>
          <Tr>
            <Td>Row 1</Td>
            <Td>Row 1</Td>
            <Td align="right">Row 1</Td>
          </Tr>
          <Tr>
            <Td>
              <P>Row 2 with paragraph</P>
            </Td>
            <Td>
              <P>
                Row 2 with <b>medium paragraph</b>
              </P>
            </Td>
            <Td align="right">
              Row 2 with <b>medium text</b>
            </Td>
          </Tr>
        </tbody>
      </Table>
    </Table.ScrollView>
  </ComponentBox>
)

export const SizeSmall = () => (
  <ComponentBox hideCode data-visual-test="table-size-small">
    <Table.ScrollView>
      <Table size="small">
        <caption className="dnb-sr-only">A Table Caption</caption>
        <thead>
          <Tr>
            <Th>Column</Th>
            <Th sortable>
              <Th.SortButton text="Sortable" title="Sort table column" />
            </Th>
            <Th align="right">Column</Th>
          </Tr>
        </thead>
        <tbody>
          <Tr>
            <Td>Row 1</Td>
            <Td>Row 1</Td>
            <Td align="right">Row 1</Td>
          </Tr>
          <Tr>
            <Td>
              <P size="small">Row 2 with paragraph</P>
            </Td>
            <Td>
              <P size="small">
                Row 2 with <b>medium paragraph</b>
              </P>
            </Td>
            <Td align="right">
              Row 2 with <b>medium text</b>
            </Td>
          </Tr>
        </tbody>
      </Table>
    </Table.ScrollView>
  </ComponentBox>
)

export const VariantComplex = () => (
  <ComponentBox hideCode data-visual-test="table-complex">
    <Table.ScrollView>
      <Table border outline>
        <caption>A Table Caption</caption>
        <thead>
          <Tr noWrap>
            <Th>
              <VisuallyHidden>Column 1</VisuallyHidden>
            </Th>
            <Th>
              Column 2<br />
              newline
            </Th>
            <Th colSpan={2}>Column 3 that spans</Th>
          </Tr>
        </thead>
        <tbody>
          <Tr variant="even">
            <Th scope="rowgroup" rowSpan={2}>
              Row 1+2 Header
            </Th>
            <Td rowSpan={2}>Row 1 that spans</Td>
            <Td>Row 1</Td>
            <Td>Row 1</Td>
          </Tr>
          <Tr variant="even">
            <Td>Row 2</Td>
            <Td>Row 2</Td>
          </Tr>
          <Tr>
            <Th scope="row">
              Row 3 Header <br />
              newline
            </Th>
            <Td>Row 3</Td>
            <Td spacing="horizontal">
              <Button variant="secondary">Button</Button>
            </Td>
            <Td noSpacing align="right">
              <Code>noSpacing + align="right"</Code>
            </Td>
          </Tr>
          <Tr>
            <Th scope="row">Row 4 Header</Th>
            <Td>Row 4</Td>
            <Td colSpan={2}>Row 4</Td>
          </Tr>
        </tbody>
      </Table>
    </Table.ScrollView>
  </ComponentBox>
)

export const RowScopeOnly = () => (
  <ComponentBox
    socialPreview
    hideCode
    data-visual-test="table-row-scope-only"
  >
    <Table.ScrollView>
      <Table outline border>
        <caption>A Table Caption</caption>
        <tbody>
          <Tr>
            <Th scope="row">Header A</Th>
            <Td>Row 1</Td>
            <Td>Row 1</Td>
          </Tr>
          <Tr>
            <Th>Header B</Th>
            <Td>Row 2</Td>
            <Td>Row 2</Td>
          </Tr>
        </tbody>
      </Table>
    </Table.ScrollView>
  </ComponentBox>
)

export const NoStriped = () => (
  <ComponentBox hideCode data-visual-test="table-no-striped">
    <Table.ScrollView>
      <Table striped={false}>
        <caption className="dnb-sr-only">A Table Caption</caption>
        <thead>
          <Tr>
            <Th>Column A</Th>
            <Th>Column B</Th>
            <Th>Column C</Th>
          </Tr>
        </thead>
        <tbody>
          <Tr>
            <Td>Row 1</Td>
            <Td>Row 1</Td>
            <Td>Row 1</Td>
          </Tr>
          <Tr>
            <Td>Row 2</Td>
            <Td>Row 2</Td>
            <Td>Row 2</Td>
          </Tr>
          <Tr>
            <Td>Row 3</Td>
            <Td>Row 3</Td>
            <Td>Row 3</Td>
          </Tr>
        </tbody>
      </Table>
    </Table.ScrollView>
  </ComponentBox>
)

export const VariantFixed = () => (
  <ComponentBox hideCode data-visual-test="table-fixed">
    {() => {
      const FixedTable = styled(Table)`
        min-width: 70rem;

        /* Define the width of the THs so they are aligned across tables */
        thead {
          th:nth-of-type(1) {
            width: 30%;
          }
          th:nth-of-type(2) {
            width: 20%;
          }
          th:nth-of-type(3) {
            width: 10%;
          }
          th:nth-of-type(4) {
            width: 10%;
          }
          th:nth-of-type(5) {
            width: 5%;
          }
          th:nth-of-type(6) {
            width: 5%;
          }
          th:nth-of-type(7) {
            width: 5%;
          }
          th:nth-of-type(8) {
            width: 5%;
          }
        }
      `
      return (
        <Table.ScrollView>
          <FixedTable fixed>
            <caption className="dnb-sr-only">A Table Caption</caption>
            <thead>
              <Tr noWrap>
                <Th>Column 1</Th>
                <Th>Column 2</Th>
                <Th>Column 3</Th>
                <Th>Column 4</Th>
                <Th>Column 5</Th>
                <Th>Column 6</Th>
                <Th>Column 7</Th>
                <Th align="right">Column 8</Th>
              </Tr>
            </thead>
            <tbody>
              <Tr>
                <Td>Row 1</Td>
                <Td>Row 1</Td>
                <Td>Row 1</Td>
                <Td>Row 1</Td>
                <Td>Row 1</Td>
                <Td>Row 1</Td>
                <Td>Row 1</Td>
                <Td align="right">Row 1</Td>
              </Tr>
              <Tr>
                <Td>Row 2</Td>
                <Td>Row 2</Td>
                <Td>Row 2</Td>
                <Td>Row 2</Td>
                <Td>Row 2</Td>
                <Td>Row 2</Td>
                <Td>Row 2</Td>
                <Td align="right">Row 2</Td>
              </Tr>
              <Tr>
                <Td>Row 3</Td>
                <Td>Row 3</Td>
                <Td>Row 3</Td>
                <Td>Row 3</Td>
                <Td>Row 3</Td>
                <Td>Row 3</Td>
                <Td>Row 3</Td>
                <Td align="right">Row 3</Td>
              </Tr>
              <Tr>
                <Td>Row 4</Td>
                <Td>Row 4</Td>
                <Td>Row 4</Td>
                <Td>Row 4</Td>
                <Td>Row 4</Td>
                <Td>Row 4</Td>
                <Td>Row 4</Td>
                <Td align="right">Row 4</Td>
              </Tr>
            </tbody>
          </FixedTable>
        </Table.ScrollView>
      )
    }}
  </ComponentBox>
)

export const StackedContainer = () => {
  const isFullscreen = /data-visual-test|fullscreen/.test(
    globalThis?.location?.href
  )
  return (
    <ComponentBox
      hideCode
      data-visual-test="table-container"
      scope={{ TableContainer, isFullscreen }}
    >
      {() => {
        const StyledContainer = styled(TableContainer)`
          /*
            Define the width of the THs so they are aligned across tables.
            A "fixed" table width is needed in order to align all tables to act with the same column widths.
          */
          &,
          .dnb-table__scroll-view {
            max-width: 70rem;
          }
          .dnb-table__container__body {
            min-width: 800px;
          }
          table {
            th:nth-of-type(1),
            td:nth-of-type(1) {
              width: 30%;
            }
            th:nth-of-type(2) {
              width: 30%;
            }
            th:nth-of-type(3) {
              width: 20%;
            }
            th:nth-of-type(4) {
              width: 20%;
            }
          }
        `
        return (
          <StyledContainer
            aria-label="I contain two tables"
            bottom="large"
          >
            <TableContainer.Head>
              <H2>Header</H2>
              <P top>Text</P>
            </TableContainer.Head>

            <TableContainer.Body>
              <Table
                fixed
                border
                sticky
                stickyOffset={isFullscreen ? 0 : '3.5rem'}
              >
                <caption className="dnb-sr-only">Table One</caption>
                <thead>
                  <Tr noWrap>
                    <Th>
                      I have a superscript{' '}
                      <sup>
                        <Anchor href="#unique-ref-id">1</Anchor>
                      </sup>
                    </Th>
                    <Th>Column 2</Th>
                    <Th>Column 3</Th>
                    <Th>Column 4</Th>
                  </Tr>
                </thead>
                <tbody>
                  <Tr>
                    <Td>Row 1</Td>
                    <Td>Row 1</Td>
                    <Td>Row 1</Td>
                    <Td>Row 1</Td>
                  </Tr>
                  <Tr>
                    <Td>Row 2</Td>
                    <Td>Row 2</Td>
                    <Td>Row 2</Td>
                    <Td>Row 2</Td>
                  </Tr>
                </tbody>
              </Table>

              <Table
                fixed
                border
                sticky
                stickyOffset={isFullscreen ? 0 : '3.5rem'}
              >
                <caption className="dnb-sr-only">Table Two</caption>
                <thead>
                  <Tr noWrap>
                    <Th>Column 1</Th>
                    <Th>Column 2</Th>
                    <Th>Column 3</Th>
                    <Th>Column 4</Th>
                  </Tr>
                </thead>
                <tbody>
                  <Tr>
                    <Td rowSpan={2}>Row 1</Td>
                    <Td>Row 1</Td>
                    <Td>Row 1</Td>
                    <Td>Row 1</Td>
                  </Tr>
                  <Tr>
                    <Td rowSpan={2}>Row 2</Td>
                    <Td>Row 2</Td>
                    <Td>Row 2</Td>
                  </Tr>
                  <Tr>
                    <Td>Row 3</Td>
                    <Td>Row 3</Td>
                    <Td>Row 3</Td>
                  </Tr>
                </tbody>
              </Table>

              <Table fixed border>
                <tbody>
                  <Tr>
                    <Th scope="rowgroup" rowSpan={2}>
                      Row Header Group
                    </Th>
                    <Td>Row 1</Td>
                    <Td>Row 1</Td>
                  </Tr>
                  <Tr>
                    <Td>Row 2</Td>
                    <Td>Row 2</Td>
                  </Tr>
                </tbody>
              </Table>
            </TableContainer.Body>

            <TableContainer.Foot>
              <P id="unique-ref-id">Footer</P>
            </TableContainer.Foot>
          </StyledContainer>
        )
      }}
    </ComponentBox>
  )
}

export const ContainerEmptyHeaderFooter = () => {
  return (
    <ComponentBox
      hideCode
      data-visual-test="table-container-empty"
      scope={{ TableContainer }}
    >
      {() => {
        return (
          <TableContainer bottom="large">
            <TableContainer.Body>
              <Table border>
                <thead>
                  <Tr>
                    <Th>Column 1</Th>
                    <Th>Column 2</Th>
                    <Th>Column 3</Th>
                    <Th>Column 4</Th>
                  </Tr>
                </thead>
                <tbody>
                  <Tr>
                    <Td>Row 1</Td>
                    <Td>Row 1</Td>
                    <Td>Row 1</Td>
                    <Td>Row 1</Td>
                  </Tr>
                  <Tr>
                    <Td>Row 2</Td>
                    <Td>Row 2</Td>
                    <Td>Row 2</Td>
                    <Td>Row 2</Td>
                  </Tr>
                </tbody>
              </Table>
            </TableContainer.Body>
          </TableContainer>
        )
      }}
    </ComponentBox>
  )
}

export const ClassHelpers = () => (
  <ComponentBox hideCode data-visual-test="table-classes">
    <Table.ScrollView>
      <table className="dnb-table">
        <thead>
          <tr className="dnb-table__tr">
            <th className="dnb-table__th">.dnb-table__th</th>
            <Th sortable reversed>
              <Th.SortButton
                text="dnb-table--reversed"
                title="dnb-table__th dnb-table--sortable dnb-table--reversed"
              />
            </Th>
            <Th sortable active>
              <Th.SortButton
                text="dnb-table--active"
                title="dnb-table__th dnb-table--sortable dnb-table--active"
              />
            </Th>
          </tr>
        </thead>
        <tbody>
          <tr className="dnb-table__tr dnb-table__tr--even">
            <td colSpan={3} className="dnb-table__td">
              .dnb-table__tr--even{' > '}.dnb-table__td
            </td>
          </tr>
          <tr className="dnb-table__tr dnb-table__tr--odd">
            <td colSpan={3} className="dnb-table__td">
              .dnb-table__tr--odd{' > '}.dnb-table__td
            </td>
          </tr>
        </tbody>
      </table>
    </Table.ScrollView>
  </ComponentBox>
)

export const LongHeader = () => (
  <ComponentBox hideCode data-visual-test="table-header">
    <Table.ScrollView>
      <Table>
        <caption className="dnb-sr-only">A Table Caption</caption>
        <thead>
          <Tr>
            <Th colSpan={2}>
              Static long header senectus ornare convallis ut at erat
              imperdiet commodo
            </Th>
            <Th sortable reversed>
              <Th.SortButton
                text="Sortable long header ridiculus laoreet turpis netus at vitae"
                title="Sort table column"
              />
            </Th>
            <Th align="right" sortable active>
              <Th.SortButton
                text="Active and right aligned long header ridiculus laoreet turpis netus at vitae"
                title="Sort table column"
              />
            </Th>
          </Tr>
        </thead>
        <tbody>
          <Tr>
            <Td colSpan={4}>
              <P>col span of 4</P>
            </Td>
          </Tr>
        </tbody>
      </Table>
    </Table.ScrollView>
  </ComponentBox>
)

export const Accordion = () => (
  <ComponentBox hideCode data-visual-test="table-accordion">
    {() => {
      const AccordionTable = ({ id, showCheckbox = false, ...props }) => {
        const TdCheckbox = () => {
          return <Checkbox label="Select row" labelSrOnly />
        }
        const TdInput = () => {
          return <Input label="Label" labelSrOnly size={4} />
        }

        const Row = ({ nr, ...rest }) => {
          return (
            <Tr id={id + '-' + nr} {...rest}>
              <Td>{showCheckbox ? <TdCheckbox /> : 'Row ' + nr}</Td>
              <Td>Row {nr}</Td>
              <Td spacing="horizontal">
                <TdInput />
              </Td>
              <Td align="right">Row {nr}</Td>

              <Td.AccordionContent>
                <Section innerSpace={{ block: 'small' }}>
                  <Dl>
                    <Dt
                      id={
                        nr === '2' ? id + '-open-on-find-match' : undefined
                      }
                    >
                      Favorittfarge
                    </Dt>
                    <Dd>Grønn</Dd>
                  </Dl>
                </Section>
              </Td.AccordionContent>
            </Tr>
          )
        }

        return (
          <Table mode="accordion" id={id} {...props}>
            <caption className="dnb-sr-only">A Table Caption</caption>

            <thead>
              <Tr>
                <Th>Column A</Th>
                <Th>Column B</Th>
                <Th>Column C</Th>
                <Th align="right">Column D</Th>
              </Tr>
            </thead>

            <tbody>
              <Row nr="1" />
              <Row nr="2" keepInDOM />
              <Row nr="3" expanded />
            </tbody>
          </Table>
        )
      }

      return (
        <>
          <Table.ScrollView>
            <AccordionTable
              id="accordion-table-1"
              showCheckbox
              accordionChevronPlacement="right"
            />
          </Table.ScrollView>

          <Table.ScrollView top>
            <AccordionTable
              id="accordion-table-2"
              border
              outline
              size="medium"
            />
          </Table.ScrollView>
        </>
      )
    }}
  </ComponentBox>
)

export const AccordionMixed = () => (
  <ComponentBox hideCode data-visual-test="table-accordion-mixed">
    {() => {
      const AccordionTable = ({ id, showCheckbox = false, ...props }) => {
        const TdCheckbox = () => {
          return <Checkbox label="Select row" labelSrOnly />
        }
        const TdInput = () => {
          return <Input label="Label" labelSrOnly size={4} />
        }

        return (
          <Table mode="accordion" id={id} {...props}>
            <caption className="dnb-sr-only">A Table Caption</caption>

            <thead>
              <Tr>
                <Th>Column A</Th>
                <Th>Column B</Th>
                <Th>Column C</Th>
                <Th align="right">Column D</Th>
              </Tr>
            </thead>

            <tbody>
              <Tr id={id + '-' + 1}>
                <Td>{showCheckbox ? <TdCheckbox /> : 'Row ' + 1}</Td>
                <Td>Row {1}</Td>
                <Td spacing="horizontal">
                  <TdInput />
                </Td>
                <Td align="right">Row {1}</Td>

                <Td.AccordionContent>
                  <Section innerSpace={{ block: 'small' }}>
                    <Dl>
                      <Dt>Favorittfarge</Dt>
                      <Dd>Grønn</Dd>
                    </Dl>
                  </Section>
                </Td.AccordionContent>
              </Tr>
              <Tr id={id + '-' + 2}>
                <Td>{showCheckbox ? <TdCheckbox /> : 'Row ' + 2}</Td>
                <Td>Row {2}</Td>
                <Td spacing="horizontal">
                  <TdInput />
                </Td>
                <Td align="right">Row {2}</Td>
              </Tr>
              <Tr id={id + '-' + 3}>
                <Td>{showCheckbox ? <TdCheckbox /> : 'Row ' + 3}</Td>
                <Td>Row {3}</Td>
                <Td spacing="horizontal">
                  <TdInput />
                </Td>
                <Td align="right">Row {3}</Td>

                <Td.AccordionContent>
                  <Section innerSpace={{ block: 'small' }}>
                    <Dl>
                      <Dt>Favorittfarge</Dt>
                      <Dd>Grønn</Dd>
                    </Dl>
                  </Section>
                </Td.AccordionContent>
              </Tr>
            </tbody>
          </Table>
        )
      }

      return (
        <>
          <Table.ScrollView>
            <AccordionTable
              id="accordion-table-mixed-1"
              showCheckbox
              accordionChevronPlacement="right"
            />
          </Table.ScrollView>

          <Table.ScrollView top>
            <AccordionTable
              id="accordion-table-mixed-2"
              border
              outline
              size="medium"
            />
          </Table.ScrollView>
        </>
      )
    }}
  </ComponentBox>
)

export const AccordionRow = () => {
  return (
    <ComponentBox hideCode data-visual-test="table-accordion-rows">
      {() => {
        const firstRowContent = [
          {
            label: 'Expanded 1.1',
          },
          {
            label: 'Expanded 1.2 with a lot of text',
          },
        ]
        return (
          <Table.ScrollView>
            <Table mode="accordion" accordionChevronPlacement="right">
              <thead>
                <Tr>
                  <Th noWrap style={{ width: '25%' }}>
                    Column A
                  </Th>
                  <Th noWrap style={{ width: '25%' }}>
                    Column B
                  </Th>
                  <Th noWrap style={{ width: '25%' }}>
                    Column C
                  </Th>
                  <Th noWrap style={{ width: '25%' }}>
                    Column D
                  </Th>
                </Tr>
              </thead>

              <tbody>
                <Tr>
                  <Td>Row 1</Td>
                  <Td>Row 1</Td>
                  <Td>Row 1</Td>
                  <Td>Row 1</Td>

                  {firstRowContent.map(({ label }) => (
                    <Tr.AccordionContent key={label}>
                      <Td>{label}</Td>
                      <Td>{label}</Td>
                      <Td>{label}</Td>
                      <Td>{label}</Td>
                    </Tr.AccordionContent>
                  ))}
                </Tr>

                <Tr>
                  <Td>Row 2</Td>
                  <Td>Row 2</Td>
                  <Td>Row 2</Td>
                  <Td>Row 2</Td>

                  <Tr.AccordionContent>
                    <Td>Expanded 2.1 with a lot of text</Td>
                    <Td>Expanded 2.1</Td>
                    <Td>Expanded 2.1</Td>
                    <Td>Expanded 2.1</Td>
                  </Tr.AccordionContent>

                  <Tr.AccordionContent>
                    <Td>Expanded 2.2 with a lot of text</Td>
                    <Td>Expanded 2.2</Td>
                    <Td>Expanded 2.2</Td>
                    <Td>Expanded 2.2</Td>
                  </Tr.AccordionContent>

                  <Tr.AccordionContent>
                    <Td>Expanded 2.3 with a lot of text</Td>
                    <Td>Expanded 2.3</Td>
                    <Td>Expanded 2.3</Td>
                    <Td>Expanded 2.3</Td>
                  </Tr.AccordionContent>
                </Tr>
              </tbody>
            </Table>
          </Table.ScrollView>
        )
      }}
    </ComponentBox>
  )
}

export const KeyboardNavigation = () => (
  <ComponentBox scope={{ useTableKeyboardNavigation, trashIcon, Field }}>
    {() => {
      const KeyboardNavigationTable = () => {
        const navRef = useTableKeyboardNavigation()

        return (
          <Table.ScrollView>
            <Table border outline ref={navRef}>
              <caption className="dnb-sr-only">
                Keyboard navigable table
              </caption>

              <thead>
                <tr>
                  <Th>Name</Th>
                  <Th>Email</Th>
                  <Th>Action</Th>
                </tr>
              </thead>

              <tbody>
                <tr>
                  <Td>
                    <Field.Name label="Name" labelSrOnly value="Ola" />
                  </Td>
                  <Td>
                    <Field.Email labelSrOnly value="ola@example.no" />
                  </Td>
                  <Td verticalAlign="middle">
                    <Button
                      variant="tertiary"
                      icon={trashIcon}
                      aria-label="Delete row"
                      tooltip="Delete row"
                    />
                  </Td>
                </tr>
                <tr>
                  <Td>
                    <Field.Name
                      label="Name"
                      labelSrOnly
                      value="Kari"
                      multiline
                    />
                  </Td>
                  <Td>
                    <Field.Email
                      labelSrOnly
                      value="kari@example.no"
                      multiline
                    />
                  </Td>
                  <Td verticalAlign="middle">
                    <Button
                      variant="tertiary"
                      icon={trashIcon}
                      aria-label="Delete row"
                      tooltip="Delete row"
                    />
                  </Td>
                </tr>
                <tr>
                  <Td>
                    <Field.Number
                      label="Quantity"
                      labelSrOnly
                      showStepControls
                      width="small"
                      value={1}
                    />
                  </Td>
                  <Td>
                    <Field.Number
                      label="Quantity"
                      labelSrOnly
                      showStepControls
                      width="small"
                      value={2}
                    />
                  </Td>
                  <Td verticalAlign="middle">
                    <Button
                      variant="tertiary"
                      icon={trashIcon}
                      aria-label="Delete row"
                      tooltip="Delete row"
                    />
                  </Td>
                </tr>
                <tr>
                  <Td>Kari</Td>
                  <Td>kari@example.no</Td>
                  <Td>
                    <Button
                      variant="tertiary"
                      icon={trashIcon}
                      aria-label="Delete row"
                      tooltip="Delete row"
                    />
                  </Td>
                </tr>
              </tbody>
            </Table>
          </Table.ScrollView>
        )
      }

      return <KeyboardNavigationTable />
    }}
  </ComponentBox>
)

export const ClickableRows = () => (
  <ComponentBox hideCode data-visual-test="table-navigation">
    {() => {
      const NavigationTable = ({ id, showCheckbox = false, ...props }) => {
        const TdCheckbox = () => {
          return <Checkbox label="Select row" labelSrOnly />
        }
        const TdInput = () => {
          return <Input label="Label" labelSrOnly size={4} />
        }

        const Row = ({ nr }) => {
          const shareId = id + '-' + nr
          const handleClick = useCallback((_event, { trElement }) => {
            console.log('Clicked row', trElement.dataset.rowId)
          }, [])

          return (
            <Tr id={shareId} data-row-id={nr} onClick={handleClick}>
              <Td>{showCheckbox ? <TdCheckbox /> : 'Row ' + nr}</Td>
              <Td>Row {nr}</Td>
              <Td spacing="horizontal">
                <TdInput />
              </Td>
              <Td align="right">Row {nr}</Td>
            </Tr>
          )
        }

        return (
          <Table mode="navigation" id={id} {...props}>
            <caption className="dnb-sr-only">A Table Caption</caption>

            <thead>
              <Tr>
                <Th>Column A</Th>
                <Th>Column B</Th>
                <Th>Column C</Th>
                <Th align="right">Column D</Th>
              </Tr>
            </thead>

            <tbody>
              <Row nr="1" />
              <Row nr="2" />
              <Row nr="3" />
            </tbody>
          </Table>
        )
      }

      return (
        <>
          <Table.ScrollView>
            <NavigationTable id="navigation-table-1" showCheckbox />
          </Table.ScrollView>

          <Table.ScrollView top>
            <NavigationTable
              id="navigation-table-2"
              border
              outline
              size="medium"
            />
          </Table.ScrollView>
        </>
      )
    }}
  </ComponentBox>
)

export const NavigationMixed = () => (
  <ComponentBox hideCode data-visual-test="table-navigation-mixed">
    {() => {
      const NavigationTable = ({ id, showCheckbox = false, ...props }) => {
        const TdCheckbox = () => {
          return <Checkbox label="Select row" labelSrOnly />
        }
        const TdInput = () => {
          return <Input label="Label" labelSrOnly size={4} />
        }
        const handleClick = useCallback((_event, { trElement }) => {
          console.log('Clicked row', trElement.dataset.rowId)
        }, [])

        return (
          <Table mode="navigation" id={id} {...props}>
            <caption className="dnb-sr-only">A Table Caption</caption>

            <thead>
              <Tr>
                <Th>Column A</Th>
                <Th>Column B</Th>
                <Th>Column C</Th>
                <Th align="right">Column D</Th>
              </Tr>
            </thead>

            <tbody>
              <Tr id={id + '-' + 1} data-row-id={1} onClick={handleClick}>
                <Td>{showCheckbox ? <TdCheckbox /> : 'Row ' + 1}</Td>
                <Td>Row {1}</Td>
                <Td spacing="horizontal">
                  <TdInput />
                </Td>
                <Td align="right">Row {1}</Td>
              </Tr>
              <Tr id={id + '-' + 2}>
                <Td>{showCheckbox ? <TdCheckbox /> : 'Row ' + 2}</Td>
                <Td>Row {2}</Td>
                <Td spacing="horizontal">
                  <TdInput />
                </Td>
                <Td align="right">Row {2}</Td>
              </Tr>
              <Tr id={id + '-' + 3} data-row-id={3} onClick={handleClick}>
                <Td>{showCheckbox ? <TdCheckbox /> : 'Row ' + 3}</Td>
                <Td>Row {3}</Td>
                <Td spacing="horizontal">
                  <TdInput />
                </Td>
                <Td align="right">Row {3}</Td>
              </Tr>
            </tbody>
          </Table>
        )
      }

      return (
        <>
          <Table.ScrollView>
            <NavigationTable
              id="navigation-table-mixed-1"
              showCheckbox
              accordionChevronPlacement="right"
            />
          </Table.ScrollView>

          <Table.ScrollView top>
            <NavigationTable
              id="navigation-table-mixed-2"
              border
              outline
              size="medium"
            />
          </Table.ScrollView>
        </>
      )
    }}
  </ComponentBox>
)

export const ClickableCells = () => (
  <ComponentBox
    hideCode
    data-visual-test="table-navigation-cell"
    scope={{ eyeIcon, launchIcon }}
  >
    {() => {
      const handleClick = (event, { trElement, thElement }) => {
        console.log(
          `Clicked row ${trElement.dataset.rowId}, column "${thElement?.dataset.columnId}"`
        )
      }
      const handleSelectedClick = (
        event,
        { trElement, thElement, isSelected, setSelected }
      ) => {
        const selected = setSelected(!isSelected)
        console.log(
          `Selected: "${selected}" on row ${trElement.dataset.rowId}, column "${thElement?.dataset.columnId}"`
        )
      }

      return (
        <Table.ScrollView>
          <Table border outline>
            <caption className="dnb-sr-only">A Table Caption</caption>

            <thead>
              <Tr>
                <Th style={{ width: '50%' }} data-column-id="account">
                  Account
                </Th>
                <Th style={{ width: '35%' }} data-column-id="balance">
                  Balance
                </Th>
                <Th style={{ width: '15%' }} data-column-id="type">
                  Details
                </Th>
              </Tr>
            </thead>

            <tbody>
              <Tr data-row-id="1" verticalAlign="middle">
                <Td onClick={handleClick}>Savings Account</Td>
                <Td onClick={handleClick}>1 234,56 kr</Td>
                <Td onClick={handleClick}>Default</Td>
              </Tr>
              <Tr data-row-id="2" verticalAlign="middle">
                <Td icon={launchIcon} onClick={handleClick}>
                  Checking Account
                </Td>
                <Td icon={launchIcon} onClick={handleClick}>
                  5 678,90 kr
                </Td>
                <Td icon={launchIcon} onClick={handleClick}>
                  Custom icon
                </Td>
              </Tr>
              <Tr data-row-id="3" verticalAlign="middle">
                <Td
                  icon={eyeIcon}
                  selected={false}
                  onClick={handleSelectedClick}
                >
                  Press me to select with a lot of text
                </Td>
                <Td
                  icon={eyeIcon}
                  selected={false}
                  onClick={handleSelectedClick}
                >
                  12 345,00 kr
                </Td>
                <Td
                  icon={eyeIcon}
                  selected={false}
                  onClick={handleSelectedClick}
                >
                  Selectable
                </Td>
              </Tr>
            </tbody>
          </Table>
        </Table.ScrollView>
      )
    }}
  </ComponentBox>
)

export const Sticky = () => {
  const isFullscreen = /data-visual-test|fullscreen/.test(
    globalThis?.location?.href
  )
  return (
    <ComponentBox hideCode scope={{ isFullscreen }}>
      <Table.ScrollView>
        <Table
          sticky
          stickyOffset={isFullscreen ? 0 : '3.5rem'}
          style={{ minWidth: '60rem' }}
        >
          <caption className="dnb-sr-only">
            Historical exchange rates (sample data)
          </caption>
          <thead>
            <Tr>
              <Th scope="col">Date</Th>
              {['USD', 'EUR', 'GBP', 'SEK', 'DKK', 'CHF', 'JPY'].map(
                (currency) => (
                  <Th key={currency} scope="col" align="right">
                    {currency}
                  </Th>
                )
              )}
            </Tr>
          </thead>
          <tbody>
            {Array.from({ length: 20 }, (_, index) => (
              <Tr key={index}>
                <Th scope="row">
                  2026-01-{String(20 - index).padStart(2, '0')}
                </Th>
                <Td align="right">10.1234</Td>
                <Td align="right">11.5678</Td>
                <Td align="right">13.4567</Td>
                <Td align="right">1.0234</Td>
                <Td align="right">1.5501</Td>
                <Td align="right">12.3456</Td>
                <Td align="right">0.0678</Td>
              </Tr>
            ))}
          </tbody>
        </Table>
      </Table.ScrollView>
    </ComponentBox>
  )
}

export const StickyColumn = () => {
  return (
    <ComponentBox data-visual-test="table-sticky-column">
      <Table.ScrollView style={{ maxHeight: '20rem' }}>
        <Table
          sticky="css-position"
          stickyColumn="first"
          style={{ minWidth: '70rem' }}
        >
          <caption className="dnb-sr-only">Funds (sample data)</caption>
          <thead>
            <Tr>
              <Th scope="col" style={{ width: '1%' }}>
                Fund
              </Th>
              <Th scope="col" align="right">
                Units
              </Th>
              <Th scope="col" align="right">
                Price
              </Th>
              <Th scope="col" align="right">
                Last day
              </Th>
              <Th scope="col" align="right">
                This year
              </Th>
              <Th scope="col" align="right">
                1 year
              </Th>
              <Th scope="col" align="right">
                3 years
              </Th>
              <Th scope="col" align="right">
                5 years
              </Th>
              <Th scope="col" align="right">
                Value
              </Th>
            </Tr>
          </thead>
          <tbody>
            {[
              'Global Index',
              'Nordic Equity',
              'Emerging Markets',
              'Norwegian Bonds',
              'Technology',
              'Health Care',
              'Renewable Energy',
              'Real Estate',
            ].map((fund) => (
              <Tr key={fund}>
                <Th scope="row">{fund}</Th>
                <Td align="right">100</Td>
                <Td align="right">NOK 1,234.56</Td>
                <Td align="right">+1.23%</Td>
                <Td align="right">+4.56%</Td>
                <Td align="right">+7.89%</Td>
                <Td align="right">+12.34%</Td>
                <Td align="right">+23.45%</Td>
                <Td align="right">NOK 123,456</Td>
              </Tr>
            ))}
          </tbody>
        </Table>
      </Table.ScrollView>
    </ComponentBox>
  )
}

export const StickyColumnLast = () => {
  return (
    <ComponentBox
      data-visual-test="table-sticky-column-last"
      scope={{ composeIcon }}
    >
      <Table.ScrollView>
        <Table
          stickyColumn="last"
          outline
          border
          style={{ minWidth: '70rem' }}
        >
          <caption className="dnb-sr-only">Payments (sample data)</caption>
          <thead>
            <Tr>
              <Th scope="col">Recipient</Th>
              <Th scope="col">Due date</Th>
              <Th scope="col">From account</Th>
              <Th scope="col">To account</Th>
              <Th scope="col">Message</Th>
              <Th scope="col" align="right">
                Amount
              </Th>
              <Th scope="col">
                <VisuallyHidden>Actions</VisuallyHidden>
              </Th>
            </Tr>
          </thead>
          <tbody>
            {['Electricity', 'Rent', 'Insurance'].map((recipient) => (
              <Tr key={recipient}>
                <Td>{recipient}</Td>
                <Td>2026-12-20</Td>
                <Td>1234 56 78901</Td>
                <Td>9876 54 32109</Td>
                <Td>Invoice 2026-11</Td>
                <Td align="right">NOK 1,234.56</Td>
                <Td>
                  <Button
                    variant="tertiary"
                    icon={composeIcon}
                    iconPosition="left"
                    text="Edit"
                    aria-label={`Edit ${recipient}`}
                  />
                </Td>
              </Tr>
            ))}
          </tbody>
        </Table>
      </Table.ScrollView>
    </ComponentBox>
  )
}

export const StickyColumnOutline = () => {
  return (
    <ComponentBox hideCode data-visual-test="table-sticky-column-outline">
      <Table.ScrollView style={{ maxHeight: '14rem' }}>
        <Table
          sticky="css-position"
          stickyColumn="first"
          outline
          border
          style={{ minWidth: '70rem' }}
        >
          <thead>
            <Tr>
              <Th>Fund</Th>
              <Th align="right">Units</Th>
              <Th align="right">Price</Th>
              <Th align="right">Last day</Th>
              <Th align="right">This year</Th>
              <Th align="right">1 year</Th>
              <Th align="right">3 years</Th>
              <Th align="right">5 years</Th>
              <Th align="right">Value</Th>
            </Tr>
          </thead>
          <tbody>
            {[
              'Global Index',
              'Nordic Equity',
              'Technology',
              'Health Care',
            ].map((fund) => (
              <Tr key={fund}>
                <Td>{fund}</Td>
                <Td align="right">100</Td>
                <Td align="right">NOK 1,234.56</Td>
                <Td align="right">+1.23%</Td>
                <Td align="right">+4.56%</Td>
                <Td align="right">+7.89%</Td>
                <Td align="right">+12.34%</Td>
                <Td align="right">+23.45%</Td>
                <Td align="right">NOK 123,456</Td>
              </Tr>
            ))}
          </tbody>
        </Table>
      </Table.ScrollView>
    </ComponentBox>
  )
}

export const StickyColumnGroups = () => {
  return (
    <ComponentBox hideCode data-visual-test="table-sticky-column-groups">
      <Table.ScrollView>
        <Table
          stickyColumn="first"
          border="horizontal"
          striped={false}
          style={{ minWidth: '50rem' }}
        >
          <thead>
            <Tr>
              <Th>Fund</Th>
              <Th align="right">Units</Th>
              <Th align="right">Price</Th>
              <Th align="right">This year</Th>
              <Th align="right">Value</Th>
            </Tr>
          </thead>
          {[
            ['Global Index', 'Nordic Equity'],
            ['Technology', 'Health Care'],
          ].map((funds) => (
            <tbody key={funds[0]}>
              {funds.map((fund) => (
                <Tr key={fund}>
                  <Td>{fund}</Td>
                  <Td align="right">100</Td>
                  <Td align="right">NOK 1,234.56</Td>
                  <Td align="right">+4.56%</Td>
                  <Td align="right">NOK 123,456</Td>
                </Tr>
              ))}
            </tbody>
          ))}
        </Table>
      </Table.ScrollView>

      <Table.ScrollView top>
        <Table stickyColumn="last" style={{ minWidth: '50rem' }}>
          <thead>
            <Tr>
              <Th>Fund</Th>
              <Th align="right">Units</Th>
              <Th align="right">Price</Th>
              <Th align="right">This year</Th>
              <Th align="right">Value</Th>
            </Tr>
          </thead>
          {[
            ['Global Index', 'Nordic Equity'],
            ['Technology', 'Health Care'],
          ].map((funds) => (
            <tbody key={funds[0]}>
              {funds.map((fund) => (
                <Tr key={fund}>
                  <Td>{fund}</Td>
                  <Td align="right">100</Td>
                  <Td align="right">NOK 1,234.56</Td>
                  <Td align="right">+4.56%</Td>
                  <Td align="right">NOK 123,456</Td>
                </Tr>
              ))}
            </tbody>
          ))}
        </Table>
      </Table.ScrollView>
    </ComponentBox>
  )
}

export const StickyOutline = () => {
  return (
    <ComponentBox hideCode data-visual-test="table-sticky-outline">
      <Table.ScrollView style={{ maxHeight: '12rem' }}>
        <Table sticky="css-position" outline border>
          <thead>
            <Tr>
              <Th>Column 1</Th>
              <Th>Column 2</Th>
            </Tr>
          </thead>
          <tbody>
            <Tr>
              <Td>Row 1</Td>
              <Td>Row 1</Td>
            </Tr>
            <Tr>
              <Td>Row 2</Td>
              <Td>Row 2</Td>
            </Tr>
            <Tr>
              <Td>Row 3</Td>
              <Td>Row 3</Td>
            </Tr>
            <Tr>
              <Td>Row 4</Td>
              <Td>Row 4</Td>
            </Tr>
            <Tr>
              <Td>Row 5</Td>
              <Td>Row 5</Td>
            </Tr>
            <Tr>
              <Td>Row 6</Td>
              <Td>Row 6</Td>
            </Tr>
          </tbody>
        </Table>
      </Table.ScrollView>
    </ComponentBox>
  )
}

export const StickyMaxHeight = () => {
  return (
    <ComponentBox hideCode data-visual-test="table-sticky">
      <Table.ScrollView style={{ maxHeight: '18rem' }}>
        <Table sticky="css-position">
          <thead>
            <Tr>
              <Th>Column 1</Th>
              <Th>Column 2</Th>
              <Th>Column 3</Th>
              <Th>Column 4</Th>
            </Tr>
          </thead>
          <tbody>
            <Tr>
              <Td>Row 1</Td>
              <Td>Row 1</Td>
              <Td>Row 1</Td>
              <Td>Row 1</Td>
            </Tr>
            <Tr>
              <Td>Row 2</Td>
              <Td>Row 2</Td>
              <Td>Row 2</Td>
              <Td>Row 2</Td>
            </Tr>
            <Tr>
              <Td>Row 3</Td>
              <Td>Row 3</Td>
              <Td>Row 3</Td>
              <Td>Row 3</Td>
            </Tr>
            <Tr>
              <Td>Row 4</Td>
              <Td>Row 4</Td>
              <Td>Row 4</Td>
              <Td>Row 4</Td>
            </Tr>
            <Tr>
              <Td>Row 5</Td>
              <Td>Row 5</Td>
              <Td>Row 5</Td>
              <Td>Row 5</Td>
            </Tr>
            <Tr>
              <Td>Row 6</Td>
              <Td>Row 6</Td>
              <Td>Row 6</Td>
              <Td>Row 6</Td>
            </Tr>
            <Tr>
              <Td>Row 7</Td>
              <Td>Row 7</Td>
              <Td>Row 7</Td>
              <Td>Row 7</Td>
            </Tr>
            <Tr>
              <Td>Row 8</Td>
              <Td>Row 8</Td>
              <Td>Row 8</Td>
              <Td>Row 8</Td>
            </Tr>
            <Tr>
              <Td>Row 9</Td>
              <Td>Row 9</Td>
              <Td>Row 9</Td>
              <Td>Row 9</Td>
            </Tr>
            <Tr>
              <Td>Row 10</Td>
              <Td>Row 10</Td>
              <Td>Row 10</Td>
              <Td>Row 10</Td>
            </Tr>
            <Tr>
              <Td>Row 11</Td>
              <Td>Row 11</Td>
              <Td>Row 11</Td>
              <Td>Row 11</Td>
            </Tr>
            <Tr>
              <Td>Row 12</Td>
              <Td>Row 12</Td>
              <Td>Row 12</Td>
              <Td>Row 12</Td>
            </Tr>
          </tbody>
        </Table>
      </Table.ScrollView>
    </ComponentBox>
  )
}

export function PaginationTable() {
  return (
    <ComponentBox hideCode>
      {() => {
        const TablePagination = () => {
          const amountPerPage = 5
          const [currentPage, setCurrentPage] = useState(1)
          const [data] = useState(() => getDataFromAPI(0, 100))

          return (
            <Pagination
              pageCount={data.length / amountPerPage}
              currentPage={currentPage}
              onChange={({ pageNumber }) => {
                setCurrentPage(pageNumber)
              }}
            >
              <MakeTable
                currentPage={currentPage}
                amountPerPage={amountPerPage}
                data={data}
              />
            </Pagination>
          )

          function getDataFromAPI(offset, max) {
            const list = []

            for (let i = offset + 1, l = offset + max; i <= l; i++) {
              list.push({
                name: 'Row ' + i,
              })
            }

            return list
          }

          function MakeTable({ currentPage, amountPerPage, data }) {
            const offset = currentPage * amountPerPage - amountPerPage
            const tableBody = data
              .slice(offset, offset + amountPerPage)
              .map(({ name }, i) => {
                return (
                  <Tr key={i}>
                    <Td>{name}</Td>
                  </Tr>
                )
              })

            return (
              <Table.ScrollView>
                <Table>
                  <thead>
                    <Tr>
                      <Th>Column</Th>
                    </Tr>
                  </thead>
                  <tbody>{tableBody}</tbody>
                </Table>
              </Table.ScrollView>
            )
          }
        }

        return <TablePagination />
      }}
    </ComponentBox>
  )
}

export const InOneContainer = () => (
  <ComponentBox hideToolbar hidePreview scope={{ TableContainer }}>
    <TableContainer>
      <TableContainer.Head>
        <H2>Heading</H2>
      </TableContainer.Head>

      <TableContainer.Body>
        <Table>Content</Table>
        <Table>Content</Table>
      </TableContainer.Body>

      <TableContainer.Foot>
        <P>Footer</P>
      </TableContainer.Foot>
    </TableContainer>
  </ComponentBox>
)

export const VariantCombinations = () => {
  const ContentVariants = () => (
    <>
      <div data-visual-test="table-combinations-default">
        <CaptionVariants title="Regular content: ">
          <ContentRegular />
        </CaptionVariants>
      </div>
      <div data-visual-test="table-combinations-no-header">
        <CaptionVariants title="No header: ">
          <ContentNoHeader />
        </CaptionVariants>
      </div>
      <div data-visual-test="table-combinations-row-header">
        <CaptionVariants title="Row headers: ">
          <ContentRowHeaders />
        </CaptionVariants>
      </div>
      <div data-visual-test="table-combinations-spanning">
        <CaptionVariants title="Spanning: ">
          <ContentSpanning />
        </CaptionVariants>
      </div>
      <div data-visual-test="table-combinations-row-header-spanning">
        <CaptionVariants title="Row headers spanning: ">
          <ContentRowHeadersSpanning />
        </CaptionVariants>
      </div>
    </>
  )

  const CaptionVariants = ({ title, children }) => (
    <>
      <TableVariants title={title + 'With caption: '}>
        <caption>Caption</caption>
        {children}
      </TableVariants>

      <TableVariants title={title + 'No caption: '}>
        {children}
      </TableVariants>
    </>
  )
  const TableVariants = ({ title, children }) => (
    <>
      {title + 'Basic'}
      <Table>{children}</Table>
      {title + 'Border'}
      <Table border>{children}</Table>
      {title + 'Outline'}
      <Table outline>{children}</Table>
      {title + 'Border and outline'}
      <Table border outline>
        {children}
      </Table>
    </>
  )

  const ContentRegular = () => (
    <>
      <thead>
        <Tr>
          <Th>Th A</Th>
          <Th>Th B</Th>
          <Th>Th C</Th>
        </Tr>
      </thead>
      <tbody>
        <Tr>
          <Td>Td 1</Td>
          <Td>Td 1</Td>
          <Td>Td 1</Td>
        </Tr>
        <Tr>
          <Td>Td 2</Td>
          <Td>Td 2</Td>
          <Td>Td 2</Td>
        </Tr>
        <Tr>
          <Td>Td 3</Td>
          <Td>Td 3</Td>
          <Td>Td 3</Td>
        </Tr>
      </tbody>
    </>
  )

  const ContentNoHeader = () => (
    <>
      <tbody>
        <Tr>
          <Td>Td 1</Td>
          <Td>Td 1</Td>
          <Td>Td 1</Td>
        </Tr>
        <Tr>
          <Td>Td 2</Td>
          <Td>Td 2</Td>
          <Td>Td 2</Td>
        </Tr>
        <Tr>
          <Td>Td 3</Td>
          <Td>Td 3</Td>
          <Td>Td 3</Td>
        </Tr>
      </tbody>
    </>
  )

  const ContentRowHeaders = () => (
    <>
      <tbody>
        <Tr>
          <Th>Th 1</Th>
          <Td>Td 1</Td>
          <Td>Td 1</Td>
        </Tr>
        <Tr>
          <Th>Th 2</Th>
          <Td>Td 2</Td>
          <Td>Td 2</Td>
        </Tr>
        <Tr>
          <Th>Th 3</Th>
          <Td>Td 3</Td>
          <Td>Td 3</Td>
        </Tr>
      </tbody>
    </>
  )

  const ContentSpanning = () => (
    <>
      <thead>
        <Tr>
          <Th colSpan={2}>Th A</Th>
          <Th>Th B</Th>
        </Tr>
      </thead>
      <tbody>
        <Tr>
          <Td>Td 1</Td>
          <Td>Td 1</Td>
          <Td rowSpan={2}>Td 1</Td>
        </Tr>
        <Tr>
          <Td rowSpan={2}>Td 2</Td>
          <Td>Td 2</Td>
        </Tr>
        <Tr>
          <Td>Td 3</Td>
          <Td>Td 3</Td>
        </Tr>
      </tbody>
    </>
  )

  const ContentRowHeadersSpanning = () => (
    <>
      <tbody>
        <Tr>
          <Th rowSpan={2}>Th 1</Th>
          <Td>Td 1</Td>
          <Td>Td 1</Td>
        </Tr>
        <Tr>
          <Td>Td 2</Td>
          <Td>Td 2</Td>
        </Tr>
        <Tr>
          <Th colSpan={2}>Th 3</Th>

          <Td>Td 3</Td>
        </Tr>
      </tbody>
    </>
  )

  return (
    <ComponentBox scope={{ ContentVariants }}>
      <ContentVariants />
    </ComponentBox>
  )
}

export const ResponsiveInCard = () => (
  <ComponentBox
    scope={{ useMedia, composeIcon, stopIcon }}
    hideCode
    data-visual-test="table-one-td"
  >
    {() => {
      const Example = () => {
        const { isSmall, isLarge } = useMedia()

        const header = {
          title: 'Tittel',
          description: 'Beskrivelse',
          status: 'Status',
          deadline: 'Frist',
        }

        const content = {
          title: 'Lorem ipsum',
          description: 'Lorem ipsum',
          status: <Badge content="Ikke påbegynt" />,
          deadline: '17.04.2025',
        }

        const align = isLarge
          ? 'flex-end'
          : isSmall
            ? 'center'
            : 'flex-start'

        const tableRow = (
          <>
            {isLarge ? (
              <Tr>
                <Td>{content.title}</Td>
                <Td>{content.description}</Td>
                <Td>{content.status}</Td>
                <Td>{content.deadline}</Td>
              </Tr>
            ) : (
              <>
                <Tr variant="odd">
                  <Th scope="row">{header.title}</Th>
                  <Td>{content.title}</Td>
                </Tr>
                <Tr>
                  <Th scope="row">{header.description}</Th>
                  <Td>{content.description}</Td>
                </Tr>
                <Tr>
                  <Th scope="row">{header.status}</Th>
                  <Td>{content.status}</Td>
                </Tr>
                <Tr>
                  <Th scope="row">{header.deadline}</Th>
                  <Td>{content.deadline}</Td>
                </Tr>
              </>
            )}

            <Tr variant="odd">
              <Td colSpan={isLarge ? 4 : 2} aria-label={header.title}>
                <Flex.Horizontal justify={align}>
                  <Button
                    variant="tertiary"
                    icon={stopIcon}
                    iconPosition="left"
                  >
                    Avvis signering
                  </Button>
                  <Button variant="secondary" icon={composeIcon}>
                    Start signering
                  </Button>
                </Flex.Horizontal>
              </Td>
            </Tr>
          </>
        )

        const MyTable = () => (
          <Table.ScrollView>
            <Table border outline size="medium">
              {isLarge && (
                <thead>
                  <Tr noWrap>
                    <Th>{header.title}</Th>
                    <Th>{header.description}</Th>
                    <Th>{header.status}</Th>
                    <Th>{header.deadline}</Th>
                  </Tr>
                </thead>
              )}

              <tbody>
                {tableRow}
                {tableRow}
              </tbody>
            </Table>
          </Table.ScrollView>
        )

        return (
          <Card
            title="Card title"
            responsive={false}
            innerSpace={0}
            filled
          >
            <MyTable />
          </Card>
        )
      }

      return <Example />
    }}
  </ComponentBox>
)

export const InCard = () => (
  <ComponentBox
    scope={{ composeIcon, stopIcon, eyeIcon, trashIcon }}
    hideCode
    data-visual-test="table-in-card"
  >
    {() => {
      const MyTable = () => {
        const rows = [
          {
            name: 'Acme Corporation',
            price: '142.50',
            change: 3.24,
          },
          {
            name: 'Globex Industries',
            price: '87.30',
            change: -1.08,
          },
          {
            name: 'Initech Solutions',
            price: '215.00',
            change: 0.75,
          },
          {
            name: 'Umbrella Corp',
            price: '63.80',
            change: -5.12,
          },
        ]

        return (
          <Table.ScrollView>
            <Table outline border>
              <thead>
                <Tr noWrap variant="even">
                  <Th variant="subtle">Stock</Th>
                  <Th variant="subtle" align="right">
                    Price
                  </Th>
                  <Th variant="subtle" align="right">
                    Change
                  </Th>
                  <Th>
                    <VisuallyHidden>Actions</VisuallyHidden>
                  </Th>
                </Tr>
              </thead>

              <tbody>
                {rows.map((row) => (
                  <Tr key={row.name}>
                    <Td>{row.name}</Td>
                    <Td align="right">{row.price}</Td>
                    <Td align="right">
                      <Stat.Trend>
                        <Stat.Percent
                          value={row.change}
                          signDisplay="always"
                          decimals={2}
                        />
                      </Stat.Trend>
                    </Td>
                    <Td align="right">
                      <Button
                        icon={trashIcon}
                        aria-label="Remove from list"
                        tooltip="Remove from list"
                        variant="tertiary"
                        bounding
                      />
                    </Td>
                  </Tr>
                ))}
              </tbody>
            </Table>
          </Table.ScrollView>
        )
      }

      return (
        <Card
          responsive={false}
          innerSpace={0}
          aria-labelledby="my-header"
        >
          <Flex.Horizontal
            stretch
            gap={false}
            justify="space-between"
            align="center"
            innerSpace={{
              top: 'medium',
              bottom: 'x-small',
              inline: 'small',
            }}
          >
            <Flex.Horizontal gap="x-small" align="center">
              <Icon icon={eyeIcon} />
              <Heading
                id="my-header"
                size="medium"
                top={false}
                bottom={false}
              >
                Watchlist
              </Heading>
            </Flex.Horizontal>

            <Menu.Root>
              <Menu.Button />
              <Menu.List>
                <Menu.Action text="My list" />
                <Menu.Action text="All" />
              </Menu.List>
            </Menu.Root>
          </Flex.Horizontal>
          <MyTable />
        </Card>
      )
    }}
  </ComponentBox>
)

export const TableInAccordionTable = () => (
  <ComponentBox
    hideCode
    data-visual-test="table-inside-of-accordion-table"
  >
    {() => {
      const AccordionTable = ({ id, showCheckbox = false, ...props }) => {
        const TdCheckbox = () => {
          return <Checkbox label="Select row" labelSrOnly />
        }
        const TdInput = () => {
          return <Input label="Label" labelSrOnly size={4} />
        }
        const Row = ({ nr }) => {
          const shareId = id + '-' + nr
          return (
            <Tr id={shareId}>
              <Td>{showCheckbox ? <TdCheckbox /> : 'Row ' + nr}</Td>
              <Td>Row {nr}</Td>
              <Td spacing="horizontal">
                <TdInput />
              </Td>
              <Td align="right">Row {nr}</Td>

              <Td.AccordionContent>
                <Table>
                  <thead>
                    <Tr>
                      <Th>Column A</Th>
                      <Th>Column B</Th>
                    </Tr>
                  </thead>
                  <tbody>
                    <Tr>
                      <td>test</td>
                      <td>test</td>
                    </Tr>
                    <Tr>
                      <td>test</td>
                      <td>test</td>
                    </Tr>
                  </tbody>
                </Table>
              </Td.AccordionContent>
            </Tr>
          )
        }
        return (
          <Table mode="accordion" id={id} {...props}>
            <caption className="dnb-sr-only">A Table Caption</caption>
            <thead>
              <Tr>
                <Th>Column A</Th>
                <Th>Column B</Th>
                <Th>Column C</Th>
                <Th align="right">Column D</Th>
              </Tr>
            </thead>
            <tbody>
              <Row nr="1" />
            </tbody>
          </Table>
        )
      }

      return (
        <Table.ScrollView>
          <AccordionTable
            id="accordion-table-in-table"
            accordionChevronPlacement="right"
          />
        </Table.ScrollView>
      )
    }}
  </ComponentBox>
)

export const ColumnHighlight = () => (
  <ComponentBox
    hideCode
    data-visual-test="table-column-highlight"
    scope={{ useTableHighlight }}
  >
    {() => {
      const ColumnHighlightTable = () => {
        const highlightRef = useTableHighlight()
        const label = 'Table with highlighted column'

        return (
          <Table.ScrollView>
            <Table outline border ref={highlightRef}>
              <caption className="dnb-sr-only">
                Table with highlighted column
              </caption>

              <thead>
                <Tr>
                  <Th>
                    <VisuallyHidden>Row headers</VisuallyHidden>
                  </Th>
                  <Th highlight aria-label={label}>
                    Column A
                  </Th>
                  <Th highlight aria-label={label}>
                    Column B
                  </Th>
                  <Th>Column C</Th>
                  <Th>Column D</Th>
                </Tr>
              </thead>

              <tbody>
                <Tr highlight aria-label={label}>
                  <Th>Row 1 Header</Th>
                  <Td>Row 1</Td>
                  <Td>Row 1</Td>
                  <Td>Row 1</Td>
                  <Td>Row 1</Td>
                </Tr>
                <Tr>
                  <Th>Row 2 Header</Th>
                  <Td>Row 2</Td>
                  <Td>Row 2</Td>
                  <Td>Row 2</Td>
                  <Td>Row 2</Td>
                </Tr>
                <Tr>
                  <Th>Row 3 Header</Th>
                  <Td>Row 3</Td>
                  <Td>Row 3</Td>
                  <Td highlight aria-label={label}>
                    Row 3
                  </Td>
                  <Td>Row 3</Td>
                </Tr>
              </tbody>
            </Table>
          </Table.ScrollView>
        )
      }

      return <ColumnHighlightTable />
    }}
  </ComponentBox>
)

export const MultipleTbody = () => (
  <ComponentBox data-visual-test="table-multiple-tbody">
    <Table.ScrollView>
      <Table outline border="horizontal" striped={false}>
        <caption className="dnb-sr-only">
          Market data with delay and opening hours
        </caption>

        <thead>
          <Tr>
            <Th scope="col">Marked</Th>
            <Th scope="col">Forsinkelse (min)</Th>
            <Th scope="col">Åpningstid</Th>
          </Tr>
        </thead>

        <tbody>
          <Tr>
            <Th scope="rowgroup" colSpan={3}>
              Norge
            </Th>
          </Tr>

          <Tr variant="even">
            <Td>Oslo Børs</Td>
            <Td>
              <Badge content="Sanntid" />
            </Td>
            <Td>09:00-16:30 (UTC+1)</Td>
          </Tr>
          <Tr>
            <Td>NOTC (NFMF)</Td>
            <Td>
              <Badge content="15 minutter" />
            </Td>
            <Td>09:00-16:30 (UTC+1)</Td>
          </Tr>
        </tbody>

        <tbody>
          <Tr>
            <Th scope="rowgroup" colSpan={3}>
              Norden
            </Th>
          </Tr>

          <Tr variant="even">
            <Td>København</Td>
            <Td>
              <Badge content="15 minutter" />
            </Td>
            <Td>09:00-16:30 (UTC+1)</Td>
          </Tr>
          <Tr>
            <Td>Helsinki</Td>
            <Td>15 / Sanntid**</Td>
            <Td>09:00-16:30 (UTC+1)</Td>
          </Tr>
          <Tr>
            <Td>Stockholm</Td>
            <Td>15 / Sanntid**</Td>
            <Td>09:00-16:30 (UTC+1)</Td>
          </Tr>
        </tbody>
      </Table>
    </Table.ScrollView>
  </ComponentBox>
)
