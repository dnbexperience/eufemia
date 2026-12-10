export type TableStickyHeaderProps = {
    /**
     * Use `true` to enable a sticky Table header. Or use `'css-position'` to enable the CSS based scroll behavior.
     * Default: `false`
     */
    sticky?: boolean | 'css-position';
    /**
     * Defines the offset (top) from where the header should start to stick. Use a `rem` value like `"3.5rem"`, or a number in pixels. You may define your app header height here, if you have a sticky header on your page. With `sticky={true}`, the header sticks to the top of a `Table.ScrollView` that has its own vertical scrollbar instead.
     * Default: `0`
     */
    stickyOffset?: string | number;
};
export declare const useStickyHeader: ({ sticky, stickyOffset, }: TableStickyHeaderProps) => {
    elementRef: import("react").RefObject<HTMLTableElement>;
};
