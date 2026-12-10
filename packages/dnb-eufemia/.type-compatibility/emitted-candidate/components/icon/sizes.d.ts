/**
 * Icon sizes
 *
 * The size constants and the types derived from them live together,
 * so the derived types can use `typeof` without a circular import.
 */
export declare const DefaultIconSize = 16;
export declare const DefaultIconSizes: {
    readonly default: 16;
    readonly medium: 24;
};
export declare const ValidIconType: readonly ['small', 'default', 'medium', 'large', 'x-large', 'xx-large'];
export type DefaultIconSizes = typeof DefaultIconSizes;
export type ValidIconType = (typeof ValidIconType)[number];
export type ValidIconNumericSize = DefaultIconSizes[keyof DefaultIconSizes];
export declare const ListDefaultIconSizes: Array<[
    ValidIconType,
    ValidIconNumericSize
]>;
