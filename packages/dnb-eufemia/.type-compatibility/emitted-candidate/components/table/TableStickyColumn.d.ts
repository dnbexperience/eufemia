import type { RefObject } from 'react';
export type TableStickyColumnProps = {
    /**
     * Use `"first"` or `"last"` to keep the first or last column visible while the table scrolls horizontally, e.g. inside a `Table.ScrollView`. The column stops sticking while less than 8rem of the visible width is left for the other columns.
     */
    stickyColumn?: 'first' | 'last';
};
export declare const useStickyColumn: (elementRef: RefObject<HTMLTableElement>, { stickyColumn }: TableStickyColumnProps) => void;
