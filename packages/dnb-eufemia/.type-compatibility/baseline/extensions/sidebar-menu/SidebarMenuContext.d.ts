export type SidebarMenuContextValue = {
    indent: number;
    accordionLevel: number;
    openItems: string[];
    openItemsControlled: boolean;
    toggleItem: (id: string, open: boolean) => void;
    selectedItem?: string;
    selectedItemAncestorIds: string[];
    selectItem: (id: string) => void;
    openOnFind: boolean;
    animate: boolean;
    ancestorsOpen: boolean;
};
export declare const SidebarMenuContext: import("react").Context<SidebarMenuContextValue>;
export declare function useSidebarMenuContext(): SidebarMenuContextValue;
