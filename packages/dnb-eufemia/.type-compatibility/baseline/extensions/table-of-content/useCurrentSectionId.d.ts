import type { TableOfContentSection } from './types';
/**
 * Returns the id of the section currently being read, updates on scrolling and
 * resizing.
 */
export default function useCurrentSectionId(sections: TableOfContentSection[], currentSectionOffset?: number, enabled?: boolean, paused?: boolean): string | null;
/** Fit unreachable final headings into the remaining scroll range in document order. */
export declare function fitSectionTopsToScrollRange(sectionTops: number[], offset: number, scrollTop: number, maximumScroll: number, viewportBottom?: number): number[];
/**
 * The index of the section at the top of the viewport, or the first section
 * when the view is above it.
 */
export declare function findCurrentSectionIndex(sectionTops: number[], currentSectionOffset: number): number | null;
