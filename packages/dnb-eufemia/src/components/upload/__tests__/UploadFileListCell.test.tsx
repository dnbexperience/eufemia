import type { UploadFileListCellProps } from '../UploadFileListCell'
import UploadFileListCell from '../UploadFileListCell'
import { createMockFile } from './testHelpers'
import { act, fireEvent, render, screen } from '@testing-library/react'
import { renderToString } from 'react-dom/server'
import { hydrateRoot } from 'react-dom/client'

global.URL.createObjectURL = vi.fn(() => 'url')
global.URL.revokeObjectURL = vi.fn()

const defaultProps: UploadFileListCellProps = {
  id: 'unique',
  deleteButtonText: 'delete',
  onDelete: vi.fn(),
  uploadFile: { file: createMockFile('file.png', 100, 'image/png') },
  loadingText: 'loading',
}

describe('UploadFileListCell', () => {
  it('renders the component', () => {
    render(<UploadFileListCell {...defaultProps} />)

    expect(
      document.querySelector('.dnb-upload__file-cell')
    ).toBeInTheDocument()
  })

  it('renders the error styling', () => {
    render(
      <UploadFileListCell
        {...defaultProps}
        uploadFile={{
          file: createMockFile('file.png', 100, 'image/png'),
          errorMessage: 'error message',
        }}
      />
    )

    const element = document.querySelector('.dnb-upload__file-cell')

    expect(element.className).toMatch('dnb-upload__file-cell--warning')
  })

  it('supports special file extensions', async () => {
    render(
      <UploadFileListCell
        {...defaultProps}
        uploadFile={{ file: createMockFile('file.dat', 100, 'dat') }}
      />
    )

    const element = document.querySelector(
      '.dnb-upload__file-cell__text-container a'
    )

    expect(element.textContent).toMatch('file.dat')
  })

  it('renders the no error styling', () => {
    render(
      <UploadFileListCell
        {...defaultProps}
        uploadFile={{ file: createMockFile('file.png', 100, 'image/png') }}
      />
    )

    const element = document.querySelector('.dnb-upload__file-cell')

    expect(element.className).not.toMatch('dnb-upload__file-cell--error')
    expect(element.className).toMatch('dnb-upload__file-cell')
  })

  it('renders the form errorMessage warning', () => {
    const errorMessage = 'error message'

    render(
      <UploadFileListCell
        {...defaultProps}
        uploadFile={{
          file: createMockFile('file.png', 100, 'image/png'),
          errorMessage: errorMessage,
        }}
      />
    )

    expect(screen.queryByText(errorMessage)).toBeInTheDocument()
  })

  describe('Icons', () => {
    it('renders the exclamation icon', () => {
      render(
        <UploadFileListCell
          {...defaultProps}
          uploadFile={{
            file: createMockFile('file.png', 100, 'image/png'),
            errorMessage: 'error message',
          }}
        />
      )

      expect(
        screen.queryByTestId('exclamation medium icon')
      ).toBeInTheDocument()
    })

    it('renders the pdf icon', () => {
      render(
        <UploadFileListCell
          {...defaultProps}
          uploadFile={{
            file: createMockFile('file.pdf', 100, 'application/pdf'),
          }}
        />
      )

      expect(
        screen.queryByTestId('file pdf medium icon')
      ).toBeInTheDocument()
    })

    it('renders the xls icon', () => {
      render(
        <UploadFileListCell
          {...defaultProps}
          uploadFile={{
            file: createMockFile('file.xls', 100, 'application/xls'),
          }}
        />
      )

      expect(
        screen.queryByTestId('file xls medium icon')
      ).toBeInTheDocument()
    })

    it('renders the ppt icon', () => {
      render(
        <UploadFileListCell
          {...defaultProps}
          uploadFile={{
            file: createMockFile('file.ppt', 100, 'application/ppt'),
          }}
        />
      )

      expect(
        screen.queryByTestId('file ppt medium icon')
      ).toBeInTheDocument()
    })

    it('renders the csv icon', () => {
      render(
        <UploadFileListCell
          {...defaultProps}
          uploadFile={{
            file: createMockFile('file.csv', 100, 'image/csv'),
          }}
        />
      )

      expect(
        screen.queryByTestId('file csv medium icon')
      ).toBeInTheDocument()
    })

    it('renders the txt icon', () => {
      render(
        <UploadFileListCell
          {...defaultProps}
          uploadFile={{
            file: createMockFile('file.txt', 100, 'text/txt'),
          }}
        />
      )

      expect(
        screen.queryByTestId('file txt medium icon')
      ).toBeInTheDocument()
    })

    it('renders the xml icon', () => {
      render(
        <UploadFileListCell
          {...defaultProps}
          uploadFile={{
            file: createMockFile('file.xml', 100, 'application/xml'),
          }}
        />
      )

      expect(
        screen.queryByTestId('file xml medium icon')
      ).toBeInTheDocument()
    })

    it('renders the file icon as default', () => {
      render(
        <UploadFileListCell
          {...defaultProps}
          uploadFile={{
            file: createMockFile('file.custom', 100, 'application/custom'),
          }}
        />
      )

      expect(screen.queryByTestId('file medium icon')).toBeInTheDocument()
    })
  })

  it('renders a span when file size is 0', () => {
    const fileName = 'file.png'

    render(
      <UploadFileListCell
        {...defaultProps}
        uploadFile={{ file: createMockFile(fileName, 0, 'image/png') }}
      />
    )
    expect(screen.queryByText(fileName).tagName).toBe('SPAN')
    expect(screen.queryByText(fileName)).toHaveClass('dnb-span')
  })

  it('renders a span when file size is not given', () => {
    const fileName = 'file.png'

    render(
      <UploadFileListCell
        {...defaultProps}
        uploadFile={{
          file: createMockFile(fileName, undefined, 'image/png'),
        }}
      />
    )
    expect(screen.queryByText(fileName).tagName).toBe('SPAN')
    expect(screen.queryByText(fileName)).toHaveClass('dnb-span')
  })

  it('renders a button when file size is invalid, but onClick is given', () => {
    const fileName = 'file.png'

    render(
      <UploadFileListCell
        {...defaultProps}
        uploadFile={{
          file: createMockFile(fileName, undefined, 'image/png'),
        }}
        onClick={vi.fn()}
      />
    )

    expect(screen.queryByText(fileName).parentElement.tagName).toBe(
      'BUTTON'
    )
  })

  describe('File Anchor', () => {
    it('renders the anchor', () => {
      const fileName = 'file.png'

      render(
        <UploadFileListCell
          {...defaultProps}
          uploadFile={{ file: createMockFile(fileName, 100, 'image/png') }}
        />
      )
      expect(screen.queryByText(fileName).tagName).toBe('A')
    })

    it('renders the anchor href', () => {
      const fileName = 'file.png'
      const mockUrl = 'mock-url'

      const originalCreateObjectURL = global.URL.createObjectURL
      global.URL.createObjectURL = vi.fn().mockReturnValueOnce(mockUrl)

      render(
        <UploadFileListCell
          {...defaultProps}
          uploadFile={{
            file: createMockFile(fileName, 100, 'image/png'),
          }}
        />
      )
      const anchorElement = screen.queryByText(
        fileName
      ) as HTMLAnchorElement
      expect(anchorElement.href).toMatch(mockUrl)

      global.URL.createObjectURL = originalCreateObjectURL
    })

    it('creates one object URL per file and revokes it on unmount', () => {
      const createObjectURL = vi.mocked(global.URL.createObjectURL)
      const revokeObjectURL = vi.mocked(global.URL.revokeObjectURL)
      createObjectURL.mockClear()
      revokeObjectURL.mockClear()

      const uploadFile = {
        file: createMockFile('file.png', 100, 'image/png'),
      }
      const { rerender, unmount } = render(
        <UploadFileListCell {...defaultProps} uploadFile={uploadFile} />
      )
      rerender(
        <UploadFileListCell {...defaultProps} uploadFile={uploadFile} />
      )

      expect(createObjectURL).toHaveBeenCalledTimes(1)
      expect(revokeObjectURL).not.toHaveBeenCalled()

      unmount()

      expect(revokeObjectURL).toHaveBeenCalledTimes(1)
      expect(revokeObjectURL).toHaveBeenCalledWith('url')
    })

    it('hydrates server-rendered HTML without a mismatch', () => {
      let count = 0
      const originalCreateObjectURL = global.URL.createObjectURL
      global.URL.createObjectURL = vi.fn(() => `blob:url-${++count}`)

      const element = <UploadFileListCell {...defaultProps} />
      const container = document.createElement('div')
      container.innerHTML = renderToString(element)

      const recoverableErrors = []
      const consoleError = vi
        .spyOn(console, 'error')
        .mockImplementation(() => undefined)

      let root: ReturnType<typeof hydrateRoot>
      act(() => {
        root = hydrateRoot(container, element, {
          onRecoverableError: (error) => recoverableErrors.push(error),
        })
      })

      expect(recoverableErrors).toEqual([])
      expect(consoleError).not.toHaveBeenCalled()
      expect(container.querySelector('a').getAttribute('href')).toBe(
        'blob:url-1'
      )

      act(() => root.unmount())
      consoleError.mockRestore()
      global.URL.createObjectURL = originalCreateObjectURL
    })

    it('renders the download attribute', () => {
      render(
        <UploadFileListCell
          {...defaultProps}
          download={true}
          uploadFile={{
            file: createMockFile('file.png', 100, 'image/png'),
            errorMessage: 'error message',
          }}
        />
      )

      const element = document.querySelector('.dnb-upload__file-cell a')

      expect(element).toHaveAttribute('download', 'file.png')
    })

    it.each(['text/html', 'image/svg+xml', ''])(
      'downloads a file of type "%s" instead of opening it',
      (type) => {
        const createObjectURL = vi.mocked(global.URL.createObjectURL)
        createObjectURL.mockClear()

        render(
          <UploadFileListCell
            {...defaultProps}
            uploadFile={{ file: createMockFile('file.html', 100, type) }}
          />
        )

        const blob = createObjectURL.mock.calls[0][0] as Blob
        expect(blob.type).toBe('application/octet-stream')
        expect(
          document.querySelector('.dnb-upload__file-cell a')
        ).toHaveAttribute('download', 'file.html')
      }
    )

    it('renders without the error style', () => {
      const fileName = 'file.png'

      render(
        <UploadFileListCell
          {...defaultProps}
          uploadFile={{
            file: createMockFile(fileName, 100, 'image/png'),
          }}
        />
      )

      const anchorElement = screen.queryByText(fileName)

      expect(anchorElement.className).not.toMatch(
        'dnb-upload__file-cell--error'
      )
    })

    it('executes onClick event when button is clicked', () => {
      const onClick = vi.fn()

      render(
        <UploadFileListCell
          {...defaultProps}
          uploadFile={{
            file: createMockFile('file.png', 100, 'image/png'),
          }}
          onClick={onClick}
        />
      )
      const element = document.querySelector(
        '.dnb-upload__file-cell button'
      )

      fireEvent.click(element)

      expect(onClick).toHaveBeenCalledTimes(1)
    })
  })

  describe('Delete Button', () => {
    it('renders the delete button', () => {
      render(<UploadFileListCell {...defaultProps} />)

      const element = document.querySelector('button')

      expect(element).toBeInTheDocument()
    })

    it('renders the delete button text', () => {
      const deleteButtonText = 'delete'

      render(
        <UploadFileListCell
          deleteButtonText={deleteButtonText}
          {...defaultProps}
        />
      )

      const element = document.querySelector('button')

      expect(element.textContent).toMatch(deleteButtonText)
    })

    it('renders button as tertiary', () => {
      render(<UploadFileListCell {...defaultProps} />)

      const element = document.querySelector('button')

      expect(element.className).toMatch('dnb-button--tertiary')
    })

    it('renders the file cell loading state', () => {
      render(
        <UploadFileListCell
          {...defaultProps}
          uploadFile={{
            file: createMockFile('file.png', 100, 'image/png'),
            isLoading: true,
          }}
        />
      )

      expect(
        document.querySelector('.dnb-progress-indicator')
      ).toBeInTheDocument()
    })

    it('keeps inline loading text content together in one element', () => {
      render(
        <UploadFileListCell
          {...defaultProps}
          loadingText={
            <>
              Uploading <strong>file.png</strong> to the{' '}
              <a href="/">archive</a>.
            </>
          }
          uploadFile={{
            file: createMockFile('file.png', 100, 'image/png'),
            isLoading: true,
          }}
        />
      )

      const container = document.querySelector(
        '.dnb-upload__file-cell__text-container--loading'
      )

      expect(container.childNodes).toHaveLength(1)
      expect(container.textContent).toBe(
        'Uploading file.png to the archive.'
      )
    })

    it('executes onDelete event when delete button is clicked', () => {
      const onDelete = vi.fn()

      render(
        <UploadFileListCell
          {...defaultProps}
          uploadFile={{
            file: createMockFile('file.png', 100, 'image/png'),
          }}
          onDelete={onDelete}
        />
      )
      const element = document.querySelector('button')

      fireEvent.click(element)

      expect(onDelete).toHaveBeenCalledTimes(1)
    })

    it('renders the delete button as disabled when loading state', () => {
      render(
        <UploadFileListCell
          {...defaultProps}
          uploadFile={{
            file: createMockFile('file.png', 100, 'image/png'),
            isLoading: true,
          }}
        />
      )
      const element = document.querySelector('button')

      expect(element).toBeDisabled()
    })

    it('does not render the loading state when not loading', () => {
      render(
        <UploadFileListCell
          {...defaultProps}
          uploadFile={{
            file: createMockFile('file.png', 100, 'image/png'),
            isLoading: false,
          }}
        />
      )

      expect(
        document.querySelector('.dnb-progress-indicator')
      ).not.toBeInTheDocument()
    })

    it('should set focus when clicking the delete button', () => {
      const MockComponent = () => {
        return (
          <div className="dnb-upload">
            <UploadFileListCell
              {...defaultProps}
              uploadFile={{
                file: createMockFile('file.png', 100, 'image/png'),
              }}
            />
            <button className="dnb-upload__file-input-button">
              Mock button
            </button>
          </div>
        )
      }
      const { rerender } = render(<MockComponent />)

      const removeButton = document.querySelector('button')
      const uploadButton = document.querySelector(
        '.dnb-upload__file-input-button'
      )

      expect(document.body).toHaveFocus()

      fireEvent.click(removeButton)
      expect(uploadButton).toHaveFocus()

      const focus = vi.fn()
      vi.spyOn(HTMLElement.prototype, 'focus').mockImplementationOnce(
        focus
      )

      rerender(<MockComponent />)

      fireEvent.click(removeButton)
      expect(focus).toHaveBeenCalledTimes(1)
      expect(focus).toHaveBeenCalledWith({ preventScroll: true })
    })
  })

  describe('Link behavior', () => {
    it('should remove href when removeLink is true', () => {
      const fileName = 'no-href-file.png'

      render(
        <UploadFileListCell
          {...defaultProps}
          uploadFile={{
            file: createMockFile(fileName, 100, 'image/png'),
            removeLink: true,
          }}
        />
      )

      const fileLink = screen.queryByText(fileName)
      expect(fileLink.tagName).toBe('SPAN')
      expect(fileLink).not.toHaveAttribute('href')
    })

    it('should enable href when removeLink is false', () => {
      const fileName = 'with-href-file.png'

      render(
        <UploadFileListCell
          {...defaultProps}
          uploadFile={{
            file: createMockFile(fileName, 100, 'image/png'),
            removeLink: false,
          }}
        />
      )

      const fileLink = screen.queryByText(fileName)
      expect(fileLink.tagName).toBe('A')
      expect(fileLink).toHaveAttribute('href', 'url')
    })

    it('should remove download attribute when removeLink is true', () => {
      const fileName = 'no-download-file.png'

      render(
        <UploadFileListCell
          {...defaultProps}
          download={true}
          uploadFile={{
            file: createMockFile(fileName, 100, 'image/png'),
            removeLink: true,
          }}
        />
      )

      const fileLink = screen.queryByText(fileName)
      expect(fileLink.tagName).toBe('SPAN')
      expect(fileLink).not.toHaveAttribute('download')
    })

    it('should enable download attribute when removeLink is false', () => {
      const fileName = 'with-download-file.png'

      render(
        <UploadFileListCell
          {...defaultProps}
          download={true}
          uploadFile={{
            file: createMockFile(fileName, 100, 'image/png'),
            removeLink: false,
          }}
        />
      )

      const fileLink = screen.queryByText(fileName)
      expect(fileLink.tagName).toBe('A')
      expect(fileLink).toHaveAttribute('download')
    })

    it('should remove onClick when removeLink is true', () => {
      const fileName = 'no-click-file.png'
      const onClickMock = vi.fn()

      render(
        <UploadFileListCell
          {...defaultProps}
          onClick={onClickMock}
          uploadFile={{
            file: createMockFile(fileName, 100, 'image/png'),
            removeLink: true,
          }}
        />
      )

      const fileLink = screen.queryByText(fileName)
      expect(fileLink.tagName).toBe('SPAN')

      fireEvent.click(fileLink)
      expect(onClickMock).not.toHaveBeenCalled()
    })

    it('should enable onClick when removeLink is false', () => {
      const fileName = 'with-click-file.png'
      const onClickMock = vi.fn()

      render(
        <UploadFileListCell
          {...defaultProps}
          onClick={onClickMock}
          uploadFile={{
            file: createMockFile(fileName, 100, 'image/png'),
            removeLink: false,
          }}
        />
      )

      const fileLink = screen.queryByText(fileName)
      fireEvent.click(fileLink)
      expect(onClickMock).toHaveBeenCalledTimes(1)
    })

    it('should enable onClick by default when removeLink is not set', () => {
      const fileName = 'default-click-file.png'
      const onClickMock = vi.fn()

      render(
        <UploadFileListCell
          {...defaultProps}
          onClick={onClickMock}
          uploadFile={{
            file: createMockFile(fileName, 100, 'image/png'),
          }}
        />
      )

      const fileLink = screen.queryByText(fileName)
      fireEvent.click(fileLink)
      expect(onClickMock).toHaveBeenCalledTimes(1)
    })

    it('should render link with all attributes when removeLink is not set', () => {
      const fileName = 'default-file.png'

      render(
        <UploadFileListCell
          {...defaultProps}
          download={true}
          uploadFile={{
            file: createMockFile(fileName, 100, 'image/png'),
          }}
        />
      )

      const fileLink = screen.queryByText(fileName)
      expect(fileLink.tagName).toBe('A')
      expect(fileLink).toHaveAttribute('href', 'url')
      expect(fileLink).toHaveAttribute('download')
    })
  })
})
