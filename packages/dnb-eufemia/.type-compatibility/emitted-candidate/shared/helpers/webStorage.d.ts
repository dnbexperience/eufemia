export type WebStorageType = 'session' | 'local';
/**
 * The given Web Storage, or `undefined` on the server or when the browser blocks it.
 */
export declare function getWebStorage(type: WebStorageType): Storage | undefined;
/**
 * The parsed JSON value of the given key, or `undefined`. An invalid JSON value gets removed.
 */
export declare function readWebStorageJSON<T = unknown>(type: WebStorageType, key: string): T | undefined;
