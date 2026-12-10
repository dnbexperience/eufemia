import type { ReactNode, RefObject } from 'react';
import type { FlexLayoutContextValue } from './FlexLayoutContext';
export type FlexLayoutChildrenProps = {
    children?: ReactNode;
    layout: FlexLayoutContextValue | null;
};
export declare function useFlexLayoutRoot(layout: FlexLayoutContextValue | null, rootRef: RefObject<HTMLElement | null>): FlexLayoutContextValue;
export default function FlexLayoutChildren({ children, layout, }: FlexLayoutChildrenProps): ReactNode;
