import { formatNumber } from '../number-format/NumberUtils'
import type {
  UploadFile,
  UploadContextValue,
  UploadAcceptedFiles,
  UploadAcceptedFileTypesWithFileMaxSize,
  UploadFileNative,
} from './types'

export const BYTES_IN_A_MEGA_BYTE = 1048576

export function verifyFiles(
  files: Array<UploadFile | UploadFileNative>,
  context: Pick<
    UploadContextValue,
    | 'errorUnsupportedFile'
    | 'errorLargeFile'
    | 'acceptedFileTypes'
    | 'fileMaxSize'
    | 'locale'
  >
) {
  const {
    fileMaxSize,
    acceptedFileTypes,
    errorLargeFile,
    errorUnsupportedFile,
    locale,
  } = context

  const handleSize = (file: File) => {
    const validateFileSize = (
      fileSize: number,
      maxFileSize: number | false
    ) => {
      if (
        maxFileSize &&
        // Converts from b (binary) to MB (decimal)
        fileSize / BYTES_IN_A_MEGA_BYTE > maxFileSize
      ) {
        return String(errorLargeFile).replace(
          '%size',
          formatNumber(maxFileSize, { locale }).toString()
        )
      }
      return null
    }

    if (
      isArrayOfStrings(acceptedFileTypes) ||
      acceptedFileTypes.length === 0 ||
      !acceptedFileTypes
    ) {
      return validateFileSize(file.size, fileMaxSize)
    } else if (isArrayOfObjects(acceptedFileTypes)) {
      const acceptedFileType = findAcceptedFileType(
        file,
        getAcceptedFileTypesAsListOfStrings(acceptedFileTypes)
      )

      const acceptedFileTypeObj = (
        acceptedFileTypes as UploadAcceptedFileTypesWithFileMaxSize
      ).find(
        (item) => acceptedFileType && item?.fileType === acceptedFileType
      )

      return validateFileSize(
        file.size,
        acceptedFileTypeObj?.fileMaxSize !== undefined
          ? acceptedFileTypeObj.fileMaxSize
          : fileMaxSize
      )
    }
    return null
  }

  const handleType = (file: File) => {
    if (acceptedFileTypes.length === 0) {
      return false
    }

    const foundType = findAcceptedFileType(
      file,
      getAcceptedFileTypesAsListOfStrings(acceptedFileTypes)
    )
    return !foundType ? errorUnsupportedFile : null
  }

  const cleanedFiles = files.map((item) => {
    const { file } = item

    const errorMessage = handleSize(file) || handleType(file)

    if (errorMessage) {
      item.errorMessage = errorMessage
    }

    return item
  })

  return cleanedFiles
}

export function getFileTypeFromExtension(file: File) {
  if (!file || !file.name) {
    return null
  }
  return /\.([^.]+)$/.exec(file.name)?.[1] || null
}

function findAcceptedFileType(
  file: File,
  listOfAcceptedFilesTypes: UploadAcceptedFiles
) {
  const fileType = (
    hasPreferredMimeType(listOfAcceptedFilesTypes, file)
      ? file.type
      : getFileTypeFromExtension(file) || file.type
  )?.toLowerCase()

  // A file without an extension falls back to its mime type, e.g. "image/svg+xml"
  const mimeSubtype = fileType?.split('/')[1]?.split('+')[0]
  const matches = (type: string) => {
    const acceptedType = type?.toLowerCase()
    return (
      Boolean(acceptedType) &&
      (fileType === acceptedType || mimeSubtype === acceptedType)
    )
  }

  const isExact = (type: string) =>
    Boolean(type) && type.toLowerCase() === fileType

  return (
    listOfAcceptedFilesTypes.find(isExact) ??
    listOfAcceptedFilesTypes.find(matches) ??
    listOfAcceptedFilesTypes.find((type) =>
      extendWithAbbreviation([type]).slice(1).some(matches)
    )
  )
}

export function getAcceptedFileTypes(
  acceptedFileTypes:
    | UploadAcceptedFiles
    | UploadAcceptedFileTypesWithFileMaxSize
) {
  return extendWithAbbreviation(
    getAcceptedFileTypesAsListOfStrings(acceptedFileTypes)
  )
    .map((type) => (type.includes('/') ? type : `.${type}`))
    .join(',')
}

export function hasPreferredMimeType(
  acceptedFileTypes: UploadAcceptedFiles,
  file: File
) {
  return (
    file.type.split('/')[1] &&
    (!acceptedFileTypes?.length ||
      acceptedFileTypes?.some(
        (type) => type.toLowerCase() === file.type.toLowerCase()
      ))
  )
}

function getAcceptedFileTypesAsListOfStrings(
  acceptedFileTypes:
    | UploadAcceptedFiles
    | UploadAcceptedFileTypesWithFileMaxSize
) {
  return isArrayOfStrings(acceptedFileTypes)
    ? (acceptedFileTypes as UploadAcceptedFiles)
    : (acceptedFileTypes as UploadAcceptedFileTypesWithFileMaxSize).map(
        (obj) => obj.fileType
      )
}

export function isArrayOfStrings(arr) {
  return (
    Array.isArray(arr) &&
    arr.length > 0 &&
    arr.every((i) => typeof i === 'string')
  )
}

export function isArrayOfObjects(arr) {
  return (
    Array.isArray(arr) &&
    arr.length > 0 &&
    arr.every((i) => typeof i === 'object')
  )
}

export function extendWithAbbreviation(
  acceptedFileTypes: UploadAcceptedFiles,
  abbreviations = { jpg: 'jpeg' }
) {
  const list = [...acceptedFileTypes]
  const listSet = new Set(list.map((type) => type?.toLowerCase()))

  Object.entries(abbreviations).forEach(([type, abbr]) => {
    if (listSet.has(type) && !listSet.has(abbr)) {
      list.push(abbr)
      listSet.add(abbr)
    }
  })

  return list
}
