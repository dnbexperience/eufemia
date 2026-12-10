import type { TableOfContentSection } from './types';
export type TableOfContentNode = TableOfContentSection & {
    /** Distinguishes the rendered list items from one another. */
    key: number;
    subTree: TableOfContentNode[];
    /** Left out of the rendered list for being deeper than `maxDepth`. */
    isRendered: boolean;
};
/**
 * Returns a tree of the sections based on their level. Flags those too deep
 * for `maxDepth` as not rendered.
 */
export declare function buildTocTree(sections: TableOfContentSection[], maxDepth: number, includeH1?: boolean): TableOfContentNode[];
/** Page titles precede their sections without adding a level of indentation. */
export declare function itemsToRender(tocTree: TableOfContentNode[]): TableOfContentNode[];
/**
 * Returns the section to mark as current. Will traverse up from currentId to
 * the closest section that is rendered in the toc. If the currentId is above
 * the first then it returns the first rendered section.
 */
export declare function resolveCurrentId(tocTree: TableOfContentNode[], currentId?: string | null, closestRenderedAncestor?: TableOfContentNode): string | null;
