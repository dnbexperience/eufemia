import type { DrawerListDriver } from './DrawerList';
export type DrawerListVirtualizationOptions = {
    /** Estimated row height in pixels before a row has been measured. */
    estimateSize?: number;
    /** Number of rows rendered before and after the visible range. */
    overscan?: number;
};
export declare function createDrawerListVirtualization({ estimateSize, overscan, }?: DrawerListVirtualizationOptions): DrawerListDriver;
export default createDrawerListVirtualization;
export declare const virtualizedDrawerList: DrawerListDriver;
