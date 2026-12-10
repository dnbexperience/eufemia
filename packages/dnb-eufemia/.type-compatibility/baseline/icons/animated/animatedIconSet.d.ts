declare const animatedIconNames: readonly ["arrow_right", "bell", "check"];
export type AnimatedIconName = (typeof animatedIconNames)[number];
declare const animatedIconSet: ReadonlySet<string>;
export declare function isSupportedAnimated(name: string): boolean;
export default animatedIconSet;
