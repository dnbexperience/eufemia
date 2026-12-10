/**
 * HTML Element
 *
 */
import type { AnchorHTMLAttributes, ComponentType, HTMLProps, ReactNode, Ref } from 'react';
import { isDangerousHref } from '../../shared/helpers/isDangerousHref';
import { opensNewTab } from '../../shared/helpers/opensNewTab';
import type { IconIcon } from '../icon/Icon';
import type { SkeletonShow } from '../skeleton/Skeleton';
import type { DynamicElement, SpacingProps } from '../../shared/types';
type ReactRouterLink = Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'href'> & {
    to: string | {
        pathname?: string;
        search?: string;
        has?: string;
    };
};
export type AnchorProps = {
    element?: DynamicElement<HTMLAnchorElement | AnchorAllProps> | ComponentType<ReactRouterLink & {
        ref?: Ref<HTMLAnchorElement>;
    }>;
    href?: string;
    to?: string;
    targetBlankTitle?: string;
    target?: string;
    tooltip?: ReactNode;
    icon?: IconIcon;
    iconPosition?: 'left' | 'right';
    skeleton?: SkeletonShow;
    omitClass?: boolean;
    ref?: Ref<HTMLAnchorElement>;
    /**
     * Removes animations if set to `true`. Defaults to `false`.
     */
    noAnimation?: boolean;
    /**
     * Removes styling if set to `true`. Defaults to `false`.
     */
    noStyle?: boolean;
    /**
     * Removes hover effects if set to `true`. Defaults to `false`.
     */
    noHover?: boolean;
    /**
     * Removes underline if set to `true`. Defaults to `false`.
     */
    noUnderline?: boolean;
    /**
     * Removes icons if set to `true`. Defaults to `false`.
     */
    noIcon?: boolean;
    /**
     * Removes launch icon if set to `true`. Defaults to `false`.
     */
    noLaunchIcon?: boolean;
    /**
     * Set to `true` to inherit the font family from the parent element instead of using the action font. Defaults to `false`.
     */
    inheritFont?: boolean;
    /**
     * Disables the Anchor (no navigation, no hover). A custom `element`, such as a router `Link`, keeps its `href` or `to`, so the browser menu can still open it in a new tab. Keep a short reason nearby (e.g. using the `tooltip` property).
     */
    disabled?: boolean;
};
export type AnchorAllProps = AnchorProps & Omit<HTMLProps<HTMLAnchorElement>, 'ref'> & SpacingProps;
export declare function AnchorComponent(localProps: AnchorAllProps): import("react").JSX.Element;
declare function Anchor(props: AnchorAllProps): import("react").JSX.Element;
export default Anchor;
export declare function scrollToHash(hash: string): {
    element: HTMLElement;
};
export declare function pickIcon(icon: any, className?: string): import("react").CElement<any, import("react").Component<any, any, any>>;
export { opensNewTab };
export { isDangerousHref };
