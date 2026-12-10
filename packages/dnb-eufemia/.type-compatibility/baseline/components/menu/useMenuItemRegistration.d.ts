import type { RefObject } from 'react';
export default function useMenuItemRegistration(itemRef: RefObject<HTMLElement | null>): {
    isActive: boolean;
    context: import("./types").MenuContextValue;
};
