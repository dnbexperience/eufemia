import type { MouseEvent } from 'react';
import type { FieldBlockWidth } from '../../FieldBlock';
import type { FieldProps, Path } from '../../types';
import type { SliderProps } from '../../../../components/Slider';
export type SliderVisibilityEvent = MouseEvent<HTMLButtonElement> & {
    value: string;
};
export type SliderValue = number | Array<number>;
export type FieldSliderProps = FieldProps<SliderValue> & {
    /**
     * Define an array with JSON Pointer paths for multiple thumb buttons.
     */
    paths?: Array<Path>;
    /**
     * The steps the slider takes on changing the value. Can also be a JSON Pointer path to a value in the data context. Defaults to `1`.
     */
    step?: SliderProps['step'] | Path;
    /**
     * The minimum value. Can be a negative number as well, or a JSON Pointer path to a value in the data context. Defaults to `0`.
     */
    min?: SliderProps['min'] | Path;
    /**
     * The maximum value. Can also be a JSON Pointer path to a value in the data context. Defaults to `100`.
     */
    max?: SliderProps['max'] | Path;
    vertical?: SliderProps['vertical'];
    reverse?: SliderProps['reverse'];
    hideButtons?: SliderProps['hideButtons'];
    multiThumbBehavior?: SliderProps['multiThumbBehavior'];
    thumbTitle?: SliderProps['thumbTitle'];
    subtractTitle?: SliderProps['subtractTitle'];
    addTitle?: SliderProps['addTitle'];
    numberFormat?: SliderProps['numberFormat'];
    tooltip?: SliderProps['tooltip'];
    alwaysShowTooltip?: SliderProps['alwaysShowTooltip'];
    extensions?: SliderProps['extensions'];
    /**
     * `false` for no width (use browser default), `small`, `medium` or `large` for predefined standard widths, `stretch` to fill available width. Defaults to `stretch`.
     */
    width?: FieldBlockWidth;
};
declare function SliderComponent(props: FieldSliderProps): import("react").JSX.Element;
export default SliderComponent;
