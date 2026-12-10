export declare const TableOfContentContext: import("react").Context<{
    currentId: string | null;
    maxDepth: number;
    depth: number;
    isSidebar: boolean;
    overflowIds: Set<string>;
    lastVisibleId: string | null;
    navigate: (_id: string) => void;
}>;
