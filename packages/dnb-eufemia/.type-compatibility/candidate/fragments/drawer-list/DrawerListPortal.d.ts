/**
 * Web DrawerList Portal Component
 */
import type { ReactNode, Ref, RefObject } from 'react';
export type DrawerListPortalProps = {
    id: string;
    children: ReactNode;
    open: boolean;
    ref?: Ref<HTMLSpanElement>;
    rootRef: RefObject<HTMLSpanElement>;
    includeOwnerWidth?: boolean;
    independentWidth?: boolean;
    fixedPosition?: boolean;
    skipPortal?: boolean;
    className?: string;
};
declare function DrawerListPortal({ ref: refProp, id, open, rootRef, includeOwnerWidth, independentWidth, fixedPosition, skipPortal, className, children, }: DrawerListPortalProps): string | number | bigint | boolean | import("react").JSX.Element | Iterable<ReactNode> | Promise<string | number | bigint | boolean | Iterable<ReactNode> | import("react").ReactElement<unknown, string | import("react").JSXElementConstructor<any>> | import("react").ReactPortal>;
export default DrawerListPortal;
