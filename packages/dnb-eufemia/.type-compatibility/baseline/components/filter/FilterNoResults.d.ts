import type { SpacingProps } from '../../shared/types';
export type FilterNoResultsProps = {
    connectedTo?: string;
    resultCount?: number;
    children?: string;
    className?: string;
} & SpacingProps;
declare function FilterNoResults({ connectedTo, resultCount: resultCountProp, children, className, ...spacingRest }: FilterNoResultsProps): import("react").JSX.Element;
export default FilterNoResults;
