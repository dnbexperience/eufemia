import type { HTMLProps, JSX, PropsWithChildren, Ref, RefObject } from 'react';
type SelectorOptions = {
    /**
     * The id used for the portal root element. Defaults to `eufemia-portal-root`.
     * If an element with this id already exists in the DOM, it will be reused.
     */
    id?: string;
    /**
     * CSS selector for a container to place the portal root inside. The portal element is inserted as the first child of the matched element.
     */
    insideSelector?: string;
    /**
     * CSS selector for a target element; the portal root will be inserted directly before the first matched element.
     */
    beforeSelector?: string;
};
export type PortalRootProps = {
    ref?: Ref<HTMLElement> | RefObject<HTMLElement> | ((instance: HTMLElement) => void);
} & SelectorOptions & Omit<HTMLProps<HTMLElement>, 'ref' | 'id'>;
export type PortalRootProviderProps = PropsWithChildren<SelectorOptions & Omit<HTMLProps<HTMLElement>, 'id' | 'children' | 'ref'>>;
export declare function PortalRootProvider(props: PortalRootProviderProps): JSX.Element | null;
export declare function getOrCreatePortalElement({ id, insideSelector, beforeSelector, }: SelectorOptions): HTMLElement | null;
declare function PortalRoot(props: PortalRootProps): JSX.Element;
declare namespace PortalRoot {
    export { PortalRootProvider as Provider };
}
export default PortalRoot;
