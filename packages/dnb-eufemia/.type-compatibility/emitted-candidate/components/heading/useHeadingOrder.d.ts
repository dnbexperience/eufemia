import type { Ref } from 'react';
export declare function createHeadingOrder(recalculate: () => void): {
    check: () => void;
    register(id: string, element: Element): () => void;
};
export default function useHeadingOrder<T>(forwardedRef?: Ref<T>, enabled?: boolean): Ref<T>;
