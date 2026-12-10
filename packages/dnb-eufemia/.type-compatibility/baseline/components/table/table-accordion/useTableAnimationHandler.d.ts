import type { RefObject } from 'react';
import type { TableAccordionContentRowProps } from './TableAccordionContent';
export type UseTableAnimationHandlerProps = {
    /**
     * Ref to <div> inside the <tr> element being expanded/collapsed
     */
    contentRef: RefObject<HTMLDivElement>;
    /**
     * Ref to the <tr> element being clicked
     */
    trRef: RefObject<HTMLTableRowElement>;
};
export declare function useTableAnimationHandler({ contentRef, trRef, expanded, noAnimation, }: UseTableAnimationHandlerProps & TableAccordionContentRowProps): {
    ariaLive: any;
    isInDOM: boolean;
    isAnimating: boolean;
    isVisibleParallax: boolean;
    firstPaintStyle: Record<string, never> | Pick<{
        readonly visibility: "hidden";
        readonly opacity: "0";
        readonly height: "auto";
    }, "opacity" | "visibility">;
};
export default useTableAnimationHandler;
