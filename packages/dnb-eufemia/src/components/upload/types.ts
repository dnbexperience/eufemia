import type { HTMLProps, ReactNode } from 'react'
import type { SkeletonShow } from '../skeleton/Skeleton'
import type { LocaleProps, SpacingProps } from '../../shared/types'
import type { SharedStateId } from '../../shared/helpers/useSharedState'
import type { ButtonProps } from '../Button'

export type UploadAcceptedFiles = string[]

export type UploadAcceptedFileTypesWithFileMaxSize =
  UploadAcceptedFileTypeObject[]

export type UploadAcceptedFileTypeObject = {
  fileType: string
  fileMaxSize?: number | false
}

export type UploadProps = {
  /**
   * Unique id used together with the `useUpload` hook to manage the files. Needed when wanting to connect with the `useUpload` hook.
   */
  id?: SharedStateId

  /**
   * Defines the appearance. Use one of these: `default` or `compact`. Defaults to `default`.
   */
  variant?: 'default' | 'compact'

  /**
   * List of accepted file types. Either as a string or an [AcceptedFileType](/web/components/upload/properties/#acceptedfiletype). When providing a list of [AcceptedFileType](/web/components/upload/properties/#acceptedfiletype), the accepted file types will be presented in a table (see [example](/web/components/upload/#max-size-per-file-type)).
   */
  acceptedFileTypes:
    | UploadAcceptedFiles
    | UploadAcceptedFileTypesWithFileMaxSize

  /**
   * If set to `true`, an overlaying skeleton with animation will be shown.
   */
  skeleton?: SkeletonShow

  /**
   * Defines the amount of files the user can select and upload. Defaults to `100`.
   */
  filesAmountLimit?: number

  /**
   * Defines the max file size of each file in MB. Use either `0` or `false` to disable. Defaults to 5 MB.
   */
  fileMaxSize?: number | false

  /**
   * Will be called on `files` changes made by the user. Access the files with `{ files }` (containing each a `fileItem`).
   */
  onChange?: ({ files }: { files: Array<UploadFile> }) => void

  /**
   * Will be called once a file gets deleted by the user. Access the deleted file with `{ fileItem }`. If an async function throws or rejects, the file shows the error message, or the `errorDeleteFailed` translation when there is no message.
   */
  onFileDelete?: ({
    fileItem,
  }: {
    fileItem: UploadFile
  }) => void | Promise<void>

  /**
   * Will be called once a file gets clicked on by the user. Access the clicked file with `{ fileItem }`. When providing this property, the file will be rendered as a button instead of an anchor or plain text.
   */
  onFileClick?: ({
    fileItem,
  }: {
    fileItem: UploadFile
  }) => void | Promise<void>

  /**
   * Causes the browser to treat all listed files as downloadable instead of opening them in a new browser tab or window. Files that a browser cannot display safely, such as HTML or SVG, are always downloaded. Defaults to `false`.
   */
  download?: boolean

  /**
   * Allows uploading of duplicate files. Defaults to `false`.
   */
  allowDuplicates?: boolean

  /**
   * Disables file drag and drop, by removing the drop zone. Defaults to `false`.
   */
  disableDragAndDrop?: boolean

  /**
   * Define any valid Eufemia [Button properties](/web/components/button/properties) or HTML attribute inside an object, to customize the upload button behavior and appearance.
   */
  buttonProps?: ButtonProps

  /**
   * Custom text property. Replaces the default title. Can be disabled using `false`.
   */
  title?: ReactNode
  /**
   * Custom text property. Replaces the default text. Can be disabled using `false`.
   */
  text?: ReactNode
  /**
   * Custom caption for the file type table used by screen readers. Overrides the default translation.
   */
  fileTypeTableCaption?: ReactNode
  /**
   * Custom label for the file type description column. Overrides the default translation.
   */
  fileTypeDescription?: ReactNode
  /**
   * Custom label for the file size description column. Overrides the default translation.
   */
  fileSizeDescription?: ReactNode
  /**
   * Custom text for the file amount description. Overrides the default translation.
   */
  fileAmountDescription?: ReactNode
  /**
   * Custom text for the file size content. Overrides the default translation.
   */
  fileSizeContent?: ReactNode
  /**
   * Custom text for the upload button. Overrides the default translation.
   */
  buttonText?: ReactNode

  /**
   * Custom text for the button that shows the accepted file types and sizes in the `compact` variant. Overrides the default translation. Use `false` to remove the button and the file limits.
   */
  fileLimitsButtonText?: ReactNode
  /**
   * Custom error message for files exceeding the size limit. Overrides the default translation.
   */
  errorLargeFile?: ReactNode
  /**
   * Custom error message for unsupported file types. Overrides the default translation.
   */
  errorUnsupportedFile?: ReactNode
  /**
   * Custom error message when the file amount limit is reached. Overrides the default translation.
   */
  errorAmountLimit?: ReactNode
  /**
   * Custom error message for a file when an async `onFileDelete` throws or rejects without a message. Overrides the default translation.
   */
  errorDeleteFailed?: ReactNode
  /**
   * Custom text displayed during file loading. Overrides the default translation.
   */
  loadingText?: ReactNode
  /**
   * Custom text for the delete button. Overrides the default translation.
   */
  deleteButton?: ReactNode
  /**
   * Custom `aria-label` for the file list. Overrides the default translation.
   */
  listAriaLabel?: string
  /**
   * Content to display below the `title` and `text`. Can be used to add custom content.
   */
  children?: ReactNode
}

export type UploadAllProps = UploadProps &
  SpacingProps &
  LocaleProps &
  Omit<HTMLProps<HTMLElement>, 'onChange' | 'title'>

export type UploadContextValue = {
  id?: string
  onInputUpload(files: Array<UploadFileNative>): void
} & Partial<UploadAllProps>

export type UploadFile = {
  file: File
  id: string
  exists: boolean
  isLoading?: boolean
  errorMessage?: ReactNode
  description?: ReactNode
  removeDeleteButton?: boolean
  deleteButtonProps?: ButtonProps
  removeLink?: boolean
}

export type UploadFileNative = Omit<UploadFile, 'id' | 'exists'> &
  Partial<Pick<UploadFile, 'id' | 'exists'>>
