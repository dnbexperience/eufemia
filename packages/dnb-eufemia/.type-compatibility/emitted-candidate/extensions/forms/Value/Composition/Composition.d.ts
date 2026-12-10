import type { ValueBlockProps as ValueProps } from '../../ValueBlock';
export type ValueCompositionProps = Omit<ValueProps, 'layout' | 'maxWidth' | 'gap'> & {
    /**
     * Use `small`, `medium` or `large` for predefined standard max widths. Defaults to `auto`.
     */
    maxWidth?: ValueProps['maxWidth'];
    /**
     * The gap between the different value blocks. Can be `xx-small`, `x-small`, `small`, `medium`, `large` or `false`. Defaults to `xx-small`.
     */
    gap?: ValueProps['gap'];
};
declare function CompositionValue(props: ValueCompositionProps): import("react").JSX.Element;
export default CompositionValue;
