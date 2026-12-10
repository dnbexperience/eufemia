import type { DragEvent as ReactDragEvent } from 'react';
import type { UploadAllProps } from './types';
export type UploadDragEvent = ReactDragEvent | DragEvent;
export default function UploadDropzone({ children, className, hideOutline, onDrop, onDragOver, onDragLeave, ...rest }: Partial<UploadAllProps> & {
    hideOutline?: boolean;
}): import("react").JSX.Element;
