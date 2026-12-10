import type { ReactNode } from 'react';
import type { SpacingProps } from '../../shared/types';
export type FilterContentProps = {
    connectedTo?: string;
    className?: string;
    children?: ReactNode;
} & SpacingProps;
declare function FilterContent({ connectedTo, className, children, ...spacingRest }: FilterContentProps): import("react").JSX.Element;
export default FilterContent;
