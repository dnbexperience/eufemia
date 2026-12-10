import type { HTMLAttributes, JSX, ReactElement, ReactNode, TableHTMLAttributes } from 'react';
import type { TableProps } from './Table';
import type { SpacingProps } from '../../../baseline/shared/types';
export type TableContainerProps = {
    /**
     * The content of the component.
     */
    children: [
        ReactElement<TableContainerHeadProps>,
        ReactElement<TableContainerBodyProps>,
        ReactElement<TableContainerFootProps>
    ] | ReactElement<TableContainerBodyProps>;
};
export type TableContainerAllProps = TableContainerProps & TableHTMLAttributes<HTMLTableRowElement> & SpacingProps;
declare function TableContainer(props: TableContainerAllProps): JSX.Element;
export default TableContainer;
declare namespace TableContainer {
    export { TableContainerBody as Body };
    export { TableContainerHead as Head };
    export { TableContainerFoot as Foot };
}
export type TableContainerBodyProps = {
    /**
     * The content of the component.
     */
    children: ReactElement<TableProps> | Array<ReactElement<TableProps>>;
};
export declare function TableContainerBody(props: TableContainerBodyProps & HTMLAttributes<HTMLDivElement>): JSX.Element;
export type TableContainerHeadProps = {
    /**
     * The content of the component.
     */
    children?: ReactNode;
};
export declare function TableContainerHead(props: TableContainerHeadProps & HTMLAttributes<HTMLDivElement>): JSX.Element;
export type TableContainerFootProps = {
    /**
     * The content of the component.
     */
    children?: ReactNode;
};
export declare function TableContainerFoot(props: TableContainerFootProps & HTMLAttributes<HTMLDivElement>): JSX.Element;
