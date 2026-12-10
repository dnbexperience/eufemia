import type { TableOfContentRootProps, TableOfContentSection } from './types';
export default function TableOfContentNavigation({ sections, children, currentId, currentSectionOffset, maxDepth, maxVisibleItems, includeH1, breakpoint, title, locale, lang, stretch, sticky, stickyOffset, animateChanges, style, styleNonce, expanded, defaultExpanded, expandedStorageKey, expandedStorage, onExpandedChange, className, id, ref, 'aria-label': ariaLabel, 'aria-labelledby': ariaLabelledBy, ...rest }: TableOfContentRootProps & {
    sections: TableOfContentSection[];
    includeH1?: boolean;
}): import("react").JSX.Element;
