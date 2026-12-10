import { type CSSProperties } from 'react';
/**
 * Style for an absolutely positioned marker that covers `target`,
 * following it whenever a new target is given.
 *
 * Returns `undefined` while there is nothing to mark.
 */
export default function useMarkerStyle(target: HTMLElement | null): CSSProperties;
