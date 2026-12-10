import type { MultiSelectionListDriver } from './MultiSelection';
export type MultiSelectionVirtualizationOptions = {
    /** Estimated item height in pixels before an item has been measured. */
    estimateSize?: number;
    /** Number of items rendered before and after the visible range. */
    overscan?: number;
};
export declare function createMultiSelectionVirtualization({ estimateSize, overscan, }?: MultiSelectionVirtualizationOptions): MultiSelectionListDriver;
export default createMultiSelectionVirtualization;
export declare const virtualizedMultiSelection: MultiSelectionListDriver;
