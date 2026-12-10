import type { ReactNode } from 'react';
export type PaginationIndicatorElement = Record<string, unknown> | ReactNode | (() => ReactNode) | string;
export type PaginationIndicatorProps = {
    indicatorElement?: PaginationIndicatorElement;
    isLoadingText?: string;
};
export declare const PaginationIndicator: ({ indicatorElement, isLoadingText, ...props }: PaginationIndicatorProps) => import("react").JSX.Element;
export declare class ContentObject {
    content: ReactNode | null;
    pageNumber: number;
    hasContent: boolean;
    onInsert?: (obj: ContentObject) => void;
    onUpdate?: (obj: ContentObject) => void;
    [key: string]: unknown;
    constructor({ pageNumber, ...props }: {
        pageNumber: number;
        [key: string]: unknown;
    });
    insert(content: ReactNode): this;
    update(content: ReactNode): this;
}
export declare function isTrElement(Element: any): boolean;
export declare function preparePageElement(Element: any, includeClassName?: string): any;
