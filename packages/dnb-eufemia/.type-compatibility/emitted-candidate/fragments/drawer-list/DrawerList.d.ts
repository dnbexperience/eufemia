/**
 * Web List Component
 */
import type { Ref } from 'react';
import { DrawerListHorizontalItem, DrawerListItem } from './DrawerListItem';
import type { DrawerListAllProps, DrawerListOptionsProps } from './types';
export type * from './types';
declare function DrawerList(props: DrawerListAllProps): import("react").JSX.Element;
declare namespace DrawerList {
    var blurDelay: number;
    var Options: import("react").MemoExoticComponent<({ children, className, cacheHash, hasGroups, renderDriver: _renderDriver, role, ref, ...rest }: DrawerListOptionsProps & {
        ref?: Ref<HTMLUListElement | HTMLSpanElement>;
    }) => import("react").JSX.Element>;
    export { DrawerListItem as Item };
    export { DrawerListHorizontalItem as HorizontalItem };
}
export default DrawerList;
