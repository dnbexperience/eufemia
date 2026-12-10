import type { CardProps } from '../../../../components/card/Card';
import type { HeightAnimationProps } from '../../../../components/HeightAnimation';
import type { FlexContainerAllProps as FlexContainerProps } from '../../../../components/flex/Container';
import type { ContainerMode } from './types';
export type ArrayItemAreaProps = {
    /**
     * Defines the variant of the ViewContainer, EditContainer or PushContainer. Can be `outline`, `filled` or `basic`.
     * Defaults to `outline`.
     */
    variant?: 'outline' | 'basic' | 'filled';
    toolbarVariant?: 'minimumOneItem' | 'custom';
} & Omit<CardProps, 'onAnimationEnd' | 'data'>;
export type ArrayItemAreaAllProps = {
    mode: ContainerMode;
    open?: boolean | undefined;
    ariaLabel?: string;
    openDelay?: number;
} & ArrayItemAreaProps & Pick<HeightAnimationProps, 'onAnimationEnd'>;
declare function ArrayItemArea(props: ArrayItemAreaAllProps & Omit<FlexContainerProps, 'onAnimationEnd'>): import("react").JSX.Element;
export default ArrayItemArea;
