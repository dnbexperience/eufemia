/**
 * Web TableContext Context
 *
 */
import type { RefObject } from 'react';
import type { Translation } from '../../shared/Context';
import type { TableAllProps } from './Table';
type TableContextProps = {
    trCountRef: RefObject<{
        count: number;
        rows: number;
        last: number;
    }>;
    rerenderAlias: Record<string, never>;
    lastRows: number[];
    onHiddenChange?: () => void;
    collapseTrCallbacks: RefObject<(() => void)[]>;
    allProps: TableAllProps & Translation['Table'];
    hasAccordionRows?: boolean;
};
export declare const TableContext: import("react").Context<TableContextProps>;
export {};
