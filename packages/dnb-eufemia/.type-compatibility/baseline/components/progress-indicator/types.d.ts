import type { HTMLProps, ReactNode } from 'react';
import type CSS from 'csstype';
import type { SpacingProps } from '../../shared/types';
declare const validSizes: readonly ["default", "small", "medium", "large", "huge"];
export type ValidSizes = (typeof validSizes)[number];
export type ProgressIndicatorCustomSize = CSS.Property.Width;
export declare function isValidSize(size: ProgressIndicatorProps['size']): size is ValidSizes;
export type ProgressIndicatorProps = {
    /**
     * Defines the visibility of the progress. Toggling the `show` property to `false` will force a fade-out animation.
     * Default: `true`
     */
    show?: boolean;
    /**
     * Defines the type.
     * Default: `"circular"`
     */
    type?: 'circular' | 'linear' | 'countdown';
    /**
     * Disables the fade-in and fade-out animation.
     * Default: `false`
     */
    noAnimation?: boolean;
    /**
     * Defines the size.
     * Default: `"default"`
     */
    size?: ValidSizes | ProgressIndicatorCustomSize;
    /**
     * A number between 0-100, if not supplied a continuous loading-type animation will be used.
     */
    progress?: string | number;
    /**
     * Content of a custom label (overrides `indicatorLabel` and `showDefaultLabel`).
     */
    label?: ReactNode;
    /**
     * Same as `label` prop (`label` prop has priority).
     */
    children?: ReactNode;
    /**
     * Sets the position of the label. `'inside'` only works with `type='circular'`.
     * Default: `"vertical"`
     */
    labelDirection?: 'horizontal' | 'vertical' | 'inside';
    /**
     * If set to `true` a default label (from text locales) will be shown.
     * Default: `false`
     */
    showDefaultLabel?: boolean;
    /**
     * Use this to override the default label from text locales.
     */
    indicatorLabel?: string;
    /**
     * Used to set title and `aria-label`. Defaults to the value of progress property, formatted as a percent.
     */
    title?: string;
    /**
     * Will be called once it's no longer visible (`show=false`).
     */
    onComplete?: () => void;
    /**
     * Send in custom CSS colors that override any CSS. Default: `undefined`.
     */
    customColors?: {
        /**
         * Override the moving line color.
         * Default: `undefined`
         */
        line?: CSS.Property.BackgroundColor;
        /**
         * Override the background line color.
         * Default: `undefined`
         */
        shaft?: CSS.Property.BackgroundColor;
        /**
         * Set a background color for the center of the circle.
         * Default: `undefined`
         */
        background?: CSS.Property.BackgroundColor;
    };
    /**
     * Send in custom CSS width for circle progress line. (`undefined` defaults to one eighth of the size).
     */
    customCircleWidth?: CSS.Property.StrokeWidth;
};
export type ProgressIndicatorAnimationProps = Pick<ProgressIndicatorProps, 'size' | 'show' | 'progress' | 'onComplete' | 'customColors' | 'customCircleWidth'> & {
    size?: ValidSizes | 'custom-size';
    progress?: number;
    /**
     * Callback when animation ends because `show` is set to false
     */
    callOnCompleteHandler?: () => void;
};
export type ProgressIndicatorAllProps = Omit<HTMLProps<HTMLSpanElement>, 'ref' | 'label' | 'size'> & SpacingProps & ProgressIndicatorProps;
export type ProgressIndicatorCircularAllProps = Omit<HTMLProps<HTMLElement>, 'size'> & ProgressIndicatorAnimationProps & {
    /**
     * Reverse the direction of the progress bar. Defaults to `false`.
     */
    counterClockwise?: boolean;
};
export type ProgressIndicatorLinearAllProps = Omit<HTMLProps<HTMLElement>, 'size'> & Omit<ProgressIndicatorAnimationProps, 'customCircleWidth'>;
export {};
