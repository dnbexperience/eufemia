/**
 * Web Pagination Component
 */
import type { HTMLAttributes, JSX, ReactNode, Ref } from 'react';
import PaginationBar from './PaginationBar';
import type { ComponentMarkers } from '../../shared/helpers/withComponentMarkers';
import type { PaginationCreateReturn, PaginationProps } from './types';
export type * from './types';
export type PaginationComponent = ((props: PaginationProps) => JSX.Element) & {
    Bar: typeof PaginationBar;
    Content: typeof PaginationContent;
} & ComponentMarkers;
declare const Pagination: PaginationComponent;
export default Pagination;
export declare function InfinityMarker(props: PaginationProps): JSX.Element;
declare function PaginationContent({ children, ref, className, ...props }: {
    children?: ReactNode;
    ref?: Ref<HTMLDivElement>;
} & HTMLAttributes<HTMLDivElement>): JSX.Element;
export declare const Bar: (props: PaginationProps) => JSX.Element;
export declare const createPagination: (initProps?: Record<string, unknown>) => PaginationCreateReturn;
