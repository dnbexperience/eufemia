import type { CSSProperties, ReactNode, RefObject } from 'react';
import { getStyleScopeHash } from '../../baseline/plugins/postcss-isolated-style-scope/plugin-scope-hash.js';
export { getStyleScopeHash };
export type IsolatedStyleScopeProps = {
    scopeHash?: string | 'auto';
    disableCoreStyleWrapper?: boolean;
    uniqueKey?: string | false;
    ref?: RefObject<HTMLDivElement>;
    children: ReactNode;
    style?: CSSProperties & {
        [key: `--${string}`]: string | number;
    };
};
type IsolatedStyleScopeContextValue = {
    generatedScopeHash: string;
    scopeElementRef: RefObject<HTMLDivElement>;
    internalKeys: Set<string>;
    parentContextMap?: Map<string, IsolatedStyleScopeContextValue>;
} & Pick<IsolatedStyleScopeProps, 'scopeHash' | 'disableCoreStyleWrapper' | 'style'>;
export declare const IsolatedStyleScopeContext: import("react").Context<IsolatedStyleScopeContextValue>;
export default function IsolatedStyleScope(props: IsolatedStyleScopeProps): string | number | bigint | boolean | import("react").JSX.Element | Iterable<ReactNode> | Promise<string | number | bigint | boolean | Iterable<ReactNode> | import("react").ReactElement<unknown, string | import("react").JSXElementConstructor<any>> | import("react").ReactPortal>;
export declare function getCurrentStyleScopeElement(currentElement: HTMLElement, scopeHash?: string, fallback?: Element | null): Element;
export declare function useIsolatedStyleScope(scopeHash?: string): {
    getScopeElement: () => HTMLDivElement;
};
