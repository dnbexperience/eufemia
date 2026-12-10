import type { NumberFormatReturnValue } from '../number-format/NumberUtils';
import { clamp } from '../../shared/helpers/clamp';
import type { SliderNumberFormat, SliderValue } from './types';
export declare const percentToValue: (percent: number, min: number, max: number, isReverse: boolean) => number;
export declare const getOffset: (node: HTMLElement) => {
    top: number;
    left: number;
};
export declare const getMousePosition: (event: MouseEvent & TouchEvent) => {
    x: number;
    y: number;
};
export declare const calculatePercent: (node: HTMLElement, event: MouseEvent | TouchEvent, isVertical: boolean) => number;
export { clamp };
export declare const snapToStep: (value: number, min: number, step: number, round?: (x: number) => number) => number;
export declare const roundValue: (value: number, { step, min, max }: {
    step: number;
    min: number;
    max: number;
}) => number;
export declare const getUpdatedValues: (value: Array<number>, index: number, newValue: number) => SliderValue;
export declare const closestIndex: (goal: number, array: Array<number>) => number;
export declare const getNumberFormatWithLocale: (numberFormat: SliderNumberFormat, locale: string) => SliderNumberFormat;
export declare const getFormattedNumber: (value: number, numberFormat: SliderNumberFormat) => NumberFormatReturnValue | {
    number: string;
    aria: string;
};
