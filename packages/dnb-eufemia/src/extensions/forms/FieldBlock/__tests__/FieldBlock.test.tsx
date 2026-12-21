import { useCallback } from 'react'
import type { ReactElement } from 'react'
import { wait, axeComponent } from '../../../../core/test-utils/testSetup'
import { fireEvent, render, waitFor } from '@testing-library/react'
import { renderToString } from 'react-dom/server'
import { Input } from '../../../../components'
import FieldBlock from '../FieldBlock'
import userEvent from '@testing-library/user-event'
import { useFieldProps } from '../../hooks'
import {
  initializeTestSetup,
  runAnimation,
  simulateAnimationEnd,
} from '../../../../components/height-animation/__tests__/HeightAnimationUtils'
import type { Validator } from '../..'
import { Field, Form, FormError } from '../..'
import nbNO from '../../constants/locales/nb-NO'
import enGB from '../../constants/locales/en-GB'
import SharedProvider from '../../../../shared/Provider'
import useCanUseDOM from '../../../../shared/helpers/useCanUseDOM'

const nb = nbNO['nb-NO']
const en = enGB['en-GB']

describe('FieldBlock', () => {
  it('should forward HTML attributes', () => {
    render(<FieldBlock id="custom-id">content</FieldBlock>)

    const element = document.querySelector('.dnb-forms-field-block')
    const attributes = Array.from(element.attributes).map(
      (attr) => attr.name
    )

    expect(attributes).toContain('id')
    expect(element.getAttribute('id')).toBe('custom-id')
  })

  it('should support spacing props', () => {
    const { rerender } = render(
      <FieldBlock top="large">content</FieldBlock>
    )

    const element = document.querySelector('.dnb-forms-field-block')

    expect(element.classList).toContain('dnb-space__top--large')

    rerender(<FieldBlock space={{ top: 'x-large' }}>content</FieldBlock>)

    expect(element.classList).toContain('dnb-space__top--x-large')
  })

  it('should support disabled prop', () => {
    const { rerender } = render(
      <FieldBlock label="Disabled label" disabled>
        content
      </FieldBlock>
    )

    const labelElement = () => document.querySelector('.dnb-form-label')

    expect(labelElement()).toHaveAttribute('disabled')

    rerender(<FieldBlock label="Disabled label">content</FieldBlock>)

    expect(labelElement()).not.toHaveAttribute('disabled')
  })

  it('should support heading size prop', () => {
    const { rerender } = render(
      <FieldBlock label="Label" labelSize="medium">
        content
      </FieldBlock>
    )

    expect(document.querySelector('.dnb-form-label').classList).toContain(
      'dnb-h--medium'
    )

    rerender(
      <FieldBlock label="Label" labelSize="large">
        content
      </FieldBlock>
    )

    expect(document.querySelector('.dnb-form-label').classList).toContain(
      'dnb-h--large'
    )
  })

  it('should contain given classes', () => {
    render(<FieldBlock className="custom-class">content</FieldBlock>)

    expect(document.querySelector('.dnb-forms-field-block')).toHaveClass(
      'dnb-space dnb-forms-field-block custom-class',
      { exact: true }
    )

    expect(
      document.querySelector('.dnb-forms-field-block__grid')
    ).toHaveClass(
      'dnb-forms-field-block__grid dnb-forms-field-block--layout-vertical',
      { exact: true }
    )
  })

  it('should support "forId" property', () => {
    render(
      <FieldBlock forId="unique" label="A Label">
        <input type="text" id="unique" />
      </FieldBlock>
    )

    const element = document.querySelector('.dnb-forms-field-block')
    const labelElement = element.querySelector('.dnb-form-label')
    const inputElement = element.querySelector('input')

    expect(labelElement.getAttribute('for')).toBe('unique')
    expect(labelElement.getAttribute('for')).toBe(
      inputElement.getAttribute('id')
    )
  })

  it('should render a "label"', () => {
    render(<FieldBlock label="A Label">content</FieldBlock>)

    const labelElement = document.querySelector('.dnb-form-label')

    expect(labelElement).toBeInTheDocument()
    expect(labelElement).toHaveTextContent('A Label')
  })

  it('should render a label element when forId is given', () => {
    render(
      <FieldBlock label="A Label" forId="my-input">
        <input id="my-input" />
      </FieldBlock>
    )

    const labelElement = document.querySelector('.dnb-form-label')
    expect(labelElement.tagName).toBe('LABEL')
  })

  it('should render a span element when forId is not given', () => {
    render(<FieldBlock label="A Label">content</FieldBlock>)

    const labelElement = document.querySelector('.dnb-form-label')
    expect(labelElement.tagName).toBe('SPAN')
  })

  it('should set correct class when labelSrOnly is true', () => {
    render(<FieldBlock label="My label" labelSrOnly />)

    const element = document.querySelector('.dnb-form-label')

    expect(element).toHaveTextContent('My label')
    expect(element).toHaveClass('dnb-sr-only')
    expect(element).not.toHaveClass('dnb-form-label--interactive')
  })

  describe('labelDescription', () => {
    it('should render with a string', () => {
      render(
        <FieldBlock labelDescription="A Label Description">
          content
        </FieldBlock>
      )

      const labelElement = document.querySelector('.dnb-form-label')

      expect(labelElement).toBeInTheDocument()
      expect(labelElement).toHaveClass(
        'dnb-form-label dnb-space__right--small'
      )
      expect(labelElement).toHaveTextContent('A Label Description')
    })

    it('should render br when labelDescriptionInline is false', () => {
      render(
        <FieldBlock
          label="label"
          labelDescription="A Label Description"
          labelDescriptionInline={false}
        >
          content
        </FieldBlock>
      )

      const labelElement = document.querySelector('.dnb-form-label')

      expect(labelElement).toHaveTextContent('A Label Description')
      expect(labelElement.querySelector('br')).toBeInTheDocument()
    })

    it('should not render br when labelDescriptionInline is true', () => {
      render(
        <FieldBlock
          labelDescription="A Label Description"
          labelDescriptionInline
        >
          content
        </FieldBlock>
      )

      const labelElement = document.querySelector('.dnb-form-label')

      expect(labelElement).toHaveTextContent('A Label Description')
      expect(labelElement.querySelector('br')).not.toBeInTheDocument()
    })

    it('should not render br when label is not provided', () => {
      render(
        <FieldBlock labelDescription="A Label Description">
          content
        </FieldBlock>
      )

      const labelElement = document.querySelector('.dnb-form-label')

      expect(labelElement).toHaveTextContent('A Label Description')
      expect(labelElement.querySelector('br')).not.toBeInTheDocument()
    })

    it('should render with JSX content', () => {
      render(
        <FieldBlock labelDescription={<span>A Label Description</span>}>
          content
        </FieldBlock>
      )

      const labelElement = document.querySelector('.dnb-form-label')

      expect(labelElement).toBeInTheDocument()
      expect(labelElement).toHaveClass(
        'dnb-form-label dnb-space__right--small'
      )
      expect(labelElement).toHaveTextContent('A Label Description')
    })

    it('should render with a React element', () => {
      const LabelDescription = () => <span>A Label Description</span>

      render(
        <FieldBlock labelDescription={<LabelDescription />}>
          content
        </FieldBlock>
      )

      const labelElement = document.querySelector('.dnb-form-label')

      expect(labelElement).toBeInTheDocument()
      expect(labelElement).toHaveClass(
        'dnb-form-label dnb-space__right--small'
      )
      expect(labelElement).toHaveTextContent('A Label Description')
    })

    it('should not render when empty fragment is given', () => {
      render(<FieldBlock labelDescription={<></>}>content</FieldBlock>)

      expect(
        document.querySelector(
          '.dnb-forms-field-block__label__description'
        )
      ).toBeNull()

      const labelElement = document.querySelector('.dnb-form-label')

      expect(labelElement).toBeInTheDocument()
      expect(labelElement).toHaveClass(
        'dnb-form-label dnb-space__right--small'
      )
      expect(labelElement).toHaveTextContent('')
    })
  })

  describe('labelSuffix', () => {
    it('should add additional text to the label with a non-breaking space', () => {
      render(
        <FieldBlock label="A Label" labelSuffix="(valgfritt)">
          content
        </FieldBlock>
      )

      const labelElement = document.querySelector('.dnb-form-label')

      expect(labelElement).toBeInTheDocument()
      expect(labelElement).toHaveTextContent(
        `A Label ${nb.Field.optionalLabelSuffix}`
      )
      expect(
        labelElement.querySelector('span > span').innerHTML
      ).toContain(
        `A Label&nbsp;<span class="dnb-forms-field-block__label__suffix">(valgfritt)</span>`
      )
    })

    it('should add additional text to the label with a non-breaking space when label and labelSuffix is a JSX element', () => {
      render(
        <FieldBlock
          label={<b>A Label</b>}
          labelSuffix={<i>(valgfritt)</i>}
        >
          content
        </FieldBlock>
      )

      const labelElement = document.querySelector('.dnb-form-label')

      expect(labelElement).toBeInTheDocument()
      expect(labelElement).toHaveTextContent(
        `A Label ${nb.Field.optionalLabelSuffix}`
      )
      expect(labelElement.querySelector('span').innerHTML).toContain(
        `<b>A Label</b>&nbsp;<span class="dnb-forms-field-block__label__suffix"><i>(valgfritt)</i></span>`
      )
    })
  })

  describe('required={false}', () => {
    it('should add (optional) text to the label', () => {
      render(
        <FieldBlock label="A Label" required={false}>
          content
        </FieldBlock>
      )

      const labelElement = document.querySelector('.dnb-form-label')

      expect(labelElement).toBeInTheDocument()
      expect(labelElement).toHaveTextContent(
        `A Label ${nb.Field.optionalLabelSuffix}`
      )
    })

    it('should prioritize labelSuffix over optionalLabel', () => {
      render(
        <FieldBlock
          label="A Label"
          required={false}
          labelSuffix="(suffix)"
        >
          content
        </FieldBlock>
      )

      const labelElement = document.querySelector('.dnb-form-label')
      expect(labelElement.textContent).toBe('A Label (suffix)')
    })

    it('should check if labelSuffix already exists in label', () => {
      render(
        <FieldBlock
          label={`My Label ${nb.Field.optionalLabelSuffix}`}
          required={false}
        >
          content
        </FieldBlock>
      )

      const labelElement = document.querySelector('.dnb-form-label')
      expect(labelElement.textContent).toBe(
        `My Label ${nb.Field.optionalLabelSuffix}`
      )
    })

    it('should support en-GB locale', () => {
      render(
        <Form.Handler locale="en-GB">
          <FieldBlock label="A Label" required={false}>
            content
          </FieldBlock>
        </Form.Handler>
      )

      const labelElement = document.querySelector('.dnb-form-label')

      expect(labelElement).toBeInTheDocument()
      expect(labelElement).toHaveTextContent(
        `A Label ${en.Field.optionalLabelSuffix}`
      )
    })

    it('should add (optional) text when label is a JSX element', () => {
      render(
        <FieldBlock label={<b>A Label</b>} required={false}>
          content
        </FieldBlock>
      )

      const labelElement = document.querySelector('.dnb-form-label')

      expect(labelElement).toBeInTheDocument()
      expect(labelElement).toHaveTextContent(
        `A Label ${nb.Field.optionalLabelSuffix}`
      )
      expect(labelElement.querySelector('span').innerHTML).toContain(
        `<b>A Label</b>&nbsp;<span class="dnb-forms-field-block__label__suffix">(valgfritt)</span>`
      )
    })
  })

  it('click on label should set focus on input after value change', async () => {
    const MockComponent = () => {
      const fromInput = useCallback(
        (external: unknown) => (external as { value: string }).value,
        []
      )
      const { value, handleChange } = useFieldProps({
        value: '',
        fromInput,
      })

      return (
        <FieldBlock label="Label" forId="unique">
          <Input id="unique" value={value} onChange={handleChange} />
        </FieldBlock>
      )
    }

    render(<MockComponent />)

    const label = document.querySelector('.dnb-form-label')
    const input = document.querySelector('input')

    await userEvent.type(input, 'foo')
    await userEvent.click(label)

    await waitFor(() => {
      expect(input).toHaveFocus()
    })
  })

  it('should not use fieldset/legend elements when no label is given', () => {
    render(
      <FieldBlock>
        <div>
          <span>no label</span>
          <Input label="Label" />
          <FieldBlock label="Label">
            <div>
              <span>no label</span>
              <Input label="Label" />
              <span>no label</span>
            </div>
          </FieldBlock>
          <span>no label</span>
        </div>
      </FieldBlock>
    )

    expect(document.querySelector('fieldset')).not.toBeInTheDocument()
    expect(document.querySelector('legend')).not.toBeInTheDocument()
  })

  it('should use fieldset/legend elements when nested component has a label property', () => {
    render(
      <FieldBlock label="Legend">
        <div>
          <span>no label</span>
          <Input label="Label" />
          <FieldBlock label="Label">
            <div>
              <span>no label</span>
              <Input label="Label" />
              <span>no label</span>
            </div>
          </FieldBlock>
          <span>no label</span>
        </div>
      </FieldBlock>
    )

    expect(document.querySelectorAll('fieldset')).toHaveLength(1)
    expect(document.querySelectorAll('legend')).toHaveLength(1)
    expect(document.querySelector('.dnb-forms-field-block').tagName).toBe(
      'FIELDSET'
    )

    const labelElements = document.querySelectorAll('.dnb-form-label')
    expect(labelElements[0].tagName).toBe('LEGEND')
    expect(labelElements[1].tagName).toBe('LABEL')
    expect(labelElements[2].tagName).toBe('SPAN')
    expect(labelElements[3].tagName).toBe('LABEL')
    expect(labelElements[4]).toBe(undefined)
  })

  it('should use fieldset/legend elements when several components have a label property', () => {
    const { rerender } = render(
      <FieldBlock label="Legend">
        <MockComponent label="Label" />
        <MockComponent label="Label" />
      </FieldBlock>
    )

    expect(document.querySelectorAll('fieldset')).toHaveLength(1)
    expect(document.querySelectorAll('legend')).toHaveLength(1)
    expect(document.querySelector('legend')).not.toHaveAttribute('for')
    expect(document.querySelectorAll('label')).toHaveLength(2)

    rerender(
      <FieldBlock label="Legend" forId="unique">
        <MockComponent label="Label" />
        <MockComponent id="unique" />
      </FieldBlock>
    )

    expect(document.querySelector('fieldset')).not.toBeInTheDocument()
    expect(document.querySelector('legend')).not.toBeInTheDocument()
    expect(document.querySelectorAll('label')).toHaveLength(2)

    rerender(
      <FieldBlock label="Legend">
        <MockComponent />
      </FieldBlock>
    )

    expect(document.querySelector('fieldset')).not.toBeInTheDocument()
    expect(document.querySelector('legend')).not.toBeInTheDocument()
    expect(document.querySelector('.dnb-form-label').tagName).toBe('SPAN')
  })

  it('should use fieldset/legend when _formElement is given', () => {
    MockComponent._formElement = true

    const { rerender } = render(
      <FieldBlock label="Legend">
        <MockComponent />
        <MockComponent />
      </FieldBlock>
    )

    expect(document.querySelectorAll('fieldset')).toHaveLength(1)
    expect(document.querySelectorAll('legend')).toHaveLength(1)
    expect(document.querySelector('legend')).not.toHaveAttribute('for')

    delete MockComponent._formElement

    rerender(
      <FieldBlock label="Legend">
        <MockComponent />
        <MockComponent />
      </FieldBlock>
    )

    expect(document.querySelector('fieldset')).not.toBeInTheDocument()
    expect(document.querySelector('legend')).not.toBeInTheDocument()
    expect(document.querySelector('.dnb-form-label').tagName).toBe('SPAN')
  })

  it('hides the label help button when requested', () => {
    const help = { title: 'Help title', content: 'Help content' }

    const { rerender } = render(
      <FieldBlock label="Label" help={help}>
        content
      </FieldBlock>
    )

    expect(
      document.querySelector('.dnb-form-label .dnb-help-button')
    ).toBeInTheDocument()

    rerender(
      <FieldBlock label="Label" help={help} hideHelpButton>
        content
      </FieldBlock>
    )

    expect(
      document.querySelector('.dnb-form-label .dnb-help-button')
    ).not.toBeInTheDocument()
  })

  it('does not render an empty label when the help button is hidden and there is no label', () => {
    const help = { title: 'Help title', content: 'Help content' }

    render(
      <FieldBlock help={help} hideHelpButton>
        content
      </FieldBlock>
    )

    expect(
      document.querySelector('.dnb-form-label')
    ).not.toBeInTheDocument()
  })

  it('labels the fieldset by the description when there is no label', () => {
    render(
      <FieldBlock asFieldset labelDescription="Description">
        content
      </FieldBlock>
    )

    const legend = document.querySelector('legend')
    expect(legend).toHaveTextContent('Description')
    expect(legend.id).toBeTruthy()
    expect(document.querySelector('fieldset')).toHaveAttribute(
      'aria-labelledby',
      legend.id
    )
  })

  it('does not reference a label id when no legend is rendered', () => {
    render(<FieldBlock asFieldset>content</FieldBlock>)

    expect(document.querySelector('legend')).not.toBeInTheDocument()
    expect(document.querySelector('fieldset')).not.toHaveAttribute(
      'aria-labelledby'
    )
  })

  it('should use fieldset/legend when "asFieldset" is given', () => {
    render(
      <FieldBlock label="Legend" asFieldset>
        content
      </FieldBlock>
    )

    expect(document.querySelectorAll('fieldset')).toHaveLength(1)
    expect(document.querySelectorAll('legend')).toHaveLength(1)
    expect(document.querySelector('legend')).not.toHaveAttribute('for')
    expect(document.querySelector('.dnb-forms-field-block').tagName).toBe(
      'FIELDSET'
    )
  })

  describe('accessibility', () => {
    it('should have aria-labelledby on fieldset when using fieldset', () => {
      render(
        <FieldBlock label="Legend" asFieldset>
          content
        </FieldBlock>
      )

      const fieldset = document.querySelector('fieldset')
      const legend = document.querySelector('legend')

      expect(fieldset).toHaveAttribute('aria-labelledby', legend.id)
      expect(legend).toHaveAttribute('id')
    })

    it('should not have aria-labelledby when not using fieldset', () => {
      render(<FieldBlock label="Legend">content</FieldBlock>)

      const div = document.querySelector('.dnb-forms-field-block')
      expect(div.tagName).toBe('DIV')
      expect(div).not.toHaveAttribute('aria-labelledby')
    })

    it('should have correct aria-labelledby when fieldset is enabled by multiple form elements', () => {
      render(
        <FieldBlock label="Legend">
          <MockComponent label="Label" />
          <MockComponent label="Label" />
        </FieldBlock>
      )

      const fieldset = document.querySelector('fieldset')
      const legend = document.querySelector('legend')

      expect(fieldset).toHaveAttribute('aria-labelledby', legend.id)
      expect(legend).toHaveAttribute('id')
    })

    it('should have correct aria-labelledby when fieldset is enabled by _formElement', () => {
      MockComponent._formElement = true

      render(
        <FieldBlock label="Legend">
          <MockComponent />
          <MockComponent />
        </FieldBlock>
      )

      const fieldset = document.querySelector('fieldset')
      const legend = document.querySelector('legend')

      expect(fieldset).toHaveAttribute('aria-labelledby', legend.id)
      expect(legend).toHaveAttribute('id')

      delete MockComponent._formElement
    })

    it('should not include the help button in the fieldset name', () => {
      render(
        <FieldBlock
          label="Legend"
          labelDescription="Description"
          asFieldset
          help={{ title: 'Help title', content: 'Help content' }}
        >
          content
        </FieldBlock>
      )

      const fieldset = document.querySelector('fieldset')
      const labelledBy = fieldset
        .getAttribute('aria-labelledby')
        .split(' ')

      expect(labelledBy).toHaveLength(2)
      labelledBy.forEach((id) => {
        expect(document.getElementById(id)).toBeInTheDocument()
        expect(
          document.getElementById(id).querySelector('button')
        ).toBeNull()
      })
      expect(fieldset).toHaveAccessibleName('Legend Description')
    })

    it('should have role on fieldset when fieldsetRole is provided', () => {
      render(
        <FieldBlock label="Legend" asFieldset fieldsetRole="radiogroup">
          content
        </FieldBlock>
      )

      const fieldset = document.querySelector('fieldset')
      const legend = document.querySelector('legend')

      expect(fieldset).toHaveAttribute('aria-labelledby', legend.id)
      expect(fieldset).toHaveAttribute('role', 'radiogroup')
      expect(legend).toHaveAttribute('id')
    })

    it('should not have role on fieldset when fieldsetRole is not provided', () => {
      render(
        <FieldBlock label="Legend" asFieldset>
          content
        </FieldBlock>
      )

      const fieldset = document.querySelector('fieldset')
      const legend = document.querySelector('legend')

      expect(fieldset).toHaveAttribute('aria-labelledby', legend.id)
      expect(fieldset).not.toHaveAttribute('role')
      expect(legend).toHaveAttribute('id')
    })
  })

  it('should support "layout" property', () => {
    render(<FieldBlock layout="horizontal">content</FieldBlock>)

    const element = document.querySelector('.dnb-forms-field-block__grid')

    expect(element.classList).toContain(
      'dnb-forms-field-block--layout-horizontal'
    )
    expect(element.classList).not.toContain(
      'dnb-forms-field-block--layout-vertical'
    )
  })

  describe('layoutOptions', () => {
    it('should support width in "layoutOptions" property', () => {
      render(
        <FieldBlock layoutOptions={{ width: 'medium' }}>
          content
        </FieldBlock>
      )

      const mainElement = document.querySelector('.dnb-forms-field-block')

      expect(mainElement).toHaveStyle(
        '--dnb-forms-field-block-layout-width-min: var(--forms-field-width--medium);'
      )
      expect(mainElement).toHaveStyle(
        '--dnb-forms-field-block-layout-width-max: var(--forms-field-width--medium);'
      )
    })

    it('should support rem value in "layoutOptions" property', () => {
      render(
        <FieldBlock layoutOptions={{ width: '4rem' }}>content</FieldBlock>
      )

      const mainElement = document.querySelector('.dnb-forms-field-block')

      expect(mainElement).toHaveStyle(
        '--dnb-forms-field-block-layout-width-min: 4rem;'
      )
      expect(mainElement).toHaveStyle(
        '--dnb-forms-field-block-layout-width-max: 4rem;'
      )
    })

    it('should support minWidth in "layoutOptions" property', () => {
      const { rerender } = render(
        <FieldBlock layoutOptions={{ minWidth: 'medium' }}>
          content
        </FieldBlock>
      )

      const mainElement = document.querySelector('.dnb-forms-field-block')

      expect(mainElement).toHaveStyle(
        '--dnb-forms-field-block-layout-width-min: var(--forms-field-width--medium);'
      )
      expect(mainElement).not.toHaveStyle(
        '--dnb-forms-field-block-layout-width-max: var(--forms-field-width--medium);'
      )

      rerender(
        <FieldBlock layoutOptions={{ maxWidth: 'medium' }}>
          content
        </FieldBlock>
      )

      expect(mainElement).not.toHaveStyle(
        '--dnb-forms-field-block-layout-width-min: var(--forms-field-width--medium);'
      )
      expect(mainElement).toHaveStyle(
        '--dnb-forms-field-block-layout-width-max: var(--forms-field-width--medium);'
      )
    })

    it('should "layoutOptions" in Field.String', () => {
      render(<Field.String layoutOptions={{ width: 'large' }} />)

      const mainElement = document.querySelector('.dnb-forms-field-block')

      expect(mainElement).toHaveStyle(
        '--dnb-forms-field-block-layout-width-min: var(--forms-field-width--large);'
      )
      expect(mainElement).toHaveStyle(
        '--dnb-forms-field-block-layout-width-max: var(--forms-field-width--large);'
      )
    })

    it('should "layoutOptions" in Field.Number', () => {
      render(<Field.Number layoutOptions={{ width: 'large' }} />)

      const mainElement = document.querySelector('.dnb-forms-field-block')

      expect(mainElement).toHaveStyle(
        '--dnb-forms-field-block-layout-width-min: var(--forms-field-width--large);'
      )
      expect(mainElement).toHaveStyle(
        '--dnb-forms-field-block-layout-width-max: var(--forms-field-width--large);'
      )
    })
  })

  it('should support "width" property', () => {
    const { rerender } = render(
      <FieldBlock width="medium">content</FieldBlock>
    )

    const element = document.querySelector('.dnb-forms-field-block')

    expect(element.classList).toContain(
      'dnb-forms-field-block--width-medium'
    )

    rerender(<FieldBlock width="large">content</FieldBlock>)

    expect(element.classList).toContain(
      'dnb-forms-field-block--width-large'
    )
  })

  it('should support "contentWidth" property', () => {
    const { rerender } = render(
      <FieldBlock contentWidth="medium">content</FieldBlock>
    )

    const element = document.querySelector(
      '.dnb-forms-field-block__contents'
    )

    expect(element.classList).toContain(
      'dnb-forms-field-block__contents--width-medium'
    )

    rerender(<FieldBlock contentWidth="large">content</FieldBlock>)

    expect(element.classList).toContain(
      'dnb-forms-field-block__contents--width-large'
    )
  })

  it('should support custom "width"', () => {
    render(<FieldBlock width="4rem">content</FieldBlock>)

    const mainElement = document.querySelector('.dnb-forms-field-block')

    expect(mainElement.classList).toContain(
      'dnb-forms-field-block--width-custom'
    )
    expect(mainElement).toHaveStyle('--dnb-forms-field-block-width: 4rem;')
  })

  it('should keep a custom "width" when a style is given', () => {
    render(
      <FieldBlock width="4rem" style={{ marginTop: '1rem' }}>
        content
      </FieldBlock>
    )

    const mainElement = document.querySelector('.dnb-forms-field-block')

    expect(mainElement).toHaveStyle('--dnb-forms-field-block-width: 4rem;')
    expect(mainElement.getAttribute('style')).toContain('margin-top: 1rem')
  })

  it('should support custom "contentWidth"', () => {
    render(<FieldBlock contentWidth="4rem">content</FieldBlock>)

    const mainElement = document.querySelector('.dnb-forms-field-block')
    const contentsElement = mainElement.querySelector(
      '.dnb-forms-field-block__contents'
    )

    expect(contentsElement.classList).toContain(
      'dnb-forms-field-block__contents--width-custom'
    )
    expect(mainElement).toHaveStyle(
      '--dnb-forms-field-block-content-width: 4rem;'
    )
  })

  it('should support "contentClassName" property', () => {
    render(
      <FieldBlock contentClassName="custom-class">content</FieldBlock>
    )

    const element = document.querySelector(
      '.dnb-forms-field-block__contents'
    )

    expect(element.classList).toContain('custom-class')
  })

  it('should set hasError on provider', () => {
    let hasNestedError = false
    const MockComponent = (props) => {
      const { hasError } = useFieldProps(props)
      hasNestedError = hasError
      return null
    }

    const { rerender } = render(
      <FieldBlock error={new Error('FieldBlock error')}>
        <MockComponent />
      </FieldBlock>
    )

    expect(hasNestedError).toBeTruthy()

    rerender(
      <FieldBlock>
        <MockComponent />
      </FieldBlock>
    )

    expect(hasNestedError).toBeFalsy()
  })

  describe('FieldBlock with status', () => {
    const blockError = 'FieldBlock error'
    const blockWarning = 'FieldBlock warning'
    const blockInfo = 'FieldBlock info'
    const firstError = 'First error'

    describe('info prop', () => {
      it('should render a FormStatus correctly', () => {
        render(<FieldBlock info={blockInfo}>content</FieldBlock>)

        const element = document.querySelector('.dnb-form-status')

        expect(element).toBeInTheDocument()
        expect(element).toHaveClass('dnb-form-status--information')
        expect(element).toHaveClass('dnb-height-animation--is-visible')
        expect(element).toHaveTextContent(blockInfo)
      })

      it('should not update the FormStatus while typing when the message is unchanged', async () => {
        render(<Field.String info={blockInfo} />)

        const input = document.querySelector('input')
        await userEvent.type(input, 'a')

        // FormStatus measures the width of the contents when its children change
        const offsetWidth = vi.spyOn(
          HTMLElement.prototype,
          'offsetWidth',
          'get'
        )
        await userEvent.type(input, 'bc')

        expect(offsetWidth).not.toHaveBeenCalled()

        offsetWidth.mockRestore()
      })

      it('should render the given element', () => {
        render(
          <FieldBlock info={<strong>{blockInfo}</strong>}>
            content
          </FieldBlock>
        )

        const element = document.querySelector('.dnb-form-status')

        expect(element).toBeInTheDocument()
        expect(element).toHaveClass('dnb-form-status--information')
        expect(element).toHaveClass('dnb-height-animation--is-visible')
        expect(element).toHaveTextContent(blockInfo)
      })

      it('should render the given React component', () => {
        const MockComponent = () => <strong>{blockInfo}</strong>
        render(<FieldBlock info={<MockComponent />}>content</FieldBlock>)

        const element = document.querySelector('.dnb-form-status')

        expect(element).toBeInTheDocument()
        expect(element).toHaveClass('dnb-form-status--information')
        expect(element).toHaveClass('dnb-height-animation--is-visible')
        expect(element).toHaveTextContent(blockInfo)
      })

      it('should show and hide the message when info prop gets "undefined"', () => {
        const { rerender } = render(<FieldBlock info="message" />)

        expect(
          document.querySelector('.dnb-form-status')
        ).toBeInTheDocument()

        rerender(<FieldBlock info={undefined} />)

        expect(
          document.querySelector('.dnb-form-status')
        ).not.toBeInTheDocument()
      })

      it('should show and hide the message when info prop gets "undefined" (using Field.String in order to include useFieldProps)', () => {
        const { rerender } = render(<Field.String info="message" />)

        expect(
          document.querySelector('.dnb-form-status')
        ).toBeInTheDocument()

        rerender(<Field.String info={undefined} />)

        expect(
          document.querySelector('.dnb-form-status')
        ).not.toBeInTheDocument()
      })
    })

    describe('warning prop', () => {
      it('should render a FormStatus correctly', () => {
        render(<FieldBlock warning={blockWarning}>content</FieldBlock>)

        const element = document.querySelector('.dnb-form-status')

        expect(element).toBeInTheDocument()
        expect(element).toHaveClass('dnb-form-status--warning')
        expect(element).toHaveClass('dnb-height-animation--is-visible')
        expect(element).toHaveTextContent(blockWarning)
      })

      it('should render the given element', () => {
        render(
          <FieldBlock warning={<strong>{blockWarning}</strong>}>
            content
          </FieldBlock>
        )

        const element = document.querySelector('.dnb-form-status')

        expect(element).toBeInTheDocument()
        expect(element).toHaveClass('dnb-form-status--warning')
        expect(element).toHaveClass('dnb-height-animation--is-visible')
        expect(element).toHaveTextContent(blockWarning)
      })

      it('should show and hide the message when warning prop gets "undefined"', () => {
        const { rerender } = render(<FieldBlock warning="message" />)

        expect(
          document.querySelector('.dnb-form-status')
        ).toBeInTheDocument()

        rerender(<FieldBlock warning={undefined} />)

        expect(
          document.querySelector('.dnb-form-status')
        ).not.toBeInTheDocument()
      })

      it('should show and hide the message when warning prop gets "undefined" (using Field.String in order to include useFieldProps)', () => {
        const { rerender } = render(<Field.String warning="message" />)

        expect(
          document.querySelector('.dnb-form-status')
        ).toBeInTheDocument()

        rerender(<Field.String warning={undefined} />)

        expect(
          document.querySelector('.dnb-form-status')
        ).not.toBeInTheDocument()
      })
    })

    describe('error prop', () => {
      it('should render a FormStatus correctly', () => {
        render(
          <FieldBlock error={new Error(blockError)}>content</FieldBlock>
        )

        const element = document.querySelector('.dnb-form-status')

        expect(element).toBeInTheDocument()
        expect(element).toHaveClass('dnb-form-status--error')
        expect(element).toHaveClass('dnb-height-animation--is-visible')
        expect(element).toHaveTextContent(blockError)
      })

      it('should show and hide the message when error prop gets "undefined"', () => {
        const { rerender } = render(
          <FieldBlock error={new Error('message')} />
        )

        expect(
          document.querySelector('.dnb-form-status')
        ).toBeInTheDocument()

        rerender(<FieldBlock error={undefined} />)

        expect(
          document.querySelector('.dnb-form-status')
        ).not.toBeInTheDocument()
      })

      it('should show and hide the message when error prop gets "undefined" (using Field.String in order to include useFieldProps)', () => {
        const { rerender } = render(
          <Field.String error={new Error('message')} />
        )

        expect(
          document.querySelector('.dnb-form-status')
        ).toBeInTheDocument()

        rerender(<Field.String error={undefined} />)

        expect(
          document.querySelector('.dnb-form-status')
        ).not.toBeInTheDocument()
      })
    })

    describe('statusPosition prop', () => {
      it('should add status position class on FieldBlock', () => {
        render(
          <FieldBlock info={blockInfo} statusPosition="above">
            content
          </FieldBlock>
        )

        const element = document.querySelector('.dnb-forms-field-block')

        expect(element).toHaveClass(
          'dnb-forms-field-block--status-position-above'
        )
      })

      it.each([
        ['above', true],
        ['below', false],
      ] as const)(
        'should keep the DOM order of the status in line with statusPosition="%s"',
        (statusPosition, statusFirst) => {
          render(
            <Field.String
              info={blockInfo}
              statusPosition={statusPosition}
            />
          )

          const status = document.querySelector(
            '.dnb-forms-field-block__status'
          )
          const contents = document.querySelector(
            '.dnb-forms-field-block__contents'
          )

          expect(status).toHaveTextContent(blockInfo)
          expect(
            Boolean(
              status.compareDocumentPosition(contents) &
              Node.DOCUMENT_POSITION_FOLLOWING
            )
          ).toBe(statusFirst)
        }
      )

      it('should forward statusPosition in Field.String', () => {
        render(<Field.String info={blockInfo} statusPosition="above" />)

        const element = document.querySelector('.dnb-forms-field-block')

        expect(element).toHaveClass(
          'dnb-forms-field-block--status-position-above'
        )
      })
    })

    describe('summarize errors', () => {
      it('should summarize errors in one FormStatus component', () => {
        const MockComponent = () => {
          useFieldProps({
            required: true,
            validateInitially: true,
          })

          return null
        }

        render(
          <FieldBlock error={new Error('Error message')}>
            <MockComponent />
          </FieldBlock>
        )

        expect(document.querySelectorAll('.dnb-form-status')).toHaveLength(
          1
        )
        expect(
          document.querySelector('.dnb-form-status').textContent
        ).toBe(
          nb.Field.errorSummary + 'Error message' + nb.Field.errorRequired
        )
      })

      it('should summarize errors for nested FieldBlocks', () => {
        const nested = new Error('Nested')
        const outer = new Error('Outer')

        const MockComponent = () => {
          useFieldProps({
            id: 'unique',
            error: nested,
          })

          return <FieldBlock id="unique">content</FieldBlock>
        }

        render(
          <FieldBlock error={outer}>
            <MockComponent />
          </FieldBlock>
        )

        expect(document.querySelectorAll('.dnb-form-status')).toHaveLength(
          1
        )
        expect(
          document.querySelector('.dnb-form-status').textContent
        ).toBe(nb.Field.errorSummary + 'Outer' + 'Nested')
      })

      it('should not summarize errors when "disableStatusSummary" is true', () => {
        const nested = new Error('Nested')
        const outer = new Error('Outer')

        const MockComponent = () => {
          useFieldProps({
            id: 'unique',
            error: nested,
          })

          return <FieldBlock id="unique">content</FieldBlock>
        }

        render(
          <FieldBlock error={outer} disableStatusSummary>
            <MockComponent />
          </FieldBlock>
        )

        expect(document.querySelectorAll('.dnb-form-status')).toHaveLength(
          2
        )
        // The status is rendered after the contents
        expect(
          document.querySelectorAll('.dnb-form-status')[0].textContent
        ).toBe('Nested')
        expect(
          document.querySelectorAll('.dnb-form-status')[1].textContent
        ).toBe('Outer')
      })

      it('should summarize errors when returned in onChangeValidator', () => {
        const firstError = 'Error message one'
        const secondError = 'Error message two'
        const onChangeValidator: Validator<string> = vi.fn(() => {
          return [new Error(firstError), new Error(secondError)]
        })

        render(
          <Field.String
            value="abc"
            onChangeValidator={onChangeValidator}
            validateInitially
          />
        )

        expect(
          document.querySelector('.dnb-form-status').textContent
        ).toBe(nb.Field.errorSummary + firstError + secondError)
      })

      it('should summarize errors when returned in onBlurValidator', () => {
        const firstError = 'Error message one'
        const secondError = 'Error message two'
        const onBlurValidator: Validator<string> = vi.fn(() => {
          return [new Error(firstError), new Error(secondError)]
        })

        render(
          <Field.String
            value="abc"
            onBlurValidator={onBlurValidator}
            validateInitially
          />
        )

        expect(
          document.querySelector('.dnb-form-status').textContent
        ).toBe(nb.Field.errorSummary + firstError + secondError)
      })

      it('should summarize errors when returned in async onChangeValidator', async () => {
        const firstError = 'Error message one'
        const secondError = 'Error message two'
        const onChangeValidator: Validator<string> = vi.fn(async () => {
          return [new Error(firstError), new Error(secondError)]
        })

        render(
          <Field.String
            value="abc"
            onChangeValidator={onChangeValidator}
            validateInitially
          />
        )

        await waitFor(() => {
          expect(
            document.querySelector('.dnb-form-status').textContent
          ).toBe(nb.Field.errorSummary + firstError + secondError)
        })
      })

      it('should summarize errors when returned in async onBlurValidator', async () => {
        const firstError = 'Error message one'
        const secondError = 'Error message two'
        const onBlurValidator: Validator<string> = vi.fn(async () => {
          return [new Error(firstError), new Error(secondError)]
        })

        render(
          <Field.String
            value="abc"
            onBlurValidator={onBlurValidator}
            validateInitially
          />
        )

        await waitFor(() => {
          expect(
            document.querySelector('.dnb-form-status').textContent
          ).toBe(nb.Field.errorSummary + firstError + secondError)
        })
      })

      it('should update error message when onBlurValidator returns array with different errors', async () => {
        const firstError = 'first error'
        const secondError = 'second error'
        const firstReturn = [new Error(firstError)]
        const secondReturn = [
          new Error(firstError),
          new Error(secondError),
        ]

        let count = 0
        const onBlurValidator: Validator<string> = () => {
          count++
          if (count > 1) {
            return secondReturn
          }
          return firstReturn
        }

        render(<Field.String onBlurValidator={onBlurValidator} />)

        const input = document.querySelector('input')

        await userEvent.type(input, '1')
        fireEvent.blur(input)

        expect(count).toBe(1)
        await waitFor(() => {
          expect(
            document.querySelector('.dnb-form-status').textContent
          ).toBe(firstError)
        })

        fireEvent.blur(input)
        await new Promise((resolve) => setTimeout(resolve, 100))

        expect(count).toBe(2)

        await waitFor(() => {
          expect(
            document.querySelector('.dnb-form-status').textContent
          ).toBe(nb.Field.errorSummary + firstError + secondError)
        })
      })
    })

    describe('FormStatus with animation', () => {
      initializeTestSetup()

      const nodeEnv = process.env.NODE_ENV

      beforeEach(() => {
        process.env.NODE_ENV = 'development'
      })

      // Restore it, so later tests in this file still run in test mode
      afterEach(() => {
        process.env.NODE_ENV = nodeEnv
      })

      it('should have enabled animation', () => {
        const { rerender } = render(<FieldBlock>content</FieldBlock>)

        rerender(
          <FieldBlock error={new Error(blockError)}>content</FieldBlock>
        )

        const element = document.querySelector('.dnb-form-status')

        expect(element).toHaveClass('dnb-height-animation--animating')

        runAnimation()

        expect(element).not.toHaveClass('dnb-height-animation--animating')
      })

      it('should animate on show and hide the message', () => {
        const { rerender } = render(<FieldBlock>content</FieldBlock>)

        rerender(
          <FieldBlock error={new Error(blockError)}>content</FieldBlock>
        )

        const element = document.querySelector('.dnb-form-status')

        expect(element).toHaveClass('dnb-height-animation--animating')

        simulateAnimationEnd()

        expect(element).not.toHaveClass('dnb-height-animation--animating')

        rerender(<FieldBlock>content</FieldBlock>)

        expect(element).toHaveClass('dnb-height-animation--animating')

        simulateAnimationEnd()

        expect(document.querySelector('.dnb-form-status')).toBeNull()
      })

      it('should disable animation when process.env.NODE_ENV is test', () => {
        process.env.NODE_ENV = 'test'

        const { rerender } = render(<FieldBlock>content</FieldBlock>)

        rerender(
          <FieldBlock error={new Error(blockError)}>content</FieldBlock>
        )

        const element = document.querySelector('.dnb-form-status')

        expect(element).not.toHaveClass('dnb-height-animation--animating')
      })

      it('should disable animation when globalThis.IS_TEST is true', () => {
        globalThis.IS_TEST = true

        const { rerender } = render(<FieldBlock>content</FieldBlock>)

        rerender(
          <FieldBlock error={new Error(blockError)}>content</FieldBlock>
        )

        const element = document.querySelector('.dnb-form-status')

        expect(element).not.toHaveClass('dnb-height-animation--animating')
      })
    })

    it('should use given id for aria-describedby and else forId', () => {
      const { rerender } = render(
        <FieldBlock id="unique" error={new Error(firstError)}>
          content
        </FieldBlock>
      )

      const status = document.querySelector('.dnb-form-status')
      expect(status).toHaveAttribute('id', 'unique-form-status--error')

      rerender(
        <FieldBlock forId="forId" error={new Error(firstError)}>
          content
        </FieldBlock>
      )

      expect(status).toHaveAttribute('id', 'forId-form-status--error')

      rerender(
        <FieldBlock
          id="unique"
          forId="forId"
          error={new Error(firstError)}
        >
          content
        </FieldBlock>
      )

      expect(status).toHaveAttribute('id', 'unique-form-status--error')
    })

    // The server does not show an error that the field shows only after
    // its first validation. The summary can hydrate after the field has
    // shown it, so it must hydrate without it.
    it.each([
      [
        'required',
        <Field.String
          key="required"
          id="field"
          required
          validateInitially
        />,
      ],
      [
        'pattern',
        <Field.String
          key="pattern"
          id="field"
          value="x"
          pattern="^[0-9]+$"
          validateInitially
        />,
      ],
    ])(
      'should hydrate without a mismatch when %s is validated initially',
      async (_, element) => {
        const container = document.createElement('div')
        container.innerHTML = renderToString(element)
        document.body.appendChild(container)
        expect(container.querySelector('.dnb-form-status')).toBeNull()

        const onRecoverableError = vi.fn()
        const { unmount } = render(element, {
          container,
          hydrate: true,
          onRecoverableError,
        })
        await waitFor(() => {
          expect(
            container.querySelector('.dnb-form-status--error')
          ).toBeInTheDocument()
        })

        expect(onRecoverableError).not.toHaveBeenCalled()
        expect(container.querySelector('input')).toHaveAttribute(
          'aria-describedby',
          'field-form-status--error'
        )
        unmount()
        container.remove()
      }
    )

    it('should not show the messages of a field in another hydrated root', () => {
      // Roots that hydrate without an identifierPrefix get the same ids
      const hydrate = (element: ReactElement) => {
        const container = document.createElement('div')
        container.innerHTML = renderToString(element)
        document.body.appendChild(container)
        render(element, { container, hydrate: true })
        return container
      }

      const first = hydrate(
        <Field.String label="First" warning="Warning" />
      )
      const second = hydrate(
        <Field.Composition label="Second">
          <Field.String label="Street" />
        </Field.Composition>
      )

      expect(first.querySelector('.dnb-form-status')).toHaveTextContent(
        'Warning'
      )
      expect(second.querySelector('.dnb-form-status')).toBeNull()
    })

    it.each([
      [
        'the summary heading',
        () => [new Error('First'), new Error('Second')],
        nb.Field.errorSummary + 'First' + 'Second',
        en.Field.errorSummary + 'First' + 'Second',
      ],
      [
        'a message that the field translates',
        () => new FormError('Field.errorRequired'),
        nb.Field.errorRequired,
        en.Field.errorRequired,
      ],
      [
        'a message from the app',
        (canUseDOM: boolean) => new Error(canUseDOM ? 'English' : 'Norsk'),
        'Norsk',
        'English',
      ],
    ])(
      'should hydrate %s with the server locale when the locale changes after mount',
      async (_, getError, serverText, clientText) => {
        const App = () => {
          const canUseDOM = useCanUseDOM()

          return (
            <SharedProvider locale={canUseDOM ? 'en-GB' : 'nb-NO'}>
              <Field.String label="Label" error={getError(canUseDOM)} />
            </SharedProvider>
          )
        }
        const container = document.createElement('div')
        container.innerHTML = renderToString(<App />)
        document.body.appendChild(container)
        expect(
          container.querySelector('.dnb-form-status--error')
        ).toHaveTextContent(serverText)

        const onRecoverableError = vi.fn()
        const { unmount } = render(<App />, {
          container,
          hydrate: true,
          onRecoverableError,
        })
        await waitFor(() => {
          expect(
            container.querySelector('.dnb-form-status--error')
          ).toHaveTextContent(clientText)
        })

        expect(onRecoverableError).not.toHaveBeenCalled()
        unmount()
        container.remove()
      }
    )

    it('should hydrate the messages of a nested block with the server text when they change after mount', async () => {
      const App = () => {
        const canUseDOM = useCanUseDOM()

        return (
          <FieldBlock>
            <FieldBlock warning={canUseDOM ? 'English' : 'Norsk'}>
              content
            </FieldBlock>
          </FieldBlock>
        )
      }
      const container = document.createElement('div')
      container.innerHTML = renderToString(<App />)
      document.body.appendChild(container)
      expect(
        container.querySelector('.dnb-form-status--warning')
      ).toHaveTextContent('Norsk')

      const onRecoverableError = vi.fn()
      const { unmount } = render(<App />, {
        container,
        hydrate: true,
        onRecoverableError,
      })
      await waitFor(() => {
        expect(
          container.querySelector('.dnb-form-status--warning')
        ).toHaveTextContent('English')
      })

      expect(onRecoverableError).not.toHaveBeenCalled()
      unmount()
      container.remove()
    })

    it.each([
      [
        'a field',
        (warning: string) => (
          <Field.String label="Label" warning={warning} />
        ),
      ],
      [
        'a field block',
        (warning: string) => (
          <FieldBlock id="client-only" warning={warning}>
            content
          </FieldBlock>
        ),
      ],
      [
        'a nested field block',
        (warning: string) => (
          <FieldBlock id="outer">
            <FieldBlock id="client-only" warning={warning}>
              content
            </FieldBlock>
          </FieldBlock>
        ),
      ],
    ])(
      'should hydrate %s with a message that is only rendered in the browser',
      async (_, renderElement) => {
        const App = () => {
          const canUseDOM = useCanUseDOM()

          return renderElement(canUseDOM ? 'Message' : undefined)
        }
        const container = document.createElement('div')
        container.innerHTML = renderToString(<App />)
        document.body.appendChild(container)
        expect(container.querySelector('.dnb-form-status')).toBeNull()

        const onRecoverableError = vi.fn()
        const { unmount } = render(<App />, {
          container,
          hydrate: true,
          onRecoverableError,
        })
        await waitFor(() => {
          expect(
            container.querySelector('.dnb-form-status--warning')
          ).toHaveTextContent('Message')
        })

        expect(onRecoverableError).not.toHaveBeenCalled()
        unmount()
        container.remove()
      }
    )
  })

  describe('fieldState', () => {
    it('should show indicator when fieldState is set to pending', async () => {
      render(
        <FieldBlock fieldState="pending">
          <MockComponent />
        </FieldBlock>
      )

      const elements = document.querySelectorAll(
        '.dnb-forms-submit-indicator-glow__status'
      )
      expect(elements).toHaveLength(1)
      expect(elements[0]).toHaveClass(
        'dnb-forms-submit-indicator-glow__status--state-pending'
      )

      const content = document.querySelector(
        '.dnb-forms-field-block__contents'
      )
      expect(content).toHaveClass(
        'dnb-indicator-border-glow',
        'dnb-indicator-border-glow--active'
      )
    })

    it('keeps the glow on the pending field in a group', async () => {
      let finishValidation: (value: undefined) => void
      const onChangeValidator: Validator<string> = () =>
        new Promise((resolve) => {
          finishValidation = resolve
        })

      render(
        <Form.Handler>
          <FieldBlock>
            <Field.String
              path="/first"
              onChangeValidator={onChangeValidator}
            />
            <Field.String path="/second" />
          </FieldBlock>
        </Form.Handler>
      )

      fireEvent.change(document.querySelector('input'), {
        target: { value: '1' },
      })

      const [group, first, second] = document.querySelectorAll(
        '.dnb-forms-field-block__contents'
      )
      const activeClass = 'dnb-indicator-border-glow--active'
      await waitFor(() => expect(first).toHaveClass(activeClass))
      const groupStatus = group.parentElement.querySelector(
        ':scope > .dnb-forms-submit-indicator-glow__status'
      )
      expect(groupStatus).toHaveClass(
        'dnb-forms-submit-indicator-glow__status--state-pending'
      )
      expect(group).not.toHaveClass(activeClass)
      expect(second).not.toHaveClass(activeClass)

      finishValidation(undefined)
      await waitFor(() => expect(first).not.toHaveClass(activeClass))
    })

    it('should not show visual indicator when fieldState is set to pending', async () => {
      render(
        <FieldBlock fieldState="pending">
          <MockComponent />
        </FieldBlock>
      )

      const element = document.querySelector('.dnb-forms-submit-indicator')

      expect(element).toBeNull()
      expect(
        document.querySelectorAll('.dnb-forms-submit-indicator__content b')
      ).toHaveLength(0)
    })

    it('should show indicator two (2) times when nested', async () => {
      render(
        <FieldBlock fieldState="pending">
          <FieldBlock fieldState="pending">content</FieldBlock>
        </FieldBlock>
      )

      const elements = document.querySelectorAll(
        '.dnb-forms-submit-indicator-glow__status'
      )
      expect(elements).toHaveLength(2)
      expect(elements[0]).toHaveClass(
        'dnb-forms-submit-indicator-glow__status--state-pending'
      )
      expect(elements[1]).toHaveClass(
        'dnb-forms-submit-indicator-glow__status--state-pending'
      )
    })

    it('should show indicator two (2) times when nested with useFieldProps', async () => {
      const onChange = vi.fn(async () => {
        await wait(10)
        return null
      })
      const MockComponent = () => {
        const { id, handleChange } = useFieldProps({
          onChange,
        })

        return (
          <FieldBlock id={id}>
            <input type="text" onChange={handleChange} />
          </FieldBlock>
        )
      }

      render(
        <FieldBlock>
          <MockComponent />
        </FieldBlock>
      )

      const elements = document.querySelectorAll(
        '.dnb-forms-submit-indicator-glow__status'
      )
      expect(elements).toHaveLength(2)

      await waitFor(() => {
        expect(elements[0].className).not.toContain(
          'dnb-forms-submit-indicator-glow__status--state-'
        )
        expect(elements[1].className).not.toContain(
          'dnb-forms-submit-indicator-glow__status--state-'
        )
      })

      // Use fireEvent to trigger the onChange event faster than userEvent
      fireEvent.change(document.querySelector('input'), {
        target: { value: '1' },
      })

      expect(elements[0]).toHaveClass(
        'dnb-forms-submit-indicator-glow__status--state-pending'
      )
      expect(elements[1]).toHaveClass(
        'dnb-forms-submit-indicator-glow__status--state-pending'
      )

      await waitFor(() => {
        expect(elements[0]).toHaveClass(
          'dnb-forms-submit-indicator-glow__status--state-complete'
        )
      })
      await waitFor(() => {
        expect(elements[1]).toHaveClass(
          'dnb-forms-submit-indicator-glow__status--state-complete'
        )
      })
    })
  })

  describe('help', () => {
    it('should render content when open is true', async () => {
      render(
        <FieldBlock
          label="Label"
          help={{
            open: true,
            title: 'Help title',
            content: '\nHelp content',
          }}
        >
          <MockComponent />
        </FieldBlock>
      )

      const element = document.querySelector('.dnb-help-button__content')
      expect(element).toBeInTheDocument()
      expect(element.textContent).toBe('Help title\nHelp content')
    })

    it('should open on click', async () => {
      render(
        <FieldBlock
          label="Label"
          help={{
            title: 'Help title',
            content: '\nHelp content',
          }}
        >
          <MockComponent />
        </FieldBlock>
      )

      fireEvent.click(document.querySelector('button'))

      const element = document.querySelector('.dnb-help-button__content')
      expect(element).toBeInTheDocument()
      expect(
        document.querySelector('.dnb-help-button__content')
      ).toHaveTextContent('Help title Help content')
    })

    it('should close on click', async () => {
      render(
        <FieldBlock
          label="Label"
          help={{
            title: 'Help title',
            content: '\nHelp content',
          }}
        >
          <MockComponent />
        </FieldBlock>
      )

      fireEvent.click(document.querySelector('button'))

      {
        const element = document.querySelector('.dnb-help-button__content')
        expect(element).toBeInTheDocument()
        expect(
          document.querySelector('.dnb-help-button__content')
        ).toHaveTextContent('Help title Help content')
      }

      fireEvent.click(document.querySelector('button'))

      const element = document.querySelector('.dnb-help-button__content')
      expect(element).not.toBeInTheDocument()
    })

    it.each([
      [
        'the disabled prop',
        <Field.String
          key="prop"
          label="Label"
          help={{ title: 'Help title', content: 'Help content' }}
          disabled
        />,
      ],
      [
        'Form.Handler disabled',
        <Form.Handler key="handler" disabled>
          <Field.String
            label="Label"
            help={{ title: 'Help title', content: 'Help content' }}
          />
        </Form.Handler>,
      ],
      [
        'Field.Provider disabled',
        <Field.Provider key="provider" disabled>
          <Field.String
            label="Label"
            help={{ title: 'Help title', content: 'Help content' }}
          />
        </Field.Provider>,
      ],
    ])('should open when the field is disabled by %s', (_, element) => {
      render(element)

      const button = document.querySelector('button.dnb-help-button')

      expect(document.querySelector('input')).toBeDisabled()
      expect(button).not.toBeDisabled()

      fireEvent.click(button)

      expect(
        document.querySelector('.dnb-help-button__content')
      ).toHaveTextContent('Help content')
    })

    it('should have correct id', async () => {
      render(
        <FieldBlock
          id="unique"
          label="Label"
          help={{
            open: true,
            title: 'Help title',
            content: '\nHelp content',
          }}
        >
          <MockComponent />
        </FieldBlock>
      )

      {
        const element = document.querySelector('.dnb-help-button__content')
        expect(element).toBeInTheDocument()
        expect(document.querySelector('button').getAttribute('id')).toBe(
          'unique-help'
        )
      }
      {
        const element = document.querySelector('.dnb-help-button__content')
        expect(element).toBeInTheDocument()
        expect(
          document.querySelector('.dnb-section').getAttribute('id')
        ).toBe('unique-help-content')
      }
    })

    it('should have aria-controls', async () => {
      render(
        <FieldBlock
          id="unique"
          label="Label"
          help={{
            open: true,
            title: 'Help title',
            content: '\nHelp content',
          }}
        >
          <MockComponent />
        </FieldBlock>
      )

      const element = document.querySelector('.dnb-help-button__content')
      expect(element).toBeInTheDocument()
      expect(
        document.querySelector('button').getAttribute('aria-controls')
      ).toBe('unique-help-content')
    })

    describe('title', () => {
      it('should render correctly', async () => {
        render(
          <FieldBlock
            label="Label"
            help={{
              title: 'Help title',
            }}
          >
            <MockComponent />
          </FieldBlock>
        )

        await userEvent.click(document.querySelector('button'))

        const element = document.querySelector('.dnb-section')
        expect(element).toBeInTheDocument()
        expect(element.textContent).toBe('Help title')
      })

      it('should render correctly with content', async () => {
        render(
          <FieldBlock
            label="Label"
            help={{
              title: 'Help title',
              content: '\nHelp content',
            }}
          >
            <MockComponent />
          </FieldBlock>
        )

        await userEvent.click(document.querySelector('button'))

        const element = document.querySelector('.dnb-help-button__content')
        expect(element).toBeInTheDocument()
        expect(element.textContent).toBe('Help title\nHelp content')
      })
    })

    describe('content', () => {
      it('should render correctly', async () => {
        render(
          <FieldBlock
            label="Label"
            help={{
              content: 'Help content',
            }}
          >
            <MockComponent />
          </FieldBlock>
        )

        await userEvent.click(document.querySelector('button'))

        const element = document.querySelector('.dnb-help-button__content')
        expect(element).toBeInTheDocument()
        expect(element.textContent).toBe('Help content')
      })
    })
  })

  describe('ARIA accessibility', () => {
    it('should validate with ARIA rules when using fieldset', async () => {
      const Comp = render(
        <FieldBlock label="Legend" asFieldset>
          <MockComponent label="Label" id="input-1" />
          <MockComponent label="Label" id="input-2" />
        </FieldBlock>
      )
      expect(await axeComponent(Comp)).toHaveNoViolations()
    })

    it('should validate with ARIA rules when not using fieldset', async () => {
      const Comp = render(
        <FieldBlock label="Legend">
          <MockComponent label="Label" id="input-1" />
        </FieldBlock>
      )
      expect(await axeComponent(Comp)).toHaveNoViolations()
    })
  })
})

function MockComponent({ label = null, id = null }) {
  return (
    <>
      {label && <label htmlFor={id}>{label}</label>}
      <input id={id} />
    </>
  )
}
MockComponent._formElement = null
