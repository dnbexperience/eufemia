import type { ComponentType, KeyboardEvent, MouseEvent, Ref } from 'react';
import type { CardProps } from './CardInner';
export type CardActionProps = Omit<CardProps, 'onClick' | 'element'> & {
    /**
     * The URL to navigate to. When set, renders an anchor element. Values using a script-executing protocol (`javascript:` or `vbscript:`) are removed.
     */
    href?: string;
    /**
     * Route path for use with a router Link component (e.g. react-router). Pass a custom `element` that accepts `to`. Values using a script-executing protocol (`javascript:` or `vbscript:`) are removed.
     */
    to?: string;
    /**
     * The anchor target attribute.
     */
    target?: string;
    /**
     * The anchor rel attribute.
     */
    rel?: string;
    /**
     * Click handler. When used without `href`/`to`, renders a button-like wrapper with keyboard support (Enter/Space).
     */
    onClick?: (event: MouseEvent<HTMLElement> | KeyboardEvent<HTMLElement>) => void;
    /**
     * Custom element to render as the wrapper. Defaults to `a` when `href`/`to` is set.
     * Use this for router Link components.
     */
    element?: 'a' | ComponentType<any>;
    /**
     * Ref forwarded to the wrapper element.
     */
    ref?: Ref<HTMLElement>;
};
declare function CardAction(props: CardActionProps): import("react").JSX.Element;
export default CardAction;
