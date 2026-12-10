import type { ReactNode } from 'react';
import type { UploadFile, UploadFileNative } from './types';
/**
 * Compares two upload file objects for identity.
 * Matches by ID first, then falls back to file content equality.
 */
export declare const isSameFile: (fileA: UploadFile | UploadFileNative, fileB: UploadFile | UploadFileNative) => boolean;
/**
 * Returns the message of a thrown Error or string,
 * or the fallback when there is no message to show.
 */
export declare const getErrorMessage: (error: unknown, fallback: ReactNode) => ReactNode;
