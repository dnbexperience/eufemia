import type { MouseEventHandler, ReactNode, Ref } from 'react';
import type { UploadFile } from './types';
declare const UploadFileInput: ({ children, disabled, files, onClick, ref, ...rest }: {
    children?: ReactNode;
    files?: UploadFile[];
    disabled?: boolean;
    onClick?: MouseEventHandler<HTMLInputElement>;
    ref?: Ref<HTMLElement>;
}) => import("react").JSX.Element;
export default UploadFileInput;
