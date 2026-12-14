import {
  act,
  screen,
  render,
  fireEvent,
  waitFor,
} from '@testing-library/react'
import { renderToString } from 'react-dom/server'
import { hydrateRoot } from 'react-dom/client'
import { Value, Form, DataContext, Field } from '../../..'
import { createMockFile } from '../../../../../components/upload/__tests__/testHelpers'
import { wait } from '../../../../../core/test-utils/testSetup'
import { Provider } from '../../../../../shared'

global.URL.createObjectURL = vi.fn(() => 'url')
global.URL.revokeObjectURL = vi.fn()

const files = [
  {
    file: createMockFile('foo.png', 1000000, 'image/png'),
    exists: false,
    id: '1',
  },
  {
    file: createMockFile('bar.png', 2000000, 'image/png'),
    exists: false,
    id: '2',
  },
  {
    file: createMockFile('baz.png', 3000000, 'image/png'),
    exists: false,
    id: '3',
  },
]

describe('Value.Upload', () => {
  const getValueText = (element: Element) => {
    // Since dnb-tooltip__sr-description no longer exists, just return the raw text
    // Tooltip content is only in the DOM when active, so it won't interfere with value text
    return element?.textContent?.trim() ?? ''
  }

  it('renders file values', () => {
    render(<Value.Upload value={files} />)

    const valueElement = document.querySelector(
      '.dnb-forms-value-upload .dnb-forms-value-block__content'
    )
    expect(getValueText(valueElement)).toBe('foo.png, bar.png og baz.png')
  })

  it('does not render empty array of file values', () => {
    render(<Value.Upload value={[]} />)

    expect(
      document.querySelector('.dnb-forms-value-upload')
    ).not.toBeInTheDocument()
  })

  it('renders when value is empty but showEmpty is true', () => {
    render(<Value.Upload value={[]} showEmpty />)

    expect(
      document.querySelector('.dnb-forms-value-upload')
    ).toHaveTextContent('')
    expect(
      document.querySelector('.dnb-forms-value-block__content')
    ).not.toBeInTheDocument()
  })

  it('renders array of falsy values', () => {
    render(<Value.Upload value={[null, undefined]} />)

    expect(
      document.querySelector(
        '.dnb-forms-value-upload .dnb-forms-value-block__content'
      )
    ).toHaveTextContent('')
  })

  it('should recreate files from session storage', async () => {
    const file = createMockFile('fileName.png', 100, 'image/png')

    const { unmount } = render(
      <Form.Handler sessionStorageId="session-storage-id">
        <Field.Upload path="/myFiles" />
        <Value.Upload path="/myFiles" />
      </Form.Handler>
    )

    expect(
      document.querySelector('.dnb-forms-value-upload')
    ).not.toBeInTheDocument()

    const element = document.querySelector('.dnb-upload')

    fireEvent.drop(element, {
      dataTransfer: {
        files: [file],
      },
    })

    await waitFor(() => {
      expect(
        document.querySelector(
          '.dnb-forms-value-upload .dnb-forms-value-block__content'
        )
      ).toHaveTextContent('fileName.png')
    })

    let dataContext = null

    // Don't rerender, but render again to make sure the files are not set
    unmount()
    render(
      <Form.Handler sessionStorageId="session-storage-id">
        <Value.Upload path="/myFiles" />
        <DataContext.Consumer>
          {(context) => {
            dataContext = context
            return null
          }}
        </DataContext.Consumer>
      </Form.Handler>
    )

    expect(dataContext.internalDataRef.current.myFiles).toEqual([
      {
        exists: false,
        file: new File([], 'fileName.png'),
        id: expect.any(String),
        name: 'fileName.png',
      },
    ])
    expect(
      document.querySelector(
        '.dnb-forms-value-upload .dnb-forms-value-block__content'
      )
    ).toHaveTextContent('fileName.png')
  })

  it('renders custom format', () => {
    render(
      <Value.Upload
        value={files}
        format={{ style: 'short', type: 'disjunction' }}
      />
    )

    const formattedValueElement = document.querySelector(
      '.dnb-forms-value-upload .dnb-forms-value-block__content'
    )
    expect(getValueText(formattedValueElement)).toBe(
      'foo.png, bar.png eller baz.png'
    )
  })

  it('should render different variants', () => {
    const { rerender } = render(
      <Value.Upload variant="ol" value={files} />
    )

    const valueBlock = document.querySelector(
      '.dnb-forms-value-upload .dnb-forms-value-block__content'
    )

    const ol = valueBlock.querySelector('.dnb-ol') as HTMLOListElement

    expect(ol).toBeInTheDocument()
    expect(ol.children.length).toBe(3)

    rerender(<Value.Upload variant="ul" value={files} />)

    const ul = valueBlock.querySelector('.dnb-ul') as HTMLUListElement

    expect(ol).not.toBeInTheDocument()
    expect(ul).toBeInTheDocument()
    expect(ul.children.length).toBe(3)

    rerender(<Value.Upload variant="text" value={files} />)

    expect(ol).not.toBeInTheDocument()
    expect(ul).not.toBeInTheDocument()
    expect(getValueText(valueBlock)).toBe('foo.png, bar.png og baz.png')
  })

  it('should render different `listTypes`', () => {
    const { rerender } = render(
      <Value.Upload variant="ol" listType="a" value={files} />
    )

    const valueBlock = document.querySelector(
      '.dnb-forms-value-upload .dnb-forms-value-block__content'
    )

    const list = (type: 'ol' | 'ul') =>
      valueBlock.querySelector(`.dnb-${type}`)

    expect(list('ol')).toHaveAttribute('type', 'a')

    rerender(<Value.Upload variant="ol" listType="A" value={files} />)
    expect(list('ol')).toHaveAttribute('type', 'A')

    rerender(<Value.Upload variant="ol" listType="i" value={files} />)
    expect(list('ol')).toHaveAttribute('type', 'i')

    rerender(<Value.Upload variant="ol" listType="I" value={files} />)
    expect(list('ol')).toHaveAttribute('type', 'I')

    rerender(<Value.Upload variant="ul" listType="circle" value={files} />)
    expect(list('ul')).toHaveAttribute('type', 'circle')

    rerender(<Value.Upload variant="ul" listType="disc" value={files} />)
    expect(list('ul')).toHaveAttribute('type', 'disc')

    rerender(<Value.Upload variant="ul" listType="square" value={files} />)
    expect(list('ul')).toHaveAttribute('type', 'square')
  })

  it('renders label when showEmpty is true', () => {
    render(<Value.Upload showEmpty label="My label" />)
    expect(document.querySelector('.dnb-form-label')).toHaveTextContent(
      'My label'
    )
  })

  it('renders value and label', () => {
    render(<Value.Upload label="My selections" value={files} />)
    const valueElementWithLabel = document.querySelector(
      '.dnb-forms-value-upload .dnb-forms-value-block__content'
    )
    expect(getValueText(valueElementWithLabel)).toBe(
      'foo.png, bar.png og baz.png'
    )

    expect(document.querySelector('.dnb-form-label')).toHaveTextContent(
      'My selections'
    )
  })

  it('renders custom label', () => {
    render(<Value.Upload label="Custom label" showEmpty />)
    expect(document.querySelector('.dnb-form-label')).toHaveTextContent(
      'Custom label'
    )
  })

  it('renders placeholder', () => {
    render(<Value.Upload placeholder="Please select a value" />)
    expect(screen.getByText('Please select a value')).toBeInTheDocument()
  })

  it('renders value from path', () => {
    render(
      <Form.Handler data={{ myPath: files }}>
        <Value.Upload path="/myPath" />
      </Form.Handler>
    )

    const valueFromPath = document.querySelector(
      '.dnb-forms-value-upload .dnb-forms-value-block__content'
    )
    expect(getValueText(valueFromPath)).toBe('foo.png, bar.png og baz.png')
  })

  it('formats value in different locale', () => {
    render(
      <Form.Handler locale="en-GB" data={{ myPath: files }}>
        <Value.Upload path="/myPath" />
      </Form.Handler>
    )

    const englishValueElement = document.querySelector(
      '.dnb-forms-value-upload .dnb-forms-value-block__content'
    )
    expect(getValueText(englishValueElement)).toBe(
      'foo.png, bar.png and baz.png'
    )
  })

  it('formats value with the locale property', () => {
    render(<Value.Upload value={files} locale="en-GB" />)

    const valueElement = document.querySelector(
      '.dnb-forms-value-upload .dnb-forms-value-block__content'
    )
    expect(getValueText(valueElement)).toBe('foo.png, bar.png and baz.png')
  })

  describe('Icons', () => {
    it('renders the pdf icon', () => {
      render(
        <Value.Upload
          value={[
            {
              file: createMockFile('file.pdf', 100, 'application/pdf'),
              exists: false,
              id: '1',
            },
          ]}
        />
      )

      expect(
        screen.queryByTestId('file pdf medium icon')
      ).toBeInTheDocument()
    })

    it('renders the xls icon', () => {
      render(
        <Value.Upload
          value={[
            {
              file: createMockFile('file.xls', 100, 'application/xls'),
              exists: false,
              id: '1',
            },
          ]}
        />
      )

      expect(
        screen.queryByTestId('file xls medium icon')
      ).toBeInTheDocument()
    })

    it('renders the ppt icon', () => {
      render(
        <Value.Upload
          value={[
            {
              file: createMockFile('file.ppt', 100, 'application/ppt'),
              exists: false,
              id: '1',
            },
          ]}
        />
      )

      expect(
        screen.queryByTestId('file ppt medium icon')
      ).toBeInTheDocument()
    })

    it('renders the csv icon', () => {
      render(
        <Value.Upload
          value={[
            {
              file: createMockFile('file.csv', 100, 'application/csv'),
              exists: false,
              id: '1',
            },
          ]}
        />
      )

      expect(
        screen.queryByTestId('file csv medium icon')
      ).toBeInTheDocument()
    })

    it('renders the txt icon', () => {
      render(
        <Value.Upload
          value={[
            {
              file: createMockFile('file.txt', 100, 'text/txt'),
              exists: false,
              id: '1',
            },
          ]}
        />
      )

      expect(
        screen.queryByTestId('file txt medium icon')
      ).toBeInTheDocument()
    })

    it('renders the xml icon', () => {
      render(
        <Value.Upload
          value={[
            {
              file: createMockFile('file.xml', 100, 'application/xml'),
              exists: false,
              id: '1',
            },
          ]}
        />
      )

      expect(
        screen.queryByTestId('file xml medium icon')
      ).toBeInTheDocument()
    })

    it('renders the file icon as default', () => {
      render(
        <Value.Upload
          value={[
            {
              file: createMockFile(
                'file.custom',
                100,
                'application/custom'
              ),
              exists: false,
              id: '1',
            },
          ]}
        />
      )

      expect(screen.queryByTestId('file medium icon')).toBeInTheDocument()
    })
  })

  it('renders a span when file size is 0', () => {
    const fileName = 'file.png'

    render(
      <Value.Upload
        value={[
          {
            file: createMockFile(fileName, 0, 'image/png'),
            exists: false,
            id: '1',
          },
        ]}
      />
    )
    expect(screen.queryByText(fileName).tagName).toBe('SPAN')
    expect(screen.queryByText(fileName)).toHaveClass('dnb-span')
  })

  describe('File Anchor', () => {
    it('renders the anchor', () => {
      const fileName = 'file.png'

      render(
        <Value.Upload
          value={[
            {
              file: createMockFile(fileName, 100, 'image/png'),
              exists: false,
              id: '1',
            },
          ]}
        />
      )
      expect(screen.queryByText(fileName).tagName).toBe('A')
    })

    it('executes onFileClick event when button is clicked', () => {
      const fileName = 'file.png'
      const onFileClick = vi.fn()

      render(
        <Value.Upload
          onFileClick={onFileClick}
          value={[
            {
              file: createMockFile(fileName, 100, 'image/png'),
              exists: false,
              id: '1',
            },
          ]}
        />
      )

      const buttonElement = document.querySelector('.dnb-button')

      fireEvent.click(buttonElement)

      expect(onFileClick).toHaveBeenCalledTimes(1)
    })

    it('should display spinner when async onFileClick event', async () => {
      const onFileClick = vi.fn(async () => {
        await wait(1)
      })

      render(
        <Value.Upload
          onFileClick={onFileClick}
          value={[
            {
              file: createMockFile('fileName', 100, 'image/png'),
              exists: false,
              id: '1',
            },
          ]}
        />
      )

      const buttonElement = document.querySelector('.dnb-button')

      await waitFor(() => {
        fireEvent.click(buttonElement)
        expect(
          document.querySelector('.dnb-progress-indicator')
        ).toBeInTheDocument()
      })
    })

    it('should display spinner when file is loading', async () => {
      render(
        <Value.Upload
          value={[
            {
              file: createMockFile('fileName', 100, 'image/png'),
              exists: false,
              id: '1',
              isLoading: true,
            },
          ]}
        />
      )

      expect(
        document.querySelector('.dnb-progress-indicator')
      ).toBeInTheDocument()
    })

    it('renders the anchor href', () => {
      const fileName = 'file.png'
      const mockUrl = 'mock-url'

      const originalCreateObjectURL = global.URL.createObjectURL
      global.URL.createObjectURL = vi.fn().mockReturnValueOnce(mockUrl)

      render(
        <Value.Upload
          value={[
            {
              file: createMockFile(fileName, 100, 'image/png'),
              exists: false,
              id: '1',
            },
          ]}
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

      const { rerender, unmount } = render(
        <Value.Upload value={files} variant="ul" />
      )
      rerender(<Value.Upload value={files} variant="ul" download />)

      expect(createObjectURL).toHaveBeenCalledTimes(3)
      expect(revokeObjectURL).not.toHaveBeenCalled()

      unmount()

      expect(revokeObjectURL).toHaveBeenCalledTimes(3)
    })

    it('hydrates server-rendered HTML without a mismatch', () => {
      let count = 0
      const originalCreateObjectURL = global.URL.createObjectURL
      global.URL.createObjectURL = vi.fn(() => `blob:url-${++count}`)

      const element = <Value.Upload value={files.slice(0, 1)} />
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
        <Value.Upload
          download
          value={[
            {
              file: createMockFile('file.png', 100, 'image/png'),
              exists: false,
              id: '1',
            },
          ]}
        />
      )

      const element = document.querySelector('a')

      expect(element).toHaveAttribute('download', 'file.png')
    })

    it('downloads an HTML file instead of opening it', () => {
      render(
        <Value.Upload
          value={[
            {
              file: createMockFile('file.html', 100, 'text/html'),
              exists: false,
              id: '1',
            },
          ]}
        />
      )

      expect(document.querySelector('a')).toHaveAttribute(
        'download',
        'file.html'
      )
    })

    it('uses the file name, not the size, as the download name', () => {
      render(
        <Value.Upload
          download
          displaySize
          value={[
            {
              file: createMockFile('file.png', 100, 'image/png'),
              exists: false,
              id: '1',
            },
          ]}
        />
      )

      expect(document.querySelector('a')).toHaveAttribute(
        'download',
        'file.png'
      )
    })

    it('renders the file size', () => {
      const fileName = 'file.png'

      render(
        <Value.Upload
          displaySize
          value={[
            {
              file: createMockFile(fileName, 1000000, 'image/png'),
              exists: false,
              id: '1',
            },
          ]}
        />
      )

      expect(screen.queryByText(`${fileName} (1 MB)`)).toBeInTheDocument()
    })

    it('renders the file size of small and empty files', () => {
      render(
        <Value.Upload
          displaySize
          value={[
            {
              file: createMockFile('small.png', 400 * 1024, 'image/png'),
              exists: false,
              id: '1',
            },
            {
              file: createMockFile('tiny.png', 100, 'image/png'),
              exists: false,
              id: '2',
            },
            {
              file: new File([], 'empty.png', { type: 'image/png' }),
              exists: false,
              id: '3',
            },
          ]}
        />
      )

      const texts = Array.from(
        document.querySelectorAll('.dnb-forms-value-upload__item')
      ).map((element) => element.textContent)

      expect(texts).toEqual([
        'small.png (0,4 MB)',
        'tiny.png (0,1 MB)',
        'empty.png',
      ])
    })

    it('formats the file size with the given locale', () => {
      render(
        <Value.Upload
          displaySize
          locale="en-GB"
          value={[
            {
              file: createMockFile('small.png', 400 * 1024, 'image/png'),
              exists: false,
              id: '1',
            },
          ]}
        />
      )

      expect(document.querySelector('a')).toHaveTextContent(
        'small.png (0.4 MB)'
      )
    })

    it('formats the file size with the Provider locale', () => {
      render(
        <Provider locale="en-GB">
          <Value.Upload
            displaySize
            value={[
              {
                file: createMockFile('small.png', 400 * 1024, 'image/png'),
                exists: false,
                id: '1',
              },
            ]}
          />
        </Provider>
      )

      expect(document.querySelector('a')).toHaveTextContent(
        'small.png (0.4 MB)'
      )
    })
  })
})
