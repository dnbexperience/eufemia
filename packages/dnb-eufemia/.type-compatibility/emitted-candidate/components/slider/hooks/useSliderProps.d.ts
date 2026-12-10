export declare function useSliderProps(): import("..").SliderContextValue & {
    dragRef: import("react").RefObject<{
        removeEvents?: () => void;
        isTouch?: boolean;
        isDisabled?: boolean;
        hasPressedButton?: boolean;
    }>;
};
