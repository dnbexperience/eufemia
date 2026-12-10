import type { MultiSelectionItem } from './MultiSelection';
export type MultiSelectionSelectedTagsProps = {
    id: string;
    show: boolean;
    disabled?: boolean;
    isCollapsible: boolean;
    openOnFind?: boolean;
    selectedItems: MultiSelectionItem[];
    totalCount: number;
    formatSelectionCount: (count: number, total: number) => string;
    translation: {
        clearAll: string;
        placeholder: string;
    };
    onRemoveTag: (value: number | string) => void;
    onClearAll: () => void;
};
export declare function MultiSelectionSelectedTags({ id, show, disabled, isCollapsible, openOnFind, selectedItems, totalCount, formatSelectionCount, translation, onRemoveTag, onClearAll, }: MultiSelectionSelectedTagsProps): import("react").JSX.Element;
