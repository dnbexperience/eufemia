import type { ReactNode } from 'react';
/**
 * Gives each server render its own shared state store.
 * Nested scopes reuse the outermost store. In the browser, the process-wide store is used.
 */
export default function SharedStateScope({ children, }: {
    children: ReactNode;
}): import("react").JSX.Element;
