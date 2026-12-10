import type { FormEvent, KeyboardEvent, SyntheticEvent, MouseEvent as ReactMouseEvent, TouchEvent as ReactTouchEvent } from 'react';
export declare function useSliderEvents(): {
    onThumbMouseDownHandler: (event: MouseEvent | TouchEvent | SyntheticEvent) => boolean;
    onThumbMouseUpHandler: () => void;
    onTrackMouseDownHandler: (event: MouseEvent | TouchEvent | ReactMouseEvent | ReactTouchEvent) => void;
    onTrackPointerDownHandler: () => void;
    onHelperChangeHandler: (event: FormEvent<HTMLInputElement>) => void;
    onHelperKeyDownHandler: (event: KeyboardEvent<HTMLInputElement>) => void;
    onHelperFocusHandler: (event: FormEvent<HTMLInputElement>) => void;
    removeEvents: () => void;
};
