import { fireEvent, render, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import AccordionPreview from '../../../docs/web/components/accordion/Preview'
import ButtonPreview from '../../../docs/web/components/button/Preview'
import CardPreview from '../../../docs/web/components/card/Preview'
import CheckboxPreview from '../../../docs/web/components/checkbox/Preview'
import CountryFlagPreview from '../../../docs/web/components/country-flag/Preview'
import FormLabelPreview from '../../../docs/web/components/form-label/Preview'
import FormStatusPreview from '../../../docs/web/components/form-status/Preview'
import GlobalErrorPreview from '../../../docs/web/components/global-error/Preview'
import ListFormatPreview from '../../../docs/web/components/list-format/Preview'
import MenuPreview from '../../../docs/web/components/menu/Preview'
import ModalPreview from '../../../docs/web/components/modal/Preview'
import RadioPreview from '../../../docs/web/components/radio/Preview'
import ScrollViewPreview from '../../../docs/web/components/scroll-view/Preview'
import SectionPreview from '../../../docs/web/components/section/Preview'
import TabsPreview from '../../../docs/web/components/tabs/Preview'
import TextareaPreview from '../../../docs/web/components/textarea/Preview'
import TooltipPreview from '../../../docs/web/components/tooltip/Preview'
import ComponentPreview from '../ComponentPreview'

vi.mock('../../tags/CodeBlock.module.scss', () => ({
  previewCodeStyle: '',
  codeBlockStyle: '',
  copyButtonStyle: '',
  exampleBoxStyle: '',
  liveCodeEditorStyle: '',
  previewCanvasStyle: '',
  previewContainerStyle: '',
  previewLayoutStyle: '',
  showFocusModePaddingStyle: '',
  toolbarStyle: '',
}))
vi.mock('../ComponentPreview.module.scss', () => ({ default: {} }))

beforeEach(() => vi.stubGlobal('IS_TEST', false))
afterEach(() => vi.unstubAllGlobals())

it('shows only the first property by default and reveals the rest on demand', async () => {
  const user = userEvent.setup()
  render(
    <ComponentPreview
      component="Example"
      initialValues={{
        label: '',
        title: '',
        placeholder: '',
        disabled: false,
      }}
      properties={{}}
    >
      {(values) => <input aria-label={values.label} {...values} />}
    </ComponentPreview>
  )

  const properties = within(document.querySelector('fieldset'))
  expect(properties.getAllByRole('textbox')).toEqual([
    properties.getByRole('textbox', { name: 'Label' }),
  ])
  expect(
    properties.queryByRole('checkbox', { name: 'Disabled' })
  ).toBeNull()
  await user.click(
    properties.getByRole('button', { name: 'More properties' })
  )
  expect(properties.getByRole('textbox', { name: 'Title' })).toBeTruthy()
  expect(
    properties.getByRole('textbox', { name: 'Placeholder' })
  ).toBeTruthy()
  expect(
    properties.getByRole('checkbox', { name: 'Disabled' })
  ).toBeTruthy()
})

it('keeps the button, code and property controls in sync through reset', async () => {
  const user = userEvent.setup()
  render(<ButtonPreview />)

  const preview = within(
    document.querySelector('[aria-label="Live preview"]')
  )
  const propertiesGroup = within(document.body).getByRole('group', {
    name: 'Properties',
  })
  const properties = within(propertiesGroup)
  const toolbar = within(document.querySelector('.dnb-live-toolbar'))
  expect(properties.queryByText('Properties')).toBeNull()
  expect(toolbar.queryByRole('button', { name: 'Reset' })).toBeNull()
  const codeToggle = toolbar.getByRole('button', { name: 'Code' })
  expect(codeToggle.getAttribute('aria-expanded')).toBe('false')
  await user.click(codeToggle)
  const code = document.getElementById(
    codeToggle.getAttribute('aria-controls')
  )
  expect(code.querySelector('pre').textContent).toBe(
    '<Button text="Button label" />'
  )

  expect(properties.queryByRole('textbox', { name: 'Label' })).toBeNull()
  await selectOption(user, properties, 'Variant', 'Secondary')
  expect(
    properties.queryByRole('checkbox', { name: 'Disabled' })
  ).toBeNull()
  const reset = toolbar.getByRole('button', { name: 'Reset' })
  expect(properties.queryByRole('button', { name: 'Reset' })).toBeNull()
  await user.click(
    properties.getByRole('button', { name: 'More properties' })
  )
  const label = 'Save "A&B"'
  fireEvent.change(properties.getByLabelText('Label'), {
    target: { value: label },
  })
  await user.click(properties.getByLabelText('Disabled'))

  const button = preview.getByRole<HTMLButtonElement>('button', {
    name: label,
  })
  expect(button.classList.contains('dnb-button--secondary')).toBe(true)
  expect(button.disabled).toBe(true)
  expect(code.querySelector('pre').textContent).toContain(
    'text={' + JSON.stringify(label) + '}'
  )
  expect(code.querySelector('pre').textContent).toContain(
    'variant="secondary"'
  )
  expect(code.querySelector('pre').textContent).toContain('disabled')

  await user.click(properties.getByLabelText('Stretch'))
  expect(button.classList.contains('dnb-button--stretch')).toBe(true)
  expect(code.querySelector('pre').textContent).toContain('stretch')

  await user.click(reset)
  expect(document.activeElement).toBe(propertiesGroup)
  expect(preview.getByRole('button', { name: 'Button label' })).toBe(
    button
  )
  expect(button.classList.contains('dnb-button--primary')).toBe(true)
  expect(button.classList.contains('dnb-button--stretch')).toBe(false)
  expect(button.disabled).toBe(false)
  expect(code.querySelector('pre').textContent).toBe(
    '<Button text="Button label" />'
  )
  expect(toolbar.queryByRole('button', { name: 'Reset' })).toBeNull()
})

it('can remove an icon by reselecting None', async () => {
  const user = userEvent.setup()
  render(<ButtonPreview />)

  const canvas = document.querySelector('[aria-label="Live preview"]')
  const properties = within(document.querySelector('fieldset'))
  const toolbar = within(document.querySelector('.dnb-live-toolbar'))
  expect(properties.queryByRole('combobox', { name: 'Icon' })).toBeNull()
  await user.click(
    properties.getByRole('button', { name: 'More properties' })
  )
  const icon = properties.getByRole('combobox', { name: 'Icon' })
  expect(icon.textContent).toContain('None')

  await selectOption(user, properties, 'Icon', 'Bell')
  expect(canvas.querySelector('svg')).toBeTruthy()
  expect(toolbar.getByRole('button', { name: 'Reset' })).toBeTruthy()

  await selectOption(user, properties, 'Icon', 'None')
  expect(icon.textContent).toContain('None')
  expect(canvas.querySelector('svg')).toBeNull()
  expect(toolbar.queryByRole('button', { name: 'Reset' })).toBeNull()
})

it('offers the Figma sizes for labeled and icon-only buttons', async () => {
  const user = userEvent.setup()
  render(<ButtonPreview />)

  const canvas = within(
    document.querySelector('[aria-label="Live preview"]')
  )
  const properties = within(document.querySelector('fieldset'))
  expect(properties.queryByRole('combobox', { name: 'Size' })).toBeNull()
  await user.click(
    properties.getByRole('button', { name: 'More properties' })
  )
  const size = properties.getByRole('combobox', { name: 'Size' })
  const sizeOptions = () =>
    within(document.getElementById(size.getAttribute('aria-controls')))
  const getOptions = () =>
    sizeOptions()
      .getAllByRole('option')
      .map((option) => option.textContent)

  await user.click(size)
  expect(getOptions()).toEqual(['Default', 'Large'])
  await user.click(sizeOptions().getByRole('option', { name: 'Large' }))

  await selectOption(user, properties, 'Variant', 'Tertiary')
  expect(size.textContent).toContain('Default')
  await user.click(size)
  expect(getOptions()).toEqual(['Default'])
  await user.keyboard('{Escape}')

  await selectOption(user, properties, 'Icon', 'Bell')
  expect(properties.queryByLabelText('Icon size')).toBeNull()
  await selectOption(user, properties, 'Icon position', 'Top (tertiary)')
  expect(
    canvas
      .getByRole('button', { name: 'Button label' })
      .classList.contains('dnb-button--icon-size-medium')
  ).toBe(true)

  await user.clear(properties.getByLabelText('Label'))
  await user.click(size)
  expect(getOptions()).toEqual(['Default', 'Medium', 'Large'])
  await user.click(sizeOptions().getByRole('option', { name: 'Default' }))

  const button = canvas.getByRole('button', { name: 'Preview button' })
  expect(button.classList.contains('dnb-button--size-small')).toBe(true)
  expect(button.classList.contains('dnb-button--icon-size-medium')).toBe(
    false
  )

  const codeToggle = within(
    document.querySelector('.dnb-live-toolbar')
  ).getByRole('button', { name: 'Code' })
  await user.click(codeToggle)
  const code = document.getElementById(
    codeToggle.getAttribute('aria-controls')
  )
  expect(code.querySelector('pre').textContent).toContain('size="small"')
  expect(code.querySelector('pre').textContent).not.toContain(
    'iconPosition'
  )
})

it('keeps the live checkbox and its property controls in sync', async () => {
  const user = userEvent.setup()
  render(<CheckboxPreview />)

  const checkbox = document.querySelector<HTMLInputElement>(
    '[aria-label="Live preview"] .dnb-checkbox__input'
  )
  const properties = within(document.querySelector('fieldset'))
  expect(properties.queryByRole('combobox', { name: 'Size' })).toBeNull()
  expect(
    properties.queryByRole('checkbox', { name: 'Disabled' })
  ).toBeNull()
  await user.click(
    properties.getByRole('button', { name: 'More properties' })
  )
  const checked = properties.getByLabelText<HTMLInputElement>('Checked')
  const indeterminate =
    properties.getByLabelText<HTMLInputElement>('Indeterminate')

  fireEvent.click(checked)
  expect(checkbox.checked).toBe(true)

  fireEvent.click(indeterminate)
  expect(checkbox.indeterminate).toBe(true)

  fireEvent.click(checkbox)
  expect(checked.checked).toBe(false)
  expect(indeterminate.checked).toBe(false)
  expect(checkbox.indeterminate).toBe(false)

  await selectOption(user, properties, 'Size', 'Large')
  await user.click(properties.getByLabelText('Disabled'))
  expect(checkbox.closest('.dnb-checkbox--large')).toBeTruthy()
  expect(checkbox.disabled).toBe(true)
})

it.each([
  ['Accordion', AccordionPreview, { Variant: 'Outlined' }],
  ['CountryFlag', CountryFlagPreview, { Size: 'Auto', Shape: 'Round' }],
  ['FormLabel', FormLabelPreview, { Size: 'Basis' }],
  ['FormStatus', FormStatusPreview, { Variant: 'Plain' }],
  ['Radio.Group', RadioPreview, { 'Layout direction': 'Row' }],
  [
    'Tabs',
    TabsPreview,
    { 'Tabs style': 'Default', 'Content style': 'Default' },
  ],
  ['Textarea', TextareaPreview, { Size: 'Small' }],
  ['Section', SectionPreview, { Variant: 'Information' }],
] as const)(
  'starts %s with selected, valid options',
  async (_, Preview, options) => {
    const user = userEvent.setup()
    render(<Preview />)
    const properties = within(
      document.querySelector('fieldset[aria-label="Properties"]')
    )
    await user.click(
      properties.getByRole('button', { name: 'More properties' })
    )
    for (const [name, option] of Object.entries(options)) {
      expect(
        properties.getByRole('combobox', { name }).textContent
      ).toContain(option)
    }
  }
)

it('renders Tooltip on the example button and generates a directional arrow', async () => {
  const user = userEvent.setup()
  render(<TooltipPreview />)
  const canvas = within(
    document.querySelector('[aria-label="Live preview"]')
  )
  expect(canvas.getByRole('button', { name: 'More info' })).toBeTruthy()
  expect(
    (await within(document.body).findByRole('tooltip')).textContent
  ).toContain('More information')
  const properties = within(document.querySelector('fieldset'))
  await user.click(
    properties.getByRole('button', { name: 'More properties' })
  )
  await selectOption(user, properties, 'Arrow', 'Left')
  const code = await openCode(user)
  expect(code).toContain('targetElement={<Button text="More info" />}')
  expect(code).toContain('arrow="left"')
})

it('restores localized GlobalError copy when the custom title is cleared', async () => {
  const user = userEvent.setup()
  render(<GlobalErrorPreview />)
  const canvas = within(
    document.querySelector('[aria-label="Live preview"]')
  )
  const title = canvas.getByRole('heading').textContent
  expect(title.trim()).not.toBe('')
  expect(
    document
      .querySelector('.dnb-global-error__inner__content > p')
      .textContent.trim()
  ).not.toBe('')
  const properties = within(document.querySelector('fieldset'))
  await user.click(
    properties.getByRole('button', { name: 'More properties' })
  )
  const titleField = properties.getByLabelText('Title')
  await user.type(titleField, 'Custom title')
  expect(canvas.getByRole('heading').textContent).toBe('Custom title')
  await user.clear(titleField)
  expect(canvas.getByRole('heading').textContent).toBe(title)
  expect(await openCode(user)).not.toMatch(/(?:title|text)=/)
})

it('starts ListFormat as inline text and switches to an ordered list', async () => {
  const user = userEvent.setup()
  render(<ListFormatPreview />)
  const canvas = within(
    document.querySelector('[aria-label="Live preview"]')
  )
  expect(canvas.queryByRole('list')).toBeNull()
  const properties = within(document.querySelector('fieldset'))
  await selectOption(user, properties, 'Variant', 'Numbered list')
  expect(canvas.getAllByRole('listitem')).toHaveLength(3)
  const code = await openCode(user)
  expect(code).toContain('variant="ol"')
  expect(code).not.toMatch(/(?:format|listType)=/)
})

it('lets Card supply the outline color when filled', async () => {
  const user = userEvent.setup()
  render(<CardPreview />)
  const code = await openCode(user)
  expect(code).toContain('filled')
  expect(code).not.toContain('outline=')
})

it('keeps ScrollView keyboard accessible with either gutter option', async () => {
  const user = userEvent.setup()
  render(<ScrollViewPreview />)
  const scrollView = document.querySelector(
    '[aria-label="Live preview"] .dnb-scroll-view'
  )
  expect(scrollView.getAttribute('aria-label')).toBe('Scrollable example')
  const properties = within(document.querySelector('fieldset'))
  await selectOption(user, properties, 'Scrollbar gutter', 'Automatic')
  const code = await openCode(user)
  expect(code).toContain('interactive="auto"')
  expect(code).not.toContain('scrollbarGutter=')
})

it('generates a string alignment for the Menu preview', async () => {
  const user = userEvent.setup()
  render(<MenuPreview />)
  const properties = within(document.querySelector('fieldset'))
  await user.click(
    properties.getByRole('button', { name: 'More properties' })
  )
  expect(
    properties.getByRole('combobox', { name: 'Align on target' })
      .textContent
  ).toContain('Center')
  await selectOption(user, properties, 'Align on target', 'Right')
  expect(await openCode(user)).toContain('alignOnTarget="right"')
})

it('renders the Modal title and close button in its content', async () => {
  const user = userEvent.setup()
  render(<ModalPreview />)
  const canvas = within(
    document.querySelector('[aria-label="Live preview"]')
  )
  await user.click(canvas.getByRole('button', { name: 'Open modal' }))
  const dialog = within(
    await within(document.body).findByRole('dialog', {
      name: 'Account details',
      description: 'Use a modal to display focused content.',
    })
  )
  expect(
    dialog.getByRole('heading', { name: 'Account details' })
  ).toBeTruthy()
  expect(dialog.getByRole('button')).toBeTruthy()
})

async function openCode(user: ReturnType<typeof userEvent.setup>) {
  const toggle = within(
    document.querySelector('.dnb-live-toolbar')
  ).getByRole('button', { name: 'Code' })
  await user.click(toggle)
  return document
    .getElementById(toggle.getAttribute('aria-controls'))
    .querySelector('pre').textContent
}

async function selectOption(
  user: ReturnType<typeof userEvent.setup>,
  properties: ReturnType<typeof within>,
  name: string,
  option: string
) {
  await user.click(properties.getByRole('combobox', { name }))
  await user.click(
    within(document.body).getByRole('option', { name: option })
  )
}
