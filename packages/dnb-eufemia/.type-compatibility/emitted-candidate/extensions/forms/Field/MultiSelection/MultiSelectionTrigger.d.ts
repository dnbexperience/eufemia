import type { PopoverTriggerRenderProps } from '../../../../components/popover/types';
export type MultiSelectionTriggerProps = {
    id: string;
    active: boolean;
    disabled?: boolean;
    displayCount: number;
    totalCount: number;
    formatSelectionCount: (count: number, total: number) => string;
    onKeyDown?: (event: React.KeyboardEvent<HTMLElement>) => void;
    triggerProps?: Omit<PopoverTriggerRenderProps, 'active'>;
};
export declare function MultiSelectionTrigger({ id, active, disabled, displayCount, totalCount, formatSelectionCount, onKeyDown, triggerProps, }: MultiSelectionTriggerProps): import("react").JSX.Element;
