/**
 * Lib Provider
 *
 */
import type { ReactNode } from 'react';
import type { ContextProps } from './Context';
export type ProviderProps = {
    /**
     * Send in an object that gets spread as properties to the Provider.
     */
    value?: ContextProps;
    /**
     * The content.
     */
    children: ReactNode;
} & ContextProps;
export default function Provider<Props>(localProps: ProviderProps & Props): import("react").JSX.Element;
