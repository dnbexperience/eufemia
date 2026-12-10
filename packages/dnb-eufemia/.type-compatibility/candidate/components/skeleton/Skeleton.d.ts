/**
 * Web Skeleton Component
 */
import type { ComponentProps, HTMLProps, ReactNode } from 'react';
import Provider from '../../../baseline/shared/Provider';
import type { SpacingProps } from '../../../baseline/shared/types';
export type SkeletonShow = boolean;
export type SkeletonFigure = string | (() => ReactNode) | ReactNode;
export type SkeletonChildren = string | (() => ReactNode) | ReactNode;
export type SkeletonProps = {
    /**
     * Use `true` to enable/show the skeleton for the component used inside. Defaults to `false`.
     */
    show?: boolean;
    /**
     * Use `true` to disable the animation.
     */
    noAnimation?: boolean;
    /**
     * Define a figure to use, like `article`. The wrapped content will be hidden while the skeleton figure is shown.
     */
    figure?: SkeletonFigure;
    /**
     * Is used for screen reader text translation, defined in the translation files. You can set a custom text if needed.
     */
    ariaBusy?: string;
    /**
     * Is used for screen reader text translation, defined in the translation files. You can set a custom text if needed.
     */
    ariaReady?: string;
    /**
     * Set any HTML element type you have to use. A couple of aria attributes will be set on this element while active. Defaults to `div`.
     */
    element?: ReactNode;
    /**
     * If set to `true`, a loading skeleton will be shown.
     */
    skeleton?: boolean;
    className?: string;
    children?: SkeletonChildren;
} & Omit<HTMLProps<HTMLElement>, 'ref' | 'children'> & SpacingProps;
declare function Skeleton(props: SkeletonProps): import("react").JSX.Element;
declare namespace Skeleton {
    export { Exclude };
}
export default Skeleton;
declare function Exclude(props: ComponentProps<typeof Provider>): import("react").JSX.Element;
