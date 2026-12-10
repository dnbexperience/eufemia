import type { HTMLAttributes, ReactNode } from 'react';
import type { AriaLiveAllProps } from './types';
type UseAriaLiveReturn = Omit<AriaLiveAllProps, 'disabled' | 'delay' | 'atomic' | 'politeness' | 'relevant' | 'className' | 'children' | 'showAnnouncement' | 'variant' | 'priority' | 'aria-live' | 'aria-atomic' | 'aria-relevant'> & {
    'aria-live': HTMLAttributes<HTMLElement>['aria-live'];
    'aria-atomic': HTMLAttributes<HTMLElement>['aria-atomic'];
    'aria-relevant': HTMLAttributes<HTMLElement>['aria-relevant'];
    className: string;
    children: ReactNode;
};
export default function useAriaLive(props: AriaLiveAllProps): UseAriaLiveReturn;
export {};
