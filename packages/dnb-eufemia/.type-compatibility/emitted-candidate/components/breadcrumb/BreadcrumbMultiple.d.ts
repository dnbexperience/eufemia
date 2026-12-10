import type { ReactElement } from 'react';
import type { BreadcrumbItemProps } from './BreadcrumbItem';
type BreadcrumbMultipleProps = {
    collapsed: boolean;
    noAnimation: boolean;
    data: Array<BreadcrumbItemProps>;
    openOnFind?: boolean;
    onBeforeMatch?: () => void;
    items: ReactElement<BreadcrumbItemProps> | Array<ReactElement<BreadcrumbItemProps>>;
};
export declare const BreadcrumbMultiple: ({ collapsed, items, noAnimation, data, openOnFind, onBeforeMatch, }: BreadcrumbMultipleProps) => import("react").JSX.Element;
export {};
