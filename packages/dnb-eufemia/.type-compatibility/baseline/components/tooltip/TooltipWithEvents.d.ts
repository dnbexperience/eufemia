/**
 * Web Tooltip Component
 *
 */
import type { HTMLAttributes } from 'react';
import type { TooltipProps } from './types';
type TooltipWithEventsProps = {
    target: TooltipProps['targetElement'];
    attributes?: HTMLAttributes<HTMLElement>;
    targetRefreshKey?: TooltipProps['targetRefreshKey'];
};
declare function TooltipWithEvents(props: TooltipProps & TooltipWithEventsProps): import("react").JSX.Element;
export default TooltipWithEvents;
