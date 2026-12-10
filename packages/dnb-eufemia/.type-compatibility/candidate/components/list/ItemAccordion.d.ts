import type { MouseEvent as ReactMouseEvent, ReactNode } from 'react';
import type { ListVariant } from '../../../baseline/components/list/ListContext';
import type { ItemContentProps } from '../../../baseline/components/list/ItemContent';
import type { IconIcon } from '../icon/Icon';
export type ItemAccordionIconPosition = 'left' | 'right';
export type ItemAccordionProps = {
    variant?: ListVariant;
    /**
     * Initial open state. Defaults to `false`. The accordion can be toggled by the user via the header.
     * Default: `false`
     */
    open?: boolean;
    /**
     * When `true`, keeps the accordion content in the DOM when closed. Defaults to `false`.
     * Default: `false`
     */
    keepInDOM?: boolean;
    /**
     * When `true`, keeps closed content findable by the browser's find-in-page feature. Defaults to the value of `keepInDOM`.
     */
    openOnFind?: boolean;
    /**
     * If set to `true`, the accordion is visually dimmed and interaction is prevented. Sets `aria-disabled`, removes tabbing, and disables click/keyboard handlers.
     * Default: `false`
     */
    disabled?: boolean;
    /**
     * Called when the accordion open state changes. Receives an object with the `expanded` state.
     */
    onChange?: (args: {
        expanded: boolean;
    }) => void;
    /**
     * Placement of the chevron icon. Defaults to `right`. Use `left` to show the chevron on the left side.
     * Default: `"right"`
     */
    chevronPosition?: ItemAccordionIconPosition;
    icon?: IconIcon;
    title?: ReactNode;
    id?: string;
} & Omit<ItemContentProps, 'title' | 'onChange'>;
declare function ItemAccordion(props: ItemAccordionProps): import("react").JSX.Element;
declare namespace ItemAccordion {
    export { AccordionHeader as Header };
    export { AccordionContent as Content };
}
export type AccordionHeaderProps = {
    onClick?: (event: ReactMouseEvent<HTMLDivElement, MouseEvent>) => void;
} & ItemContentProps;
declare function AccordionHeader(props: AccordionHeaderProps): import("react").JSX.Element;
declare function AccordionContent(props: ItemContentProps): import("react").JSX.Element;
export default ItemAccordion;
