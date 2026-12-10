import type { EventListenerCall } from '../Context';
export default function useEventListener(id: EventListenerCall['type'], listener: EventListenerCall['callback'], path?: EventListenerCall['path']): {
    removeEvent: () => void;
};
