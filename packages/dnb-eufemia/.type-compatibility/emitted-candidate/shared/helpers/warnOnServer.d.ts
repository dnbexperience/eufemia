import type { SharedStateId } from './useSharedState';
/**
 * Warns once per helper and id when a helper or hook cannot reach
 * the shared state of the current server render.
 * Does nothing in the browser and in production.
 */
export declare function warnOnServer(helper: string, id: SharedStateId, message: string): void;
