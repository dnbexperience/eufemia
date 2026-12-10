export default function useContainerDataStore({ enabled, }: {
    enabled: boolean;
}): {
    restoreOriginalData: () => void;
    hasUncommittedChanges: boolean;
};
