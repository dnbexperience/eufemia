import type { TableOfContentRootProps } from './types';
export default function useDisclosureState({ expanded, defaultExpanded, expandedStorageKey, expandedStorage, onExpandedChange, }: TableOfContentRootProps): {
    isExpanded: boolean;
    setExpanded: (value: boolean) => void;
    storageKey: string;
};
