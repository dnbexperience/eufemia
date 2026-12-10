import type { ReactNode } from 'react';
import type { UploadFile, UploadFileNative } from './types';
import type { ProgressIndicatorAllProps } from '../progress-indicator/types';
export declare const fileExtensionImages: {
    png: (props?: import("../IconPrimary").IconSVGProps) => import("react").JSX.Element;
    jpg: (props?: import("../IconPrimary").IconSVGProps) => import("react").JSX.Element;
    pdf: (props?: import("../IconPrimary").IconSVGProps) => import("react").JSX.Element;
    doc: (props?: import("../IconPrimary").IconSVGProps) => import("react").JSX.Element;
    docx: (props?: import("../IconPrimary").IconSVGProps) => import("react").JSX.Element;
    odt: (props?: import("../IconPrimary").IconSVGProps) => import("react").JSX.Element;
    xls: (props?: import("../IconPrimary").IconSVGProps) => import("react").JSX.Element;
    ppt: (props?: import("../IconPrimary").IconSVGProps) => import("react").JSX.Element;
    csv: (props?: import("../IconPrimary").IconSVGProps) => import("react").JSX.Element;
    txt: (props?: import("../IconPrimary").IconSVGProps) => import("react").JSX.Element;
    xml: (props?: import("../IconPrimary").IconSVGProps) => import("react").JSX.Element;
    file: (props?: import("../IconPrimary").IconSVGProps) => import("react").JSX.Element;
};
export type UploadFileListCellProps = {
    id: string;
    /**
     * Uploaded file
     */
    uploadFile: UploadFile | UploadFileNative;
    /**
     * Calls onDelete when clicking the delete button
     */
    onDelete: () => void;
    /**
     * Calls onClick when clicking the file name
     */
    onClick?: () => void;
    /**
     * Causes the browser to treat all listed files as downloadable instead of opening them in a new browser tab or window. Files that a browser cannot display safely, such as HTML or SVG, are always downloaded.
     * Default: `false`
     */
    download?: boolean;
    /**
     * Allows uploading of duplicate files.
     * Default: `false`
     */
    allowDuplicates?: boolean;
    /**
     * Disables the delete button.
     */
    disabled?: boolean;
    /**
     * Text
     */
    loadingText: ReactNode;
    deleteButtonText: ReactNode;
};
declare const UploadFileListCell: ({ id, uploadFile, onDelete, onClick, loadingText, deleteButtonText, download, allowDuplicates, disabled, }: UploadFileListCellProps) => import("react").JSX.Element;
export default UploadFileListCell;
export declare function getFileIcon(file: File, loading?: {
    isLoading: UploadFile['isLoading'];
    size?: ProgressIndicatorAllProps['size'];
}, hasWarning?: boolean): import("react").JSX.Element;
