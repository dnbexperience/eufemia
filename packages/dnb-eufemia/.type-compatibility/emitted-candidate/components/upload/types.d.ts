import type { HTMLProps, ReactNode } from 'react';
import type { SkeletonShow } from '../skeleton/Skeleton';
import type { LocaleProps, SpacingProps } from '../../shared/types';
import type { SharedStateId } from '../../shared/helpers/useSharedState';
import type { ButtonProps } from '../Button';
export type UploadAcceptedFiles = string[];
export type UploadAcceptedFileTypesWithFileMaxSize = UploadAcceptedFileTypeObject[];
export type UploadAcceptedFileTypeObject = {
    fileType: string;
    fileMaxSize?: number | false;
};
export type UploadProps = {
    /**
     * Unique id used together with the `useUpload` hook to manage the files. Needed when wanting to connect with the `useUpload` hook.
     */
    id?: SharedStateId;
    /**
     * Defines the appearance. Use one of these: `default` or `compact`. Defaults to `default`.
     */
    variant?: 'default' | 'compact';
    /**
     * List of accepted file types. Either as a string or an [AcceptedFileType](/web/components/upload/properties/#acceptedfiletype). When providing a list of [AcceptedFileType](/web/components/upload/properties/#acceptedfiletype), the accepted file types will be presented in a table (see [example](/web/components/upload/#upload-with-file-max-size-based-on-file-type)).
     */
    acceptedFileTypes: UploadAcceptedFiles | UploadAcceptedFileTypesWithFileMaxSize;
    /**
     * If set to `true`, an overlaying skeleton with animation will be shown.
     */
    skeleton?: SkeletonShow;
    /**
     * Defines the amount of files the user can select and upload. Defaults to `100`.
     */
    filesAmountLimit?: number;
    /**
     * Defines the max file size of each file in MB. Use either `0` or `false` to disable. Defaults to 5 MB.
     */
    fileMaxSize?: number | false;
    /**
     * Will be called on `files` changes made by the user. Access the files with `{ files }` (containing each a `fileItem`).
     */
    onChange?: ({ files }: {
        files: Array<UploadFile>;
    }) => void;
    /**
     * Will be called once a file gets deleted by the user. Access the deleted file with `{ fileItem }`. If an async function throws or rejects, the file shows the error message, or the `errorDeleteFailed` translation when there is no message.
     */
    onFileDelete?: ({ fileItem, }: {
        fileItem: UploadFile;
    }) => void | Promise<void>;
    /**
     * Will be called once a file gets clicked on by the user. Access the clicked file with `{ fileItem }`. When providing this property, the file will be rendered as a button instead of an anchor or plain text.
     */
    onFileClick?: ({ fileItem, }: {
        fileItem: UploadFile;
    }) => void | Promise<void>;
    /**
     * Causes the browser to treat all listed files as downloadable instead of opening them in a new browser tab or window. Files that a browser cannot display safely, such as HTML or SVG, are always downloaded. Defaults to `false`.
     */
    download?: boolean;
    /**
     * Allows uploading of duplicate files. Defaults to `false`.
     */
    allowDuplicates?: boolean;
    /**
     * Disables file drag and drop, by removing the drop zone. Defaults to `false`.
     */
    disableDragAndDrop?: boolean;
    /**
     * Define any valid Eufemia [Button properties](/web/components/button/properties) or HTML attribute inside an object, to customize the upload button behavior and appearance.
     */
    buttonProps?: ButtonProps;
    /**
     * Custom text property. Replaces the default title. Can be disabled using `false`.
     */
    title?: ReactNode;
    text?: ReactNode;
    fileTypeTableCaption?: ReactNode;
    fileTypeDescription?: ReactNode;
    fileSizeDescription?: ReactNode;
    fileAmountDescription?: ReactNode;
    fileSizeContent?: ReactNode;
    buttonText?: ReactNode;
    /**
     * Custom text for the button that shows the accepted file types and sizes in the `compact` variant. Overrides the default translation. Use `false` to remove the button and the file limits.
     */
    fileLimitsButtonText?: ReactNode;
    errorLargeFile?: ReactNode;
    errorUnsupportedFile?: ReactNode;
    errorAmountLimit?: ReactNode;
    errorDeleteFailed?: ReactNode;
    loadingText?: ReactNode;
    deleteButton?: ReactNode;
    listAriaLabel?: string;
    children?: ReactNode;
};
export type UploadAllProps = UploadProps & SpacingProps & LocaleProps & Omit<HTMLProps<HTMLElement>, 'onChange' | 'title'>;
export type UploadContextValue = {
    id?: string;
    onInputUpload(files: Array<UploadFileNative>): void;
} & Partial<UploadAllProps>;
export type UploadFile = {
    file: File;
    id: string;
    exists: boolean;
    isLoading?: boolean;
    errorMessage?: ReactNode;
    description?: ReactNode;
    removeDeleteButton?: boolean;
    deleteButtonProps?: ButtonProps;
    removeLink?: boolean;
};
export type UploadFileNative = Omit<UploadFile, 'id' | 'exists'> & Partial<Pick<UploadFile, 'id' | 'exists'>>;
