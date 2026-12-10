/**
 * Web Dropdown Component
 */
import type { HTMLProps, ReactNode, Ref, SyntheticEvent } from 'react';
import type { FormElementProps } from '../../shared/helpers/filterValidProps';
import type { ButtonIconPosition, ButtonVariant } from '../Button';
import type { FormStatusBaseProps } from '../FormStatus';
import type { IconIcon, IconSize } from '../Icon';
import type { SkeletonShow } from '../Skeleton';
import type { SpacingProps } from '../../shared/types';
import type { DrawerListProps, DrawerListData, DrawerListEvent, DrawerListSuffix } from '../../fragments/DrawerList';
export type DropdownData = DrawerListData;
export type DropdownOpenEvent = DrawerListEvent;
export type DropdownCloseEvent = Omit<DrawerListEvent, 'ulElement'> & {
    event?: SyntheticEvent;
};
type DropdownTitle = string | ReactNode;
type DropdownAlign = 'left' | 'right';
type DropdownTriggerElement = ((props: Record<string, unknown>) => ReactNode) | ReactNode;
export type DropdownProps = {
    /**
     * Give a title to let the users know what they have to do. Defaults to `Velg`.
     */
    title?: DropdownTitle;
    /**
     * Defines the kind of dropdown. Possible values are `primary`, `secondary` and `tertiary`. Defaults to `secondary`.
     */
    variant?: ButtonVariant;
    /**
     * Icon to be included in the dropdown.
     */
    icon?: IconIcon;
    /**
     * Change the size of the icon programmatically.
     */
    iconSize?: IconSize;
    /**
     * Position of the icon inside the dropdown. Set to `left` or `right`. Defaults to `right`.
     */
    iconPosition?: ButtonIconPosition;
    /**
     * Prepends the Form Label component. If no ID is provided, a random ID is created.
     */
    label?: ReactNode;
    /**
     * Use `labelDirection="horizontal"` to change the label layout direction. Defaults to `vertical`.
     */
    labelDirection?: FormElementProps['labelDirection'];
    /**
     * Use `true` to make the label only readable by screen readers.
     */
    labelSrOnly?: boolean;
    /**
     * By providing a `React.Ref` you can get the internally used main element (DOM), e.g. `ref={myRef}` by using `React.useRef(null)`.
     */
    ref?: Ref<HTMLElement>;
    /**
     * By providing a `React.Ref` you can get the internally used button element (DOM), e.g. `buttonRef={myRef}` by using `React.useRef(null)`.
     */
    buttonRef?: Ref<HTMLElement>;
    /**
     * Use `right` to change the options alignment direction. Only makes sense to use in combination with `preventSelection`. Defaults to `left`.
     */
    align?: DropdownAlign;
    /**
     * Lets you provide a custom React element as the trigger HTML element.
     */
    triggerElement?: DropdownTriggerElement;
    /**
     * If set to `true`, the Dropdown will be opened when the users enter the trigger button with a focus action.
     */
    openOnFocus?: boolean;
    disabled?: boolean;
    /**
     * If set to `true`, then the dropdown will be 100% in available `width`.
     */
    stretch?: boolean;
    /**
     * If set to `true`, an overlaying skeleton with animation will be shown.
     */
    skeleton?: SkeletonShow;
    /**
     * Text describing the content of the Dropdown more than the label. You can also send in a React component, so it gets wrapped inside the Dropdown component.
     */
    suffix?: DrawerListSuffix;
    /**
     * Will be called once the user presses the dropdown. Returns the data item `{ data, attributes }`.
     */
    onOpen?: (event: DropdownOpenEvent) => void;
    /**
     * Will be called once the user presses the dropdown again, or clicks somewhere else. Returns the data item `{ data, attributes }`.
     */
    onClose?: (event: DropdownCloseEvent) => void;
    onOpenFocus?: (args: {
        element: HTMLElement;
    }) => void;
    onCloseFocus?: (args: {
        element: HTMLElement;
    }) => void;
};
export type DropdownAllProps = DropdownProps & FormStatusBaseProps & DrawerListProps & SpacingProps & Omit<HTMLProps<HTMLElement>, 'ref' | 'size' | 'label' | 'title' | 'placeholder' | 'data' | 'children' | 'onChange' | 'onFocus' | 'onOpen' | 'onClose' | 'onSelect' | 'onResize'>;
/**
 * Function component wrapper that provides DrawerListProvider context
 * and forwards `ref` and `buttonRef` to the inner DOM elements.
 */
declare function Dropdown({ ref, buttonRef, ...props }: DropdownAllProps): import("react").JSX.Element;
declare namespace Dropdown {
    var HorizontalItem: typeof import("../../fragments/drawer-list/DrawerListItem").DrawerListHorizontalItem;
}
export default Dropdown;
