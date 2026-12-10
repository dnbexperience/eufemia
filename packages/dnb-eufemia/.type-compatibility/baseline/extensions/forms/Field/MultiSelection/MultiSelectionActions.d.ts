export type MultiSelectionActionsProps = {
    id: string;
    show: boolean;
    disabled?: boolean;
    tempValueLength: number;
    formatMessage: (key: string, values?: Record<string, string | number>) => string;
    translation: {
        confirmButton: string;
        cancelButton: string;
    };
    onConfirm: () => void;
    onCancel: () => void;
};
export declare function MultiSelectionActions({ id, show, disabled, tempValueLength, formatMessage, translation, onConfirm, onCancel, }: MultiSelectionActionsProps): import("react").JSX.Element;
