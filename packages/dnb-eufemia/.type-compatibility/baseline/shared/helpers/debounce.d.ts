/**
 * The `this` context a debounced function is called with.
 */
export type DebounceHelpers = {
    cancel: () => void;
    addCancelEvent: (fn: () => void) => () => boolean;
};
type DebouncedFunction<T extends any[], R> = (...args: T) => R;
type DebouncedOptions = {
    /**
     * Whether to execute the debounced function immediately.
     */
    immediate?: boolean;
    /**
     * The instance to bind the debounced function to.
     */
    instance?: object;
    /**
     * Whether to return a promise that resolves with the result of the debounced function.
     */
    async?: boolean;
};
/**
 * Debounces a function in async to be executed after a specified wait time.
 */
export declare function debounceAsync<T extends any[], R>(debouncedFunction: DebouncedFunction<T, R>, wait?: number, opts?: Omit<DebouncedOptions, 'async'>): DebouncedFunction<T, R> & DebounceHelpers;
/**
 * Debounces a function to be executed after a specified wait time.
 */
export declare function debounce<T extends any[], R>(debouncedFunction: DebouncedFunction<T, R>, wait?: number, { immediate, instance, async, }?: DebouncedOptions): DebouncedFunction<T, R> & DebounceHelpers;
export {};
