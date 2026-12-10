import type { HTMLProps, JSX, ReactNode } from 'react';
import type { IconIcon } from '../icon/Icon';
import type { SpacingProps } from '../../shared/types';
import type { SkeletonShow } from '../skeleton/Skeleton';
export type BadgeProps = {
    /**
     * The label description of the badge. Required when passing a number as the badge content, and for a `notification` badge without content.
     */
    label?: ReactNode;
    /**
     * Custom `className` for the component.
     */
    className?: string;
    /**
     * Applies loading skeleton.
     */
    skeleton?: SkeletonShow;
    /**
     * Content to display the badge on top of.
     */
    children?: ReactNode;
    /**
     * Content of the component. Without content, the `notification` variant is shown as a small dot, and requires a `label`.
     */
    content?: string | number | ReactNode;
    /**
     * Vertical positioning of the component. Options: `bottom` | `top`.
     */
    vertical?: 'bottom' | 'top';
    /**
     * Horizontal positioning of the component. Options: `left` | `right`.
     */
    horizontal?: 'left' | 'right';
    /**
     * Defines the visual appearance of the badge. There are two main variants `notification` and `information`. The `content` variant is just for placement purposes, and will require you to style the `content` all by yourself. Default variant is `information`.
     */
    variant?: 'information' | 'notification' | 'content';
    /**
     * Defines the status color of the `"information"` variant. Has no effect on other variants. The status is only shown with color. A color change alone is not enough, so also name the status in the `content`. Defaults to `"default"`.
     */
    status?: 'default' | 'neutral' | 'positive' | 'warning' | 'negative';
    /**
     * Applies subtle style to `"information"` variant. Has no effect on other variants. Defaults to `false`.
     */
    subtle?: boolean;
    /**
     * Icon shown before the `content` of the `"information"` variant. Primary Icons can be set as a string (e.g. `icon="calendar"`), other icons, a [CountryFlag](/web/components/country-flag) or a logo should be set as React elements. Has no effect on other variants.
     */
    icon?: IconIcon;
    /**
     * Removes the badge without removing children. Useful when Badge wraps content. Defaults to `false`.
     */
    hideBadge?: boolean;
};
export type BadgeAllProps = BadgeProps & SpacingProps & Omit<HTMLProps<HTMLElement>, 'content' | 'label'>;
export declare const badgeDefaultProps: BadgeAllProps;
declare function Badge(localProps: BadgeAllProps): JSX.Element;
export default Badge;
