import type { ReactNode, ThHTMLAttributes } from 'react';
import TableSortButton from '../../../baseline/components/table/TableSortButton';
import TableHelpButton from '../../../baseline/components/table/TableHelpButton';
export type TableThChildren = ReactNode | ReturnType<typeof TableSortButton> | ReturnType<typeof TableHelpButton>;
export type TableThProps = {
    /**
     * Defines the table header as sortable if set to `true`. Use it together with `Th.SortButton`.
     * Default: `false`
     */
    sortable?: boolean;
    /**
     * Defines the sortable column as the currently sorted column. Shows the sort icon and sets `aria-sort`. The sort direction is ascending unless `reversed` is set.
     * Default: `false`
     */
    active?: boolean;
    /**
     * Defines the sort direction of the active column as descending.
     * Default: `false`
     */
    reversed?: boolean;
    /**
     * If set to `true`, the header text will not wrap to new lines.
     * Default: `false`
     */
    noWrap?: boolean;
    /**
     * If set to `true`, the header cell and all `<Td>` cells in the same column receive a highlighted background. Also inherited from the parent `<Tr>` when it has `highlight`.
     * Default: `false`
     */
    highlight?: boolean;
    /**
     * Defines the visual style of the table header. Use `subtle` for a lighter appearance with reduced font-weight, smaller font-size, and muted text color.
     * Default: `"emphasis"`
     */
    variant?: 'emphasis' | 'subtle';
    /**
     * The content of the component.
     */
    children?: TableThChildren | Array<TableThChildren>;
    /**
     * Indicates that the column was previously sorted but returned to unsorted.
     * Set automatically by `useHandleSortState`.
     * @internal
     */
    sortedBefore?: boolean;
};
declare function Th(componentProps: TableThProps & ThHTMLAttributes<HTMLTableCellElement>): import("react").JSX.Element;
export default Th;
declare namespace Th {
    export { TableSortButton as SortButton };
    export { TableHelpButton as HelpButton };
    export { Horizontal };
}
declare function Horizontal({ className, ...rest }: ThHTMLAttributes<HTMLDivElement>): import("react").JSX.Element;
