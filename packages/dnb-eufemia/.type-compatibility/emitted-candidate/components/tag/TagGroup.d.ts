import type { HTMLProps, ReactNode } from 'react';
import type { SpacingProps } from '../../shared/types';
import type { SkeletonShow } from '../skeleton/Skeleton';
export type TagGroupProps = {
    /**
     * Aria label to describe the tag group
     * Default: `null`
     */
    label: ReactNode;
    /**
     * Custom className on the component root
     * Default: `null`
     */
    className?: string;
    /**
     * The tags to group.
     * Default: `null`
     */
    children?: ReactNode;
    /**
     * Skeleton should be applied when loading content
     * Default: `false`
     */
    skeleton?: SkeletonShow;
};
declare const TagGroup: (localProps: TagGroupProps & SpacingProps & Omit<HTMLProps<HTMLElement>, 'label'>) => import("react").JSX.Element;
export default TagGroup;
