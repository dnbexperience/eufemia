import type { MouseEventHandler, ReactNode } from 'react';
import type { ButtonProps } from '../Button';
import type { AnchorAllProps } from '../Anchor';
import type { DataAttributes } from '../../shared/types';
import type { IconIcon } from '../icon/Icon';
import type { SkeletonShow } from '../skeleton/Skeleton';
export type BreadcrumbItemProps = {
    /**
     * Text displaying the title of the item's corresponding page
     * Defaults to `Home` when variant is `home`, otherwise required.
     */
    text?: ReactNode;
    /**
     * The icon shown before the item text. Keep the default navigation icons for consistency. Overrides need a use case approved by DNB UX. Non-home items use `chevron_right` by default; `variant="home"` always uses the home icon.
     */
    icon?: IconIcon;
    /**
     * Href should be the link to the item's corresponding page.
     * Default: `null`
     */
    href?: string;
    /**
     * Set a custom click event. In this case, you should not define the prop href.
     * Default: `null`
     */
    onClick?: MouseEventHandler<HTMLAnchorElement | HTMLButtonElement>;
    /**
     * The component variant. Variant 'current' should correspond to the current page and 'home' to the root page.
     * Default: `null`
     */
    variant?: 'home' | 'previous' | 'current';
    /**
     * Skeleton should be applied when loading content
     * Default: `null`
     */
    skeleton?: SkeletonShow;
    /** Internal */
    itemNo?: number;
} & (AnchorAllProps & Omit<ButtonProps, 'variant'>) & DataAttributes;
declare const BreadcrumbItem: (localProps: BreadcrumbItemProps) => import("react").JSX.Element;
export default BreadcrumbItem;
