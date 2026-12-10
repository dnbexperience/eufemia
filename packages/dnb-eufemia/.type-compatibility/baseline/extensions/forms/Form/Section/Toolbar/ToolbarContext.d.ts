export type ToolbarContextState = {
    setShowError: (showError: boolean) => void;
    isPending?: boolean;
    setIsPending?: (isPending: boolean) => void;
    onEdit?: () => void;
    onDone?: () => void;
    onCancel?: () => void;
};
declare const ToolbarContext: import("react").Context<ToolbarContextState>;
export default ToolbarContext;
