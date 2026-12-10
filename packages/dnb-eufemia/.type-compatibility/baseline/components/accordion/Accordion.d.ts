/**
 * Web Accordion Component
 *
 */
import AccordionContent from './AccordionContent';
import { Store as AccordionStoreInstance } from './AccordionStore';
import { type AccordionGroupProps, type AccordionProps } from './types';
export type * from './types';
export { accordionDefaultProps } from './types';
declare function Accordion({ variant, ...restOfProps }: AccordionProps): import("react").JSX.Element;
declare namespace Accordion {
    var Provider: (props: import("./AccordionGroup").AccordionGroupProps) => import("react").JSX.Element;
    var Header: {
        ({ iconSize: iconSizeDefault, ...restOfProps }: import("./header-types").AccordionHeaderProps): import("react").JSX.Element;
        Container: ({ children, ...rest }: import("./header-types").AccordionHeaderContainerProps) => import("react").JSX.Element;
        Icon: ({ icon: iconProp, expanded, size, iconPosition, skeleton, }: import("./header-types").AccordionHeaderIconProps) => import("react").JSX.Element;
        Title: ({ children, ...rest }: import("./header-types").AccordionHeaderTitleProps) => import("react").JSX.Element;
        Description: ({ children, ...rest }: import("./header-types").AccordionHeaderDescriptionProps) => import("react").JSX.Element;
    };
    var Content: typeof AccordionContent;
    var Group: {
        ({ expandBehavior, ...props }: AccordionGroupProps): import("react").JSX.Element;
        Store(group: string, id?: string): AccordionStoreInstance;
    };
    var Store: (id: string) => AccordionStoreInstance;
}
export default Accordion;
