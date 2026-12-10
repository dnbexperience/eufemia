import type { HTMLProps, JSX } from 'react';
import type { NumberFormatProps } from '../number-format/NumberFormatBase';
import type { TypographySize, TypographyWeight } from '../../elements/typography/Typography';
import type { SpacingProps } from '../../shared/types';
type AmountOwnProps = Omit<NumberFormatProps, 'children' | 'currencyDisplay' | 'currencyPosition' | 'element'> & {
    children?: string | number;
    element?: keyof JSX.IntrinsicElements;
    currencyDisplay?: NumberFormatProps['currencyDisplay'];
    currencyPosition?: NumberFormatProps['currencyPosition'];
    /**
     * Typography size fallback used for both main and auxiliary content. `mainSize` and `auxiliarySize` override this value. If omitted, default is `large` (`basis` when nested inside `Stat.Trend` or `Stat.Info`, unless any size prop is set).
     */
    fontSize?: TypographySize;
    /**
     * Typography size for the main content. When omitted, it falls back to `fontSize` if provided.
     */
    mainSize?: TypographySize;
    /**
     * Typography weight for the main content. Defaults to `medium`.
     */
    mainWeight?: TypographyWeight;
    /**
     * Typography size for secondary content like currency sign and affixes (`prefix` and `suffix`). When omitted, it falls back to `fontSize` if provided.
     */
    auxiliarySize?: TypographySize;
    /**
     * Typography weight for secondary content like currency sign and affixes. If omitted, and `mainSize` equals `auxiliarySize` while `mainWeight` is omitted, `medium` is used.
     */
    auxiliaryWeight?: TypographyWeight;
    /**
     * If `true`, text color follows a signed child value when possible. You can also pass a number directly to control the tone for custom content.
     * Default: `false`
     */
    colorizeBySign?: boolean;
    /** Formats the value as a percentage. */
    percent?: boolean;
};
export type AmountProps = Omit<HTMLProps<HTMLElement>, keyof AmountOwnProps | 'ref'> & AmountOwnProps & SpacingProps;
declare function AmountBase(props: AmountProps): JSX.Element;
export { AmountBase };
export default AmountBase;
