/**
 * HTML Element
 *
 */
import type { HTMLProps } from 'react';
import type { DynamicElement, SpacingProps } from '../../shared/types';
import type { SkeletonShow } from '../../components/skeleton/Skeleton';
export type ImgProps = SpacingProps & HTMLProps<HTMLImageElement> & {
    /**
     * The URL of the image.
     */
    src: string;
    /**
     * Text alternative for the image, read by screen readers. Use an empty string (`alt=""`) for decorative images.
     */
    alt: string;
    skeleton?: SkeletonShow;
    /**
     * Deprecated. Use `imageClassName` instead.
     * @deprecated
     */
    imgClass?: string;
    imageClassName?: string;
    figureProps?: Omit<HTMLProps<HTMLElement>, 'children'>;
    /**
     * Deprecated. The wrapper should remain a `figure` to preserve its semantics.
     * @deprecated
     */
    element?: DynamicElement & 'figure';
    caption?: string;
    loading?: 'eager' | 'lazy';
};
declare const Img: ({ caption, alt, element, skeleton, imgClass, imageClassName, figureProps, className, loading, onError, ...p }: ImgProps) => import("react").JSX.Element;
export default Img;
