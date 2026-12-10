/**
 * Create createNumberMask if number mask parameters exists
 *
 * @returns mask function
 */
import type { MaskParams } from '../text-mask/types';
export declare const useNumberMask: () => {
    instanceOf: string;
    maskParams: MaskParams;
};
export declare function createNumberMask(maskParams?: MaskParams): {
    instanceOf: string;
    maskParams: MaskParams;
};
