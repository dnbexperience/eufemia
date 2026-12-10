import type { ListVariant } from './ListContext';
import type { ItemContentProps } from './ItemContent';
import type { ComponentPropsWithoutRef, ElementType, ReactNode } from 'react';
import type { IconIcon } from '../icon/Icon';
export type ItemActionIconPosition = 'left' | 'right';
export type ItemActionProps<E extends ElementType = 'a'> = {
    id?: string;
    variant?: ListVariant;
    selected?: boolean;
    disabled?: boolean;
    /**
     * Placement of the chevron icon. Defaults to `right`. Use `left` to show the chevron on the left side.
     * Default: `"right"`
     */
    chevronPosition?: ItemActionIconPosition;
    icon?: IconIcon;
    title?: ReactNode;
    /**
     * Use `List.Cell.Footer` to place secondary actions outside the primary button or link, within the same list item and border. Clicking or using the keyboard in the footer does not activate the primary action. Eufemia buttons and links inherit the item's disabled state. Footer controls remain available while pending; manage their loading and disabled states individually.
     */
    footer?: ReactNode;
    href?: string;
    to?: string;
    element?: E;
    elementProps?: Omit<ComponentPropsWithoutRef<E>, 'href' | 'to' | 'target' | 'rel' | 'children' | 'tabIndex' | 'aria-disabled'>;
    target?: string;
    rel?: string;
} & Omit<ItemContentProps, 'title' | 'element'>;
declare function ItemAction<E extends ElementType = 'a'>(props: ItemActionProps<E>): import("react").JSX.Element;
export default ItemAction;
export declare function ChevronIcon({ expanded }: {
    expanded?: boolean;
}): import("react").JSX.Element;
