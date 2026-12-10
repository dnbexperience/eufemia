export type EditContainerContextState = {
    restoreOriginalData: () => void;
    /** True while an async "onDone" Promise is pending */
    isPending?: boolean;
    setIsPending?: (isPending: boolean) => void;
};
declare const EditContainerContext: import("react").Context<EditContainerContextState>;
export default EditContainerContext;
