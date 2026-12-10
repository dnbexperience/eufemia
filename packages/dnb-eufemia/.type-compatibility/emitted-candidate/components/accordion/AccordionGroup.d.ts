/**
 * Web AccordionGroup Component
 *
 */
import type { HTMLProps } from 'react';
import type { AccordionGroupProps as AccordionGroupBaseProps, AccordionInstance } from './types';
export type AccordionGroupProps = Omit<HTMLProps<HTMLElement>, 'onChange' | 'title'> & AccordionGroupBaseProps & {
    onInit?: (accordion: AccordionInstance) => void;
};
declare const AccordionGroup: (props: AccordionGroupProps) => import("react").JSX.Element;
export default AccordionGroup;
