import type { RefObject } from 'react';
import type { SliderAllProps, SliderContextValue } from './types';
type SliderDragState = {
    removeEvents?: () => void;
    isTouch?: boolean;
    isDisabled?: boolean;
    hasPressedButton?: boolean;
};
type SliderInternalContextValue = SliderContextValue & {
    dragRef: RefObject<SliderDragState>;
};
export declare const SliderContext: import("react").Context<SliderInternalContextValue>;
export declare function SliderProvider(localProps: SliderAllProps): import("react").JSX.Element;
export {};
