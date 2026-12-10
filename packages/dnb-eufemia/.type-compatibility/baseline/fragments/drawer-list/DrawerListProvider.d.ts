/**
 * Web DrawerList Provider
 */
import type { HTMLProps, MemoExoticComponent, ReactNode, RefObject, SyntheticEvent } from 'react';
import type { DrawerListContextState } from './DrawerListContext';
import type { SkeletonShow } from '../../components/skeleton/Skeleton';
import type { SpacingProps } from '../../shared/types';
import type { DrawerListProps, DrawerListData, DrawerListInternalData } from './DrawerList';
export type DrawerListProviderChainable = {
    setVisible: (args?: Record<string, unknown> | null, onStateComplete?: (() => void) | null) => void;
    setHidden: (args?: unknown[] | null, onStateComplete?: (() => void) | null) => void;
    toggleVisible: (...args: unknown[]) => void;
    setWrapperElement: (wrapperElement?: string | HTMLElement) => DrawerListProviderChainable;
    setData: DrawerListProviderProps['setData'];
    setState: DrawerListProviderProps['setState'];
    selectItem: DrawerListProviderProps['selectItem'];
    selectItemAndClose: DrawerListProviderProps['selectItemAndClose'];
    scrollToItem: DrawerListProviderProps['scrollToItem'];
    registerListDriver: DrawerListProviderProps['registerListDriver'];
    setActiveItemAndScrollToIt: DrawerListProviderProps['setActiveItemAndScrollToIt'];
    addObservers: () => void;
    removeObservers: () => void;
};
export type DrawerListProviderProps = Omit<DrawerListProps, 'children'> & Omit<HTMLProps<HTMLElement>, 'data' | 'role' | 'size' | 'value' | 'onChange' | 'onSelect' | 'onResize'> & SpacingProps & {
    skeleton?: SkeletonShow;
    setData?: (data: DrawerListData, cb?: (data: DrawerListInternalData) => void, { overwriteOriginalData, }?: {
        overwriteOriginalData?: boolean;
    }) => void;
    setState?: (state: Partial<DrawerListContextState>, cb?: () => void) => void;
    setWrapperElement?: (wrapperElement?: string | HTMLElement) => DrawerListProviderChainable;
    setHidden?: (args?: unknown[], onStateComplete?: () => void) => void;
    selectItemAndClose?: (itemToSelect: string | number, args?: {
        fireSelectEvent?: boolean;
        event?: SyntheticEvent | Event | Record<string, unknown>;
    }) => void;
    selectedItem?: string | number;
    activeItem?: string | number;
    skipPortal?: boolean;
    addObservers?: () => void;
    removeObservers?: () => void;
    setVisible?: (args?: Record<string, unknown>, onStateComplete?: () => void) => void;
    toggleVisible?: (...args: unknown[]) => void;
    selectItem?: (itemToSelect: string | number, args?: {
        fireSelectEvent?: boolean;
        event?: SyntheticEvent | Event;
        closeOnSelection?: boolean;
    }) => void;
    scrollToItem?: (activeItem: string | number, opt?: {
        scrollTo?: boolean;
        element?: HTMLElement;
    }) => void;
    registerListDriver?: (driver: {
        itemIds: number[];
        scrollToItem: (itemId: number, smooth: boolean) => void;
    }) => () => void;
    setActiveItemAndScrollToIt?: (activeItem: string | number, args?: {
        fireSelectEvent?: boolean;
        scrollTo?: boolean;
        event?: SyntheticEvent | Event;
    }) => void;
    _refResults?: RefObject<HTMLSpanElement>;
    _refShell?: RefObject<HTMLSpanElement>;
    _refUl?: RefObject<HTMLUListElement>;
    _refRoot?: RefObject<HTMLSpanElement>;
    _rootElem?: Window | Element;
    attributes?: Record<string, any>;
    children: ReactNode;
};
declare function DrawerListProviderComponent(ownProps: DrawerListProviderProps): import("react").JSX.Element;
declare namespace DrawerListProviderComponent {
    var displayName: string;
}
declare const DrawerListProvider: MemoExoticComponent<typeof DrawerListProviderComponent> & {
    blurDelay: number;
};
export default DrawerListProvider;
