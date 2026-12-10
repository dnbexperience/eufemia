import type { HTMLProps, ReactNode } from 'react';
import type { AvatarSizes, AvatarVariants } from './Avatar';
import type { SpacingProps } from '../../shared/types';
import type { SkeletonShow } from '../skeleton/Skeleton';
export type AvatarGroupProps = {
    /**
     * Label to describe the avatar group
     * Default: `null`
     */
    label: ReactNode;
    /**
     * Custom className on the component root
     * Default: `null`
     */
    className?: string;
    /**
     * Number of max displayed elements, including the "elements hidden text (+x)".
     * Default: `4`
     */
    maxElements?: number;
    /**
     * The avatars to group.
     * Default: `null`
     */
    children?: ReactNode;
    /**
     * The size of the Avatars, and "elements hidden text (+x)".
     * Default: `medium`
     */
    size?: AvatarSizes;
    /**
     * The variant of the Avatars.
     * Default: `primary`
     */
    variant?: AvatarVariants;
    /**
     * Skeleton should be applied when loading content
     * Default: `false`
     */
    skeleton?: SkeletonShow;
    /**
     * Define a custom background color for the Avatars, instead of a variant. Use a Eufemia color.
     * Default: `undefined`
     */
    backgroundColor?: string;
    /**
     * Define a custom color to complement the backgroundColor for the Avatars. Use a Eufemia color.
     * Default: `undefined`
     */
    color?: string;
} & Omit<HTMLProps<HTMLElement>, 'size' | 'label'>;
export type AvatarGroupAllProps = AvatarGroupProps & SpacingProps;
export declare const AvatarGroupContext: import("react").Context<any>;
export declare const AvatarGroupItemContext: import("react").Context<{
    zIndex?: number;
}>;
declare const AvatarGroup: (localProps: AvatarGroupAllProps) => import("react").JSX.Element;
export type AvatarElementsHiddenProps = {
    /**
     * The avatars to group.
     * Default: `null`
     */
    children?: ReactNode;
    /**
     * The size of the "elements hidden text (+x)".
     * Default: `medium`
     */
    size?: AvatarSizes;
};
export default AvatarGroup;
