// @vitest-environment node

import { verifyFiles, getFileTypeFromExtension } from '../UploadVerify'
import { createMockFile } from './testHelpers'

describe('verifyFiles', () => {
  it('returns the file size error message', () => {
    const file1 = createMockFile('fileName1.png', 100000000, 'image/png')

    const fileMaxSize = 1
    const errorLargeFile = 'error message %size'

    const rawFiles = [{ file: file1 }]
    const acceptedFileTypes = []

    const files = verifyFiles(rawFiles, {
      fileMaxSize,
      acceptedFileTypes,
      errorLargeFile,
      errorUnsupportedFile: '',
    })

    expect(files[0]).toEqual({
      file: file1,
      errorMessage: `error message ${fileMaxSize}`,
    })
  })

  it('returns no file size error message when disabling fileMaxSize', () => {
    const file1 = createMockFile('fileName1.png', 100000000, 'image/png')

    const fileMaxSize = false
    const errorLargeFile = 'error message %size'

    const rawFiles = [{ file: file1 }]
    const acceptedFileTypes = []

    const files = verifyFiles(rawFiles, {
      fileMaxSize,
      acceptedFileTypes,
      errorLargeFile,
      errorUnsupportedFile: '',
    })

    expect(files[0]).toEqual({
      file: file1,
    })
  })

  it('returns the file type error message', () => {
    const file1 = createMockFile('fileName1.png', 100, 'image/png')

    const errorUnsupportedFile = 'error message'

    const rawFiles = [{ file: file1 }]
    const acceptedFileTypes = ['pdf']

    const files = verifyFiles(rawFiles, {
      fileMaxSize: 1000,
      acceptedFileTypes,
      errorUnsupportedFile,
      errorLargeFile: '',
    })

    expect(files[0]).toEqual({
      file: file1,
      errorMessage: 'error message',
    })
  })

  it('returns no error message if "acceptedFileTypes" is empty', () => {
    const file1 = createMockFile('fileName1.png', 100, 'image/png')

    const rawFiles = [{ file: file1 }]
    const acceptedFileTypes = []

    const files = verifyFiles(rawFiles, {
      fileMaxSize: 1000,
      acceptedFileTypes,
      errorUnsupportedFile: 'error 1',
      errorLargeFile: 'error 2',
    })

    expect(files[0]).toEqual({
      file: file1,
    })
  })

  it('returns no error message when uploading a file of a "acceptedFileType" file extension in lower case', () => {
    const file1 = createMockFile('fileName1.png', 100, 'image/png')

    const rawFiles = [{ file: file1 }]
    const acceptedFileTypesLowerCase = ['png']

    const filesLowerCase = verifyFiles(rawFiles, {
      fileMaxSize: 1000,
      acceptedFileTypes: acceptedFileTypesLowerCase,
      errorUnsupportedFile: 'error 1',
      errorLargeFile: 'error 2',
    })

    expect(filesLowerCase[0]).toEqual({
      file: file1,
    })

    const acceptedFileTypesUpperCase = ['PNG']

    const filesUpperCase = verifyFiles(rawFiles, {
      fileMaxSize: 1000,
      acceptedFileTypes: acceptedFileTypesUpperCase,
      errorUnsupportedFile: 'error 1',
      errorLargeFile: 'error 2',
    })

    expect(filesUpperCase[0]).toEqual({
      file: file1,
    })
  })

  it('returns no error message when uploading a file of a "acceptedFileType" file extension in upper case', () => {
    const file1 = createMockFile('fileName1.PNG', 100, 'image/png')

    const rawFiles = [{ file: file1 }]
    const acceptedFileTypesLowerCase = ['png']

    const filesLowerCase = verifyFiles(rawFiles, {
      fileMaxSize: 1000,
      acceptedFileTypes: acceptedFileTypesLowerCase,
      errorUnsupportedFile: 'error 1',
      errorLargeFile: 'error 2',
    })

    expect(filesLowerCase[0]).toEqual({
      file: file1,
    })

    const acceptedFileTypesUpperCase = ['PNG']

    const filesUpperCase = verifyFiles(rawFiles, {
      fileMaxSize: 1000,
      acceptedFileTypes: acceptedFileTypesUpperCase,
      errorUnsupportedFile: 'error 1',
      errorLargeFile: 'error 2',
    })

    expect(filesUpperCase[0]).toEqual({
      file: file1,
    })
  })

  it('returns error message when uploading a file without a file extension', () => {
    const file1 = createMockFile('fileName1', 100, '')

    const rawFiles = [{ file: file1 }]
    const acceptedFileTypes = ['png']

    const files = verifyFiles(rawFiles, {
      acceptedFileTypes: acceptedFileTypes,
      errorUnsupportedFile: 'error unsupported file',
      errorLargeFile: 'error 2',
    })

    expect(files[0]).toEqual({
      file: file1,
      errorMessage: 'error unsupported file',
    })
  })

  it('returns error message when the file extension only starts with an accepted type', () => {
    const files = verifyFiles(
      [
        {
          file: createMockFile(
            'macro.docm',
            100,
            'application/vnd.ms-word.document.macroEnabled.12'
          ),
        },
        {
          file: createMockFile(
            'macro.xlsm',
            100,
            'application/vnd.ms-excel.sheet.macroEnabled.12'
          ),
        },
        {
          file: createMockFile(
            'report.docx',
            100,
            'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
          ),
        },
        { file: createMockFile('image.pngx', 100, '') },
      ],
      {
        acceptedFileTypes: ['doc', 'xls', 'png'],
        errorUnsupportedFile: 'error unsupported file',
        errorLargeFile: 'error 2',
      }
    )

    expect(files.map(({ errorMessage }) => errorMessage)).toEqual([
      'error unsupported file',
      'error unsupported file',
      'error unsupported file',
      'error unsupported file',
    ])
  })

  it('returns no error message when a file without an extension has an accepted mime type', () => {
    const files = verifyFiles(
      [
        { file: createMockFile('document', 100, 'application/pdf') },
        { file: createMockFile('image', 100, 'image/svg+xml') },
      ],
      {
        acceptedFileTypes: ['pdf', 'svg'],
        errorUnsupportedFile: 'error unsupported file',
        errorLargeFile: 'error 2',
      }
    )

    expect(files.map(({ errorMessage }) => errorMessage)).toEqual([
      undefined,
      undefined,
    ])
  })

  it('matches the jpg alias regardless of letter case', () => {
    const files = verifyFiles(
      [
        { file: createMockFile('a.jpeg', 100, 'image/jpeg') },
        { file: createMockFile('photo', 100, 'image/jpeg') },
      ],
      {
        acceptedFileTypes: ['JPG'],
        errorUnsupportedFile: 'error unsupported file',
        errorLargeFile: 'error 2',
      }
    )

    expect(files.map(({ errorMessage }) => errorMessage)).toEqual([
      undefined,
      undefined,
    ])
  })

  it('treats a file name ending with a dot as having no extension', () => {
    const files = verifyFiles(
      [{ file: createMockFile('report.', 100, 'application/pdf') }],
      {
        acceptedFileTypes: ['pdf'],
        errorUnsupportedFile: 'error unsupported file',
        errorLargeFile: 'error 2',
      }
    )

    expect(files[0].errorMessage).toBeUndefined()
  })

  describe('when providing max size to file type', () => {
    it('returns file size error', () => {
      const file1 = createMockFile('fileName1.png', 100000000, 'image/png')

      const fileMaxSize = 100000001
      const errorLargeFile = 'error message %size'

      const rawFiles = [{ file: file1 }]
      const fileMaxSizeForPng = 1
      const acceptedFileTypes = [
        {
          fileType: 'png',
          fileMaxSize: fileMaxSizeForPng,
        },
      ]

      const files = verifyFiles(rawFiles, {
        fileMaxSize,
        acceptedFileTypes,
        errorLargeFile,
        errorUnsupportedFile: '',
      })

      expect(files[0]).toEqual({
        file: file1,
        errorMessage: `error message ${fileMaxSizeForPng}`,
      })
    })

    it('applies the file type size limit to files matched by an alias or mime subtype', () => {
      const twoMegabytes = 2 * 1048576
      const context = {
        fileMaxSize: 5,
        errorLargeFile: 'error message %size',
        errorUnsupportedFile: 'error unsupported file',
      }

      const jpgFiles = verifyFiles(
        [
          { file: createMockFile('a.jpg', twoMegabytes, 'image/jpeg') },
          { file: createMockFile('a.jpeg', twoMegabytes, 'image/jpeg') },
          { file: createMockFile('photo', twoMegabytes, 'image/jpeg') },
        ],
        {
          ...context,
          acceptedFileTypes: [{ fileType: 'JPG', fileMaxSize: 1 }],
        }
      )

      expect(jpgFiles.map(({ errorMessage }) => errorMessage)).toEqual([
        'error message 1',
        'error message 1',
        'error message 1',
      ])

      const pdfFiles = verifyFiles(
        [
          {
            file: createMockFile(
              'report.pdf',
              twoMegabytes,
              'application/pdf'
            ),
          },
          {
            file: createMockFile(
              'report',
              twoMegabytes,
              'application/pdf'
            ),
          },
          {
            file: createMockFile(
              'report.',
              twoMegabytes,
              'application/pdf'
            ),
          },
        ],
        {
          ...context,
          acceptedFileTypes: [{ fileType: 'pdf', fileMaxSize: 1 }],
        }
      )

      expect(pdfFiles.map(({ errorMessage }) => errorMessage)).toEqual([
        'error message 1',
        'error message 1',
        'error message 1',
      ])
    })

    it('prefers an exact file type match over the jpg alias', () => {
      const files = verifyFiles(
        [{ file: createMockFile('a.jpeg', 2 * 1048576, 'image/jpeg') }],
        {
          fileMaxSize: 5,
          acceptedFileTypes: [
            { fileType: 'jpg', fileMaxSize: 1 },
            { fileType: 'jpeg', fileMaxSize: 3 },
          ],
          errorLargeFile: 'error message %size',
          errorUnsupportedFile: 'error unsupported file',
        }
      )

      expect(files[0].errorMessage).toBeUndefined()
    })

    it('prefers an exact mime type match over a matching short file type', () => {
      const fiveMegabytes = 5 * 1048576
      const context = {
        fileMaxSize: 99,
        errorLargeFile: 'error message %size',
        errorUnsupportedFile: 'error unsupported file',
      }
      const file = createMockFile(
        'report.pdf',
        fiveMegabytes,
        'application/pdf'
      )

      const shortFirst = verifyFiles([{ file }], {
        ...context,
        acceptedFileTypes: [
          { fileType: 'pdf', fileMaxSize: 1 },
          { fileType: 'application/pdf', fileMaxSize: 10 },
        ],
      })
      const mimeFirst = verifyFiles([{ file }], {
        ...context,
        acceptedFileTypes: [
          { fileType: 'application/pdf', fileMaxSize: 10 },
          { fileType: 'pdf', fileMaxSize: 1 },
        ],
      })

      expect(shortFirst[0].errorMessage).toBeUndefined()
      expect(mimeFirst[0].errorMessage).toBeUndefined()
    })

    it('returns file size error based on fileMaxSize of Upload as a fallback', () => {
      const file1 = createMockFile('fileName1.png', 100000000, 'image/png')

      const fileMaxSize = 1
      const errorLargeFile = 'error message %size'

      const rawFiles = [{ file: file1 }]
      const acceptedFileTypes = [
        {
          fileType: 'png',
        },
      ]

      const files = verifyFiles(rawFiles, {
        fileMaxSize,
        acceptedFileTypes,
        errorLargeFile,
        errorUnsupportedFile: '',
      })

      expect(files[0]).toEqual({
        file: file1,
        errorMessage: `error message ${fileMaxSize}`,
      })
    })

    it('returns no file size error message when disabling fileMaxSize', () => {
      const file1 = createMockFile('fileName1.png', 100000000, 'image/png')

      const fileMaxSize = 10000
      const errorLargeFile = 'error message %size'

      const rawFiles = [{ file: file1 }]
      const acceptedFileTypes = [
        {
          fileType: 'png',
          fileMaxSize: 0,
        },
      ]

      const files = verifyFiles(rawFiles, {
        fileMaxSize,
        acceptedFileTypes,
        errorLargeFile,
        errorUnsupportedFile: '',
      })

      expect(files[0]).toEqual({
        file: file1,
      })
    })

    it('returns no error message when uploading a file of a "acceptedFileType" file extension in lower case', () => {
      const file1 = createMockFile('fileName1.png', 100, 'image/png')

      const rawFiles = [{ file: file1 }]
      const acceptedFileTypesLowerCase = [
        {
          fileType: 'png',
          fileMaxSize: 0,
        },
      ]

      const filesLowerCase = verifyFiles(rawFiles, {
        fileMaxSize: 1000,
        acceptedFileTypes: acceptedFileTypesLowerCase,
        errorUnsupportedFile: 'error 1',
        errorLargeFile: 'error 2',
      })

      expect(filesLowerCase[0]).toEqual({
        file: file1,
      })

      const acceptedFileTypesUpperCase = [
        {
          fileType: 'PNG',
          fileMaxSize: 0,
        },
      ]

      const filesUpperCase = verifyFiles(rawFiles, {
        fileMaxSize: 1000,
        acceptedFileTypes: acceptedFileTypesUpperCase,
        errorUnsupportedFile: 'error 1',
        errorLargeFile: 'error 2',
      })

      expect(filesUpperCase[0]).toEqual({
        file: file1,
      })
    })

    it('returns no error message when uploading a file of a "acceptedFileType" file extension in upper case', () => {
      const file1 = createMockFile('fileName1.PNG', 100, 'image/png')

      const rawFiles = [{ file: file1 }]
      const acceptedFileTypesLowerCase = [
        {
          fileType: 'png',
          fileMaxSize: 0,
        },
      ]

      const filesLowerCase = verifyFiles(rawFiles, {
        fileMaxSize: 1000,
        acceptedFileTypes: acceptedFileTypesLowerCase,
        errorUnsupportedFile: 'error 1',
        errorLargeFile: 'error 2',
      })

      expect(filesLowerCase[0]).toEqual({
        file: file1,
      })

      const acceptedFileTypesUpperCase = [
        {
          fileType: 'PNG',
          fileMaxSize: 0,
        },
      ]

      const filesUpperCase = verifyFiles(rawFiles, {
        fileMaxSize: 1000,
        acceptedFileTypes: acceptedFileTypesUpperCase,
        errorUnsupportedFile: 'error 1',
        errorLargeFile: 'error 2',
      })

      expect(filesUpperCase[0]).toEqual({
        file: file1,
      })
    })
  })
})

describe('getFileTypeFromExtension', () => {
  it('returns the file extension when given', () => {
    const file1 = createMockFile('fileName1.txt', 100, 'text/plain')
    expect(getFileTypeFromExtension(file1)).toBe('txt')

    const file2 = createMockFile('fileName1.test.txt', 100, 'text/plain')
    expect(getFileTypeFromExtension(file2)).toBe('txt')
  })

  it('returns null when file extension is not given', () => {
    const file1 = createMockFile('fileName1', 100, 'text/plain')
    expect(getFileTypeFromExtension(file1)).toBe(null)
  })

  it('returns null when the file name ends with a dot', () => {
    const file1 = createMockFile('report.', 100, 'application/pdf')
    expect(getFileTypeFromExtension(file1)).toBe(null)
  })

  it('returns null when no file is provided', () => {
    expect(getFileTypeFromExtension(undefined)).toBe(null)
  })

  it('returns null when file does not have a name', () => {
    const file1 = createMockFile(undefined, 100, 'text/plain')
    expect(getFileTypeFromExtension(file1)).toBe(null)
  })
})
