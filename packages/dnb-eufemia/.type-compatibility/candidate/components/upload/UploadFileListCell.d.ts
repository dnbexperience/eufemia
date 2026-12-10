import type { ReactNode } from 'react';
import PngIcon from '../../../baseline/icons/file_png_medium';
import JpgIcon from '../../../baseline/icons/file_jpg_medium';
import DocIcon from '../../../baseline/icons/file_word_medium';
import PdfIcon from '../../../baseline/icons/file_pdf_medium';
import XlsIcon from '../../../baseline/icons/file_xls_medium';
import PptIcon from '../../../baseline/icons/file_ppt_medium';
import CsvIcon from '../../../baseline/icons/file_csv_medium';
import TxtIcon from '../../../baseline/icons/file_txt_medium';
import XmlIcon from '../../../baseline/icons/file_xml_medium';
import FileIcon from '../../../baseline/icons/file_medium';
import type { UploadFile, UploadFileNative } from '../../../baseline/components/upload/types';
import type { ProgressIndicatorAllProps } from '../../../baseline/components/progress-indicator/types';
export declare const fileExtensionImages: {
    png: typeof PngIcon;
    jpg: typeof JpgIcon;
    pdf: typeof PdfIcon;
    doc: typeof DocIcon;
    docx: typeof DocIcon;
    odt: typeof DocIcon;
    xls: typeof XlsIcon;
    ppt: typeof PptIcon;
    csv: typeof CsvIcon;
    txt: typeof TxtIcon;
    xml: typeof XmlIcon;
    file: typeof FileIcon;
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
