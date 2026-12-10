import type { KeyboardEvent } from 'react';
export declare const navigableMenuItemSelector = ":is([role=\"menuitem\"], [role=\"menuitemradio\"], [role=\"menuitemcheckbox\"]):not([aria-disabled=\"true\"])";
export declare function handleMenuNavigation(event: KeyboardEvent<HTMLElement>, { items, currentIndex, focusItem, wrap, }: {
    items: HTMLElement[];
    currentIndex?: number;
    focusItem?: (item: HTMLElement) => void;
    wrap?: boolean;
}): void;
export declare function handleMenuAccordionNavigation(event: KeyboardEvent<HTMLElement>, { isOpen, setOpen, focusFirstChild, closeSelf, toggleOnActivate, }: {
    isOpen: boolean;
    setOpen: (open: boolean) => void;
    focusFirstChild: () => void;
    closeSelf: () => void;
    toggleOnActivate?: boolean;
}): void;
export declare function isMenuNavigationKey(event: KeyboardEvent<HTMLElement>): boolean;
