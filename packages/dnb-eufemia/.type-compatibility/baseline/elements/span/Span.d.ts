/**
 * HTML Element
 *
 */
import type { Ref } from 'react';
import type { TypographyProps } from '../typography/Typography';
type SpanProps = TypographyProps<HTMLSpanElement>;
declare function Span({ ref, ...props }: SpanProps & {
    ref?: Ref<HTMLSpanElement>;
}): import("react").JSX.Element;
export default Span;
