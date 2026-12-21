import { Fragment } from 'react'
import type { ReactNode } from 'react'
import {
  Accordion,
  Button,
  Chip,
  Flex,
  HeightAnimation,
} from '../../../../components'
import { P } from '../../../../elements'
import ScrollView from '../../../../components/scroll-view/ScrollView'
import close from '../../../../icons/close'
import useRemovableChipFocus from '../../../../components/chip/useRemovableChipFocus'
import type { MultiSelectionItem } from './MultiSelection'

export type MultiSelectionSelectedTagsProps = {
  id: string
  show: boolean
  disabled?: boolean
  isCollapsible: boolean
  openOnFind?: boolean
  selectedItems: MultiSelectionItem[]
  totalCount: number
  formatSelectionCount: (count: number, total: number) => string
  translation: {
    clearAll: string
    placeholder: ReactNode
  }
  onRemoveTag: (value: number | string) => void
  /** Where focus goes when no removable chip is left. */
  getFocusAfterLastChip: () => HTMLElement | null
  onClearAll: () => void
}

export function MultiSelectionSelectedTags({
  id,
  show,
  disabled,
  isCollapsible,
  openOnFind,
  selectedItems,
  totalCount,
  formatSelectionCount,
  translation,
  onRemoveTag,
  getFocusAfterLastChip,
  onClearAll,
}: MultiSelectionSelectedTagsProps) {
  const chipsId = `${id}-selected-items`
  const { prepareRemove } = useRemovableChipFocus({
    getContainer: () => document.getElementById(chipsId),
    getFocusAfterLastChip,
  })

  if (!show) {
    return null
  }

  const tagsContent = (
    <ScrollView
      id={chipsId}
      className="dnb-forms-field-multi-selection__selected-items__inner"
    >
      {selectedItems.length > 0 ? (
        selectedItems.map((item) => (
          <Chip
            key={item.value}
            variant="removable"
            value={item.value}
            disabled={disabled || item.disabled}
            onRemove={({ value, event }) => {
              prepareRemove(event)
              onRemoveTag(value)
            }}
          >
            {item.title}
          </Chip>
        ))
      ) : (
        <P className="dnb-forms-field-multi-selection__placeholder">
          {translation.placeholder}
        </P>
      )}
    </ScrollView>
  )

  return (
    <Fragment>
      {isCollapsible && (
        <Flex.Horizontal
          layoutEngine="css"
          className="dnb-forms-field-multi-selection__selected-items-header"
          justify="space-between"
          align="center"
        >
          <Accordion
            variant="tertiary"
            title={formatSelectionCount(selectedItems.length, totalCount)}
            id={`${id}-selected-accordion`}
            iconPosition="right"
            disabled={disabled}
            openOnFind={openOnFind}
          />
          {selectedItems.length > 0 && (
            <Button
              variant="tertiary"
              icon={close}
              onClick={() => {
                // Disabled chips stay, and so does this button
                const keepsChips = selectedItems.some(
                  (item) => item.disabled
                )
                onClearAll()
                if (!keepsChips) {
                  getFocusAfterLastChip()?.focus()
                }
              }}
              disabled={disabled}
            >
              {translation.clearAll}
            </Button>
          )}
        </Flex.Horizontal>
      )}

      {isCollapsible ? (
        <Accordion.Content
          id={`${id}-selected-accordion`}
          className="dnb-forms-field-multi-selection__selected-items"
          openOnFind={openOnFind}
        >
          {tagsContent}
        </Accordion.Content>
      ) : (
        <HeightAnimation className="dnb-forms-field-multi-selection__selected-items">
          {tagsContent}
        </HeightAnimation>
      )}
    </Fragment>
  )
}
