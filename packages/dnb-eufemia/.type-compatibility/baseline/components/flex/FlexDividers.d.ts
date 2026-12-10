import type { RefObject } from 'react';
type FlexDividersProps = {
    containerRef: RefObject<HTMLElement | null>;
};
type IsFlexLineBreakParams = {
    isHorizontal: boolean;
    isRtl: boolean;
    rect: Pick<DOMRect, 'left' | 'right' | 'top'>;
    previousRect: Pick<DOMRect, 'left' | 'right' | 'top'>;
};
export declare function isFlexLineBreak({ isHorizontal, isRtl, rect, previousRect, }: IsFlexLineBreakParams): boolean;
export default function FlexDividers({ containerRef }: FlexDividersProps): any;
export {};
