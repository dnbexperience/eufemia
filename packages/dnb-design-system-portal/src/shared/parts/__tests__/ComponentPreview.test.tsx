import { fireEvent, render, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import ButtonPreview from '../../../docs/web/components/button/Preview'
import CheckboxPreview from '../../../docs/web/components/checkbox/Preview'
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
