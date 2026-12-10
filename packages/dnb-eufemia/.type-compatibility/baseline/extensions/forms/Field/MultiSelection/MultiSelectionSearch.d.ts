export type MultiSelectionSearchProps = {
    show: boolean;
    label: string;
    placeholder: string;
    value: string;
    disabled?: boolean;
    onSearchChange: (value: string) => void;
};
export declare function MultiSelectionSearch({ show, label, placeholder, value, disabled, onSearchChange, }: MultiSelectionSearchProps): import("react").JSX.Element;
