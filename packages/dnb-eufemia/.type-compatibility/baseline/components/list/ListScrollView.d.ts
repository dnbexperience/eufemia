import type { HTMLAttributes, ReactNode } from 'react';
import type { ScrollViewAllProps } from '../scroll-view/ScrollView';
import type { SkeletonShow } from '../Skeleton';
import type { SpacingProps } from '../../shared/types';
export type ListScrollViewProps = {
    children: ReactNode;
    maxVisibleListItems?: number;
    skeleton?: SkeletonShow;
    disabled?: boolean;
} & Omit<HTMLAttributes<HTMLDivElement>, 'children'> & SpacingProps & ScrollViewAllProps;
declare function ListScrollView(props: ListScrollViewProps): import("react").JSX.Element;
export default ListScrollView;
