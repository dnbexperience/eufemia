import type { ReactNode } from 'react';
import type { SpacingProps } from '../../shared/types';
export type FilterQuickFiltersProps = {
    className?: string;
    children?: ReactNode;
} & SpacingProps;
declare function FilterQuickFilters({ className, children, ...spacingRest }: FilterQuickFiltersProps): import("react").JSX.Element;
export default FilterQuickFilters;
