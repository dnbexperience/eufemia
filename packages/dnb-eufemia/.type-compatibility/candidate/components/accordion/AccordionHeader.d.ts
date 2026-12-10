/**
 * Web Accordion Component
 *
 */
import type { AccordionHeaderContainerProps, AccordionHeaderDescription, AccordionHeaderDescriptionProps, AccordionHeaderIcon, AccordionHeaderIconProps, AccordionHeaderProps, AccordionHeaderTitle, AccordionHeaderTitleProps } from '../../../baseline/components/accordion/header-types';
export type * from '../../../baseline/components/accordion/header-types';
declare function AccordionHeaderTitle({ children, ...rest }: AccordionHeaderTitleProps): import("react").JSX.Element;
declare function AccordionHeaderDescription({ children, ...rest }: AccordionHeaderDescriptionProps): import("react").JSX.Element;
declare function AccordionHeaderContainer({ children, ...rest }: AccordionHeaderContainerProps): import("react").JSX.Element;
declare function AccordionHeaderIcon({ icon: iconProp, expanded, size, iconPosition, skeleton, }: AccordionHeaderIconProps): import("react").JSX.Element;
export declare function AccordionHeader({ iconSize: iconSizeDefault, ...restOfProps }: AccordionHeaderProps): import("react").JSX.Element;
export declare namespace AccordionHeader {
    export { AccordionHeaderContainer as Container };
    export { AccordionHeaderIcon as Icon };
    export { AccordionHeaderTitle as Title };
    export { AccordionHeaderDescription as Description };
}
export default AccordionHeader;
