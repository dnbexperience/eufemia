import type { ScriptHTMLAttributes } from 'react';
/** Place after prerendered navigation markup and before application hydration. */
export declare function getPreHydrationScript(): string;
export declare function TableOfContentPreHydrationScript(props: Omit<ScriptHTMLAttributes<HTMLScriptElement>, 'children' | 'dangerouslySetInnerHTML'>): import("react").JSX.Element;
