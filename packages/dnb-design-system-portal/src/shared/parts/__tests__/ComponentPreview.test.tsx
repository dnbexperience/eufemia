import { fireEvent, render, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { Provider } from '@dnb/eufemia/src/shared'
import AccordionPreview from '../../../docs/web/components/accordion/Preview'
import AnchorPreview from '../../../docs/web/components/anchor/Preview'
import BreadcrumbPreview from '../../../docs/web/components/breadcrumb/Preview'
import ButtonPreview from '../../../docs/web/components/button/Preview'
import CardPreview from '../../../docs/web/components/card/Preview'
import CheckboxPreview from '../../../docs/web/components/checkbox/Preview'
import ChipPreview from '../../../docs/web/components/chip/Preview'
import FilterPreview from '../../../docs/web/components/filter/Preview'
import GlobalErrorPreview from '../../../docs/web/components/global-error/Preview'
import GlobalStatusPreview from '../../../docs/web/components/global-status/Preview'
import ListPreview from '../../../docs/web/components/list/Preview'
import ListFormatPreview from '../../../docs/web/components/list-format/Preview'
import MenuPreview from '../../../docs/web/components/menu/Preview'
import ModalPreview from '../../../docs/web/components/modal/Preview'
import ScrollViewPreview from '../../../docs/web/components/scroll-view/Preview'
import SectionPreview from '../../../docs/web/components/section/Preview'
import TextareaPreview from '../../../docs/web/components/textarea/Preview'
import TooltipPreview from '../../../docs/web/components/tooltip/Preview'
import NumberPreview from '../../../docs/web/forms/base-fields/Number/Preview'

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

it('moves the Accordion chevron and generates the selected icon position', async () => {
  const user = userEvent.setup()
  render(<AccordionPreview />)

  const properties = within(document.querySelector('fieldset'))
  const preview = within(
    document.querySelector('[aria-label="Live preview"]')
  )
  const header = preview.getByRole('button', {
    name: 'What is an accordion?',
  })

  await selectOption(user, properties, 'Icon position', 'Right')
  expect(
    header.classList.contains('dnb-accordion__header--icon-right')
  ).toBe(true)
  expect(await openCode(user)).toContain('iconPosition="right"')
})

it('lets the Anchor preview opt into a new tab and try the skeleton state', async () => {
  const user = userEvent.setup()
  render(<AnchorPreview />)

  const properties = within(document.querySelector('fieldset'))
  const preview = within(
    document.querySelector('[aria-label="Live preview"]')
  )
  const link = preview.getByRole('link', { name: 'Visit dnb.no' })

  expect(link.getAttribute('target')).toBeNull()
  const newTab = properties.getByRole('checkbox', {
    name: 'Open in a new tab',
  })
  await user.click(newTab)
  expect(link.getAttribute('target')).toBe('_blank')
  expect(await openCode(user)).toContain('target="_blank"')
  await user.click(newTab)
  expect(link.getAttribute('target')).toBeNull()

  await user.click(
    properties.getByRole('button', { name: 'More properties' })
  )
  expect(properties.queryByLabelText('No underline')).toBeNull()
  await user.click(properties.getByRole('checkbox', { name: 'Skeleton' }))
  expect(link.getAttribute('aria-disabled')).toBe('true')
  expect(link.getAttribute('href')).toBeNull()
})

it('applies Card layout controls to the interactive card and its example code', async () => {
  const user = userEvent.setup()
  render(<CardPreview />)

  const properties = within(document.querySelector('fieldset'))
  const preview = within(
    document.querySelector('[aria-label="Live preview"]')
  )
  await selectOption(user, properties, 'Layout engine', 'CSS')
  await user.click(properties.getByLabelText('Interactive card'))
  await user.click(
    properties.getByRole('button', { name: 'More properties' })
  )
  await selectOption(user, properties, 'Direction', 'Horizontal')
  await selectOption(user, properties, 'Gap', 'Large')

  const link = preview.getByRole('link', { name: /Related content/ })
  expect(link.getAttribute('href')).toBe('#demos')
  expect(
    link.querySelector('.dnb-flex-container--direction-horizontal')
  ).toBeTruthy()

  const code = await openCode(user)
  expect(code).toContain('<Card.Action')
  expect(code).toContain('href="#demos"')
  expect(code).toContain('layoutEngine="css"')
  expect(code).toContain('gap="large"')
})

it('generates Section props for spacing and appearance and omits colors on a dark surface', async () => {
  const user = userEvent.setup()
  render(<SectionPreview />)

  const properties = within(document.querySelector('fieldset'))
  const section = document.querySelector<HTMLElement>(
    '[aria-label="Live preview"] .dnb-section'
  )
  await selectOption(user, properties, 'Inner space', 'Large')
  await user.click(
    properties.getByRole('button', { name: 'More properties' })
  )
  await selectOption(
    user,
    properties,
    'Background color',
    'Marketing subtle'
  )
  await selectOption(user, properties, 'Text color', 'Positive')
  await user.click(properties.getByLabelText('Outline', { exact: true }))
  await selectOption(user, properties, 'Outline width', '4 px')

  const code = await openCode(user)
  expect(code).toContain('innerSpace="large"')
  expect(code).toContain('outlineWidth="0.25rem"')
  expect(code).toContain(
    'backgroundColor="var(--token-color-background-marketing-subtle)"'
  )
  expect(code).toContain('textColor="var(--token-color-text-positive)"')
  expect(section.style.getPropertyValue('--outline-width--large')).toBe(
    '0.25rem'
  )

  await selectOption(user, properties, 'Surface', 'Dark')
  expect(section.classList.contains('dnb-section--surface-dark')).toBe(
    true
  )
  expect(section.style.getPropertyValue('--background-color--large')).toBe(
    ''
  )
  expect(
    properties
      .getByRole('combobox', { name: 'Background color' })
      .hasAttribute('disabled')
  ).toBe(true)
  const darkCode = document.querySelector('pre').textContent
  expect(darkCode).toContain('surface="dark"')
  expect(darkCode).not.toMatch(/backgroundColor|textColor/)
})

it('starts with the default Chip size and generates code for the selected size', async () => {
  const user = userEvent.setup()
  render(<ChipPreview />)

  const properties = within(document.querySelector('fieldset'))
  const size = properties.getByRole('combobox', { name: 'Size' })
  const code = await openCode(user)

  await user.click(size)
  const options = within(document.body)
  expect(options.queryByRole('option', { name: 'Small' })).toBeNull()
  expect(code).not.toContain('size=')

  await user.click(options.getByRole('option', { name: 'Large' }))
  expect(document.querySelector('pre').textContent).toContain(
    'size="large"'
  )
})

it('omits the Textarea counter when None is selected and lets Textarea choose its default size', async () => {
  const user = userEvent.setup()
  render(<TextareaPreview />)

  const properties = within(document.querySelector('fieldset'))
  const preview = document.querySelector('[aria-label="Live preview"]')
  const counter = () => preview.querySelector('.dnb-text-counter')

  expect(preview.textContent).not.toContain('0')
  expect(await openCode(user)).not.toMatch(/\b(characterCounter|size)=/)

  await selectOption(user, properties, 'Character counter', '50')
  expect(counter()).toBeTruthy()

  await selectOption(user, properties, 'Character counter', 'None')
  expect(counter()).toBeNull()
  expect(preview.textContent).not.toContain('0')
})

it('shows the Filter toolbar in the example code and reveals the result count after searching', async () => {
  const user = userEvent.setup()
  render(<FilterPreview />)

  const preview = within(
    document.querySelector('[aria-label="Live preview"]')
  )
  const code = await openCode(user)
  expect(code).toContain('<Filter.Toolbar>')
  expect(code).toContain('<Filter.Toolbar.Actions>')
  expect(preview.queryByText(/^12\b/)).toBeNull()

  await user.type(preview.getByLabelText('Search transactions'), 'Card')
  expect(await preview.findByText(/^12\b/)).toBeTruthy()
})

it('updates the Breadcrumb trail and its generated data when items change', async () => {
  const user = userEvent.setup()
  render(<BreadcrumbPreview />)

  const properties = within(document.querySelector('fieldset'))
  const preview = within(
    document.querySelector('[aria-label="Live preview"]')
  )
  expect(properties.queryByLabelText('Spacing')).toBeNull()
  const collapsed = properties.getByRole<HTMLInputElement>('checkbox', {
    name: 'Collapsed',
  })
  expect(collapsed.checked).toBe(false)

  await selectOption(user, properties, 'Variant', 'Full trail')
  const count = properties.getByRole('spinbutton', { name: 'Items' })
  await user.click(count)
  await user.keyboard('{ArrowDown}')
  expect(preview.getAllByRole('listitem')).toHaveLength(2)
  expect(preview.getByText('Account details')).toBeTruthy()

  await user.keyboard('{ArrowUp}{ArrowUp}')
  expect(preview.getAllByRole('listitem')).toHaveLength(4)
  expect(preview.getByRole('link', { name: 'Savings' })).toBeTruthy()

  const code = await openCode(user)
  expect(code).toContain('variant="multiple"')
  expect(code).toContain('data={[')
  expect(code).toContain('"Savings"')
  expect(code).not.toContain('itemCount')

  await selectOption(user, properties, 'Variant', 'Back button')
  expect(preview.getByRole('link').getAttribute('href')).toBe(
    '/web/components/'
  )
  expect(document.querySelector('pre').textContent).toContain(
    'href="/web/components/"'
  )
})

it('labels the property controls in English, while the preview follows the component locale', () => {
  render(
    <Provider locale="nb-NO">
      <BreadcrumbPreview />
    </Provider>
  )

  const stepperTitles = Array.from(
    document.querySelectorAll(
      'fieldset .dnb-button--control-before, fieldset .dnb-button--control-after'
    )
  ).map((button) => button.getAttribute('title'))
  expect(stepperTitles).toEqual(['Decrease (2)', 'Increase (4)'])
  expect(
    document.querySelector(
      '[aria-label="Live preview"] .dnb-breadcrumb__toggle'
    ).textContent
  ).toBe('Gå til ...')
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

  expect(properties.getAllByRole('combobox')).toEqual([
    properties.getByRole('combobox', { name: 'Variant' }),
    properties.getByRole('combobox', { name: 'Size' }),
    properties.getByRole('combobox', { name: 'Icon' }),
  ])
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

it('requires an icon for tertiary buttons and preserves an existing choice', async () => {
  const user = userEvent.setup()
  render(<ButtonPreview />)

  const canvas = within(
    document.querySelector('[aria-label="Live preview"]')
  )
  const properties = within(document.querySelector('fieldset'))
  const icon = properties.getByRole('combobox', { name: 'Icon' })

  await selectOption(user, properties, 'Variant', 'Tertiary')
  expect(icon.textContent).toContain('Chevron right')
  expect(
    canvas
      .getByRole('button', { name: 'Button label' })
      .querySelector('svg')
  ).toBeTruthy()
  expect(await openCode(user)).toContain('icon="chevron_right"')

  await user.click(icon)
  const options = within(
    document.getElementById(icon.getAttribute('aria-controls'))
  )
  expect(options.queryByRole('option', { name: 'None' })).toBeNull()
  await user.click(options.getByRole('option', { name: 'Bell' }))
  expect(document.querySelector('pre').textContent).toContain(
    'icon="bell"'
  )

  await selectOption(user, properties, 'Variant', 'Secondary')
  await selectOption(user, properties, 'Variant', 'Tertiary')
  expect(icon.textContent).toContain('Bell')

  await selectOption(user, properties, 'Variant', 'Primary')
  await selectOption(user, properties, 'Icon', 'None')
  expect(document.querySelector('pre').textContent).toBe(
    '<Button text="Button label" />'
  )
})

it('offers the Figma sizes for labeled and icon-only buttons', async () => {
  const user = userEvent.setup()
  render(<ButtonPreview />)

  const canvas = within(
    document.querySelector('[aria-label="Live preview"]')
  )
  const properties = within(document.querySelector('fieldset'))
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
  await user.click(
    properties.getByRole('button', { name: 'More properties' })
  )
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
  expect(
    properties.queryByRole('checkbox', { name: 'Disabled' })
  ).toBeNull()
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
  await user.click(
    properties.getByRole('button', { name: 'More properties' })
  )
  await user.click(properties.getByLabelText('Disabled'))
  expect(checkbox.closest('.dnb-checkbox--large')).toBeTruthy()
  expect(checkbox.disabled).toBe(true)
})

it('opens Tooltip on hover and generates a directional arrow', async () => {
  const user = userEvent.setup()
  render(<TooltipPreview />)
  const canvas = within(
    document.querySelector('[aria-label="Live preview"]')
  )
  expect(within(document.body).queryByRole('tooltip')).toBeNull()
  await user.hover(canvas.getByRole('button', { name: 'More info' }))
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

it('keeps ScrollView keyboard accessible with either gutter option', async () => {
  const user = userEvent.setup()
  render(<ScrollViewPreview />)
  const scrollView = document.querySelector(
    '[aria-label="Live preview"] .dnb-scroll-view'
  )
  expect(scrollView.getAttribute('aria-label')).toBe('Scrollable example')
  const properties = within(document.querySelector('fieldset'))
  await selectOption(user, properties, 'Scrollbar gutter', 'Stable')
  await openCode(user)
  const codeBlock = document.querySelector('pre')
  expect(codeBlock.textContent).toContain('scrollbarGutter="stable"')
  await selectOption(user, properties, 'Scrollbar gutter', 'Automatic')
  const code = codeBlock.textContent
  expect(code).toContain('interactive="auto"')
  expect(code).not.toContain('scrollbarGutter=')
})

it('generates a string alignment for the Menu preview', async () => {
  const user = userEvent.setup()
  render(<MenuPreview />)
  const properties = within(document.querySelector('fieldset'))
  expect(
    properties.queryByRole('button', { name: 'More properties' })
  ).toBeNull()
  expect(
    properties.getByRole('combobox', { name: 'Align on target' })
      .textContent
  ).toContain('Center')
  await selectOption(user, properties, 'Align on target', 'Right')
  expect(await openCode(user)).toContain('alignOnTarget="right"')
})

it('can show the GlobalStatus again after closing it', async () => {
  const user = userEvent.setup()
  render(<GlobalStatusPreview />)
  const canvas = within(
    document.querySelector('[aria-label="Live preview"]')
  )
  const properties = within(document.querySelector('fieldset'))
  const show = properties.getByRole<HTMLInputElement>('checkbox', {
    name: 'Show',
  })
  const close = () => canvas.getByRole('button', { name: 'Lukk' })

  await user.click(close())
  expect(show.checked).toBe(false)
  await user.click(show)
  expect(close()).toBeTruthy()
})

it('renders the Modal title and close button in its content', async () => {
  const user = userEvent.setup()
  render(<ModalPreview />)
  const canvas = within(
    document.querySelector('[aria-label="Live preview"]')
  )
  const trigger = canvas.getByRole('button', { name: 'Open modal' })
  expect(trigger.id).toBeTruthy()
  expect(
    document.querySelectorAll('[id="' + trigger.id + '"]')
  ).toHaveLength(1)

  await user.click(trigger)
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

it('uses a bounded stepper for the number of visible list rows', async () => {
  const user = userEvent.setup()
  render(<ListPreview />)

  const properties = within(document.querySelector('fieldset'))
  const preview = within(
    document.querySelector('[aria-label="Live preview"]')
  )
  expect(preview.getAllByRole('listitem')).toHaveLength(3)

  const count = properties.getByRole('spinbutton', {
    name: 'Visible count',
  })
  await user.click(count)
  await user.keyboard('{ArrowDown}')
  expect(preview.getAllByRole('listitem')).toHaveLength(2)

  const codeToggle = within(
    document.querySelector('.dnb-live-toolbar')
  ).getByRole('button', { name: 'Code' })
  await user.click(codeToggle)
  const code = document.getElementById(
    codeToggle.getAttribute('aria-controls')
  )
  expect(code.querySelector('pre').textContent).toContain(
    'visibleCount={2}'
  )

  await user.click(count)
  await user.keyboard('{ArrowDown}{ArrowDown}')
  expect(preview.getAllByRole('listitem')).toHaveLength(1)
  expect(count.getAttribute('aria-valuenow')).toBe('1')

  await user.clear(count)
  await user.type(count, '5')
  expect(preview.getAllByRole('listitem')).toHaveLength(1)
  expect(code.querySelector('pre').textContent).toContain(
    'visibleCount={1}'
  )
})

it('enables keyboard stepping and updates the generated Field.Number code', async () => {
  const user = userEvent.setup()
  render(<NumberPreview />)

  const properties = within(document.querySelector('fieldset'))
  const preview = within(
    document.querySelector('[aria-label="Live preview"]')
  )
  await user.click(properties.getByLabelText('Show step controls'))
  const input = preview.getByRole('spinbutton', { name: /^Number/ })
  await user.click(input)
  await user.keyboard('{ArrowUp}')
  expect(input.getAttribute('aria-valuenow')).toBe('1')

  const code = await openCode(user)
  expect(code).toContain('<Field.Number')
  expect(code).toMatch(/\bshowStepControls\s/)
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
