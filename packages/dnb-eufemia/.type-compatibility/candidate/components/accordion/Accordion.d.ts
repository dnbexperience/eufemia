/**
 * Web Accordion Component
 *
 */
import AccordionGroup from '../../../baseline/components/accordion/AccordionGroup';
import AccordionHeader from './AccordionHeader';
import AccordionContent from '../../../baseline/components/accordion/AccordionContent';
import { Store as AccordionStoreInstance } from '../../../baseline/components/accordion/AccordionStore';
import { type AccordionGroupProps, type AccordionProps } from '../../../baseline/components/accordion/types';
export type * from '../../../baseline/components/accordion/types';
export { accordionDefaultProps } from '../../../baseline/components/accordion/types';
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
