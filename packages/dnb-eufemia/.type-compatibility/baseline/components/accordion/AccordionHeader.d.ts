/**
 * Web Accordion Component
 *
 */
import type { AccordionHeaderContainerProps, AccordionHeaderDescription, AccordionHeaderDescriptionProps, AccordionHeaderIcon, AccordionHeaderIconProps, AccordionHeaderProps, AccordionHeaderTitle, AccordionHeaderTitleProps } from './header-types';
export type * from './header-types';
declare function AccordionHeaderTitle({ children, ...rest }: AccordionHeaderTitleProps): import("react").JSX.Element;
declare function AccordionHeaderDescription({ children, ...rest }: AccordionHeaderDescriptionProps): import("react").JSX.Element;
declare function AccordionHeaderContainer({ children, ...rest }: AccordionHeaderContainerProps): import("react").JSX.Element;
declare function AccordionHeaderIcon({ icon: iconProp, expanded, size, iconPosition, skeleton, }: AccordionHeaderIconProps): import("react").JSX.Element;
export declare const AccordionHeader: {
    ({ iconSize: iconSizeDefault, ...restOfProps }: AccordionHeaderProps): import("react").JSX.Element;
    Container: typeof AccordionHeaderContainer;
    Icon: typeof AccordionHeaderIcon;
    Title: typeof AccordionHeaderTitle;
    Description: typeof AccordionHeaderDescription;
};
export default AccordionHeader;
