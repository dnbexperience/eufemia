import { useCallback, useContext } from 'react'
import withComponentMarkers from '../../shared/helpers/withComponentMarkers'
import { clsx } from 'clsx'

// Shared
import { useSpacing } from '../space/SpacingUtils'
import Provider from '../../shared/Provider'
import Context from '../../shared/Context'
import {
  extendPropsWithContext,
  makeUniqueId,
} from '../../shared/component-helper'
import { pickFormElementProps } from '../../shared/helpers/filterValidProps'
import useId from '../../shared/helpers/useId'
import HeightAnimation from '../height-animation/HeightAnimation'

// Internal
import UploadFileInput from './UploadFileInput'
import useUpload from './useUpload'
import UploadDropzone from './UploadDropzone'
import { UploadContext, uploadDefaultProps } from './UploadContext'
import { verifyFiles } from './UploadVerify'

import type { UploadFile, UploadAllProps } from './types'
import UploadFileList from './UploadFileList'
import UploadInfo, { UploadFileLimits } from './UploadInfo'
import FormLabel from '../FormLabel'

export type * from './types'
export { uploadDefaultProps }

const Upload = (localProps: UploadAllProps) => {
  const context = useContext(Context)

  const { buttonTextSingular, textSingular, ...translations } =
    context.getTranslation(localProps).Upload

  if (localProps?.filesAmountLimit === 1) {
    translations.buttonText = buttonTextSingular
    translations.text = textSingular
  }

  const extendedProps = extendPropsWithContext(
    localProps,
    uploadDefaultProps,
    { skeleton: context?.skeleton },
    pickFormElementProps(context?.formElement),
    translations,
    context.Upload
  )

  const {
    id: idProp,
    variant,
    skeleton,
    className,
    acceptedFileTypes,
    filesAmountLimit,
    fileMaxSize,
    onChange,
    onFileDelete,
    onFileClick,
    download,
    allowDuplicates,
    title,
    text,
    fileTypeTableCaption,
    fileTypeDescription,
    fileSizeDescription,
    fileAmountDescription,
    fileSizeContent,
    buttonText,
    fileLimitsButtonText,
    loadingText,
    errorLargeFile,
    errorUnsupportedFile,
    errorAmountLimit,
    errorDeleteFailed,
    deleteButton,
    listAriaLabel,
    buttonProps,
    disableDragAndDrop,
    locale: localeProp,
    ...props
  } = extendedProps

  const id = useId(idProp)
  const locale = localeProp || context.locale

  const { files, setFiles, setInternalFiles, getExistingFile } =
    useUpload(id)

  const onInputUpload = useCallback(
    (newFiles: Array<UploadFile>) => {
      const mergedFiles = [
        ...files,
        ...newFiles.map((fileItem, index) => {
          const { file } = fileItem

          const existingFile = getExistingFile(file, [
            ...files,
            ...newFiles.slice(0, index),
          ])

          fileItem.exists = Boolean(existingFile)
          fileItem.id =
            fileItem.exists && !allowDuplicates
              ? existingFile.id
              : makeUniqueId()

          return fileItem
        }),
      ]

      const filesToVerify = allowDuplicates
        ? mergedFiles
        : mergedFiles.filter(({ exists }) => !exists)

      const verifiedFiles = verifyFiles(filesToVerify, {
        fileMaxSize,
        acceptedFileTypes,
        errorUnsupportedFile,
        errorLargeFile,
        locale,
      })

      const validFiles = [...verifiedFiles].slice(
        0,
        filesAmountLimit
      ) as Array<UploadFile>

      setFiles(validFiles)
      setInternalFiles(mergedFiles)

      if (typeof onChange === 'function') {
        onChange({ files: validFiles })
      }

      return validFiles
    },
    [
      acceptedFileTypes,
      allowDuplicates,
      errorLargeFile,
      errorUnsupportedFile,
      fileMaxSize,
      files,
      filesAmountLimit,
      getExistingFile,
      locale,
      onChange,
      setFiles,
      setInternalFiles,
    ]
  )

  const wrapperIsHeightAnimation = disableDragAndDrop || props.disabled

  const UploadWrapper = wrapperIsHeightAnimation
    ? HeightAnimation
    : UploadDropzone

  // Drag events reach the drop zone, not the hidden file input the other props go to
  const { onDrop, onDragEnter, onDragOver, onDragLeave, ...inputProps } =
    props

  return (
    <UploadContext
      value={{
        ...extendedProps,
        id,
        locale,
        onInputUpload,
      }}
    >
      <Provider skeleton={skeleton}>
        <UploadWrapper
          {...useSpacing(props, {
            className: clsx(
              'dnb-upload',
              'dnb-form-component',
              variant && `dnb-upload--${variant}`,
              className
            ),
          })}
          onDrop={onDrop}
          onDragEnter={onDragEnter}
          onDragOver={onDragOver}
          onDragLeave={onDragLeave}
          {...(!wrapperIsHeightAnimation
            ? { hideOutline: variant === 'compact' }
            : {})}
        >
          {variant !== 'compact' && <UploadInfo />}
          {variant === 'compact' && (title || text) && (
            <CompactLabel id={id} title={title} text={text} />
          )}
          {variant === 'compact' && props?.children}
          {variant === 'compact' && <UploadFileLimits />}

          <UploadFileInput
            disabled={props.disabled}
            files={files}
            {...inputProps}
          />

          <UploadFileList />
        </UploadWrapper>
      </Provider>
    </UploadContext>
  )
}

function CompactLabel(props: {
  /**
   * Unique id used together with the `useUpload` hook to manage the files. Needed when wanting to connect with the `useUpload` hook.
   */
  id: string
  /**
   * Custom text property. Replaces the default title. Can be disabled using `false`.
   */
  title?: UploadAllProps['title']
  /**
   * Custom text property. Replaces the default text. Can be disabled using `false`.
   */
  text?: UploadAllProps['text']
}) {
  const { id, title, text } = props
  return (
    <FormLabel
      forId={`${id}-input`}
      vertical
      className="dnb-upload__label"
    >
      <span>
        {title && (
          <span id={`${id}-title`} className="dnb-lead">
            {title}
          </span>
        )}
        {title && text && <br />}
        {text && (
          <span id={`${id}-text`} className="dnb-upload__text">
            {text}
          </span>
        )}
      </span>
    </FormLabel>
  )
}

Upload.useUpload = useUpload

withComponentMarkers(Upload, {
  _formElement: true,
  _supportsSpacingProps: true,
})

export default Upload
