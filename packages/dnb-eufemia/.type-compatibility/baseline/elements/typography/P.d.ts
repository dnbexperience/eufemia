/**
 * HTML Element
 *
 */
import type { TypographySize, TypographyProps } from './Typography';
export type PSize = TypographySize;
export type PProps = TypographyProps<HTMLParagraphElement>;
declare function P(props: PProps): import("react").JSX.Element;
export default P;
export type ParagraphContextType = {
    isNested?: boolean;
};
export declare const ParagraphContext: import("react").Context<ParagraphContextType>;
