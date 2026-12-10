/**
 * Handle the TextMask dependency
 *
 * @returns React Element
 */
import type { JSX } from 'react';
export declare const useInputElement: () => (params: Record<string, unknown>, inputRef: {
    current: HTMLInputElement | null;
}) => JSX.Element;
