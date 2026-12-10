import type { ScriptHTMLAttributes } from 'react';
/**
 * Returns a blocking script that restores persisted SidebarMenu state before
 * the browser's first paint. Place it after the prerendered menu markup and
 * before the application hydration script.
 */
export declare function getPreHydrationScript(): string;
export type SidebarMenuPreHydrationScriptProps = Omit<ScriptHTMLAttributes<HTMLScriptElement>, 'children' | 'dangerouslySetInnerHTML'>;
/**
 * Blocking script for persisted SidebarMenu state in SSR and SSG apps.
 */
export declare function SidebarMenuPreHydrationScript(props: SidebarMenuPreHydrationScriptProps): import("react").JSX.Element;
