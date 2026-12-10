/**
 * Web Accordion Component
 *
 */
import AccordionGroup from './AccordionGroup';
import AccordionHeader from './AccordionHeader';
import AccordionContent from './AccordionContent';
import { Store as AccordionStoreInstance } from './AccordionStore';
import { type AccordionGroupProps, type AccordionProps } from './types';
export type * from './types';
export { accordionDefaultProps } from './types';
declare function Accordion({ variant, ...restOfProps }: AccordionProps): import("react").JSX.Element;
declare namespace Accordion {
    export { AccordionGroup as Provider };
    export { AccordionHeader as Header };
    export { AccordionContent as Content };
    export { Group };
    export var Store: (id: string) => AccordionStoreInstance;
}
declare function Group({ expandBehavior, ...props }: AccordionGroupProps): import("react").JSX.Element;
declare namespace Group {
    var Store: (group: string, id?: string) => AccordionStoreInstance;
}
export default Accordion;
