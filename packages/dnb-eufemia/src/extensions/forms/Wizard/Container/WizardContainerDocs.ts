import type { PropertiesTableProps } from '../../../../shared/types'

export const WizardContainerProperties: PropertiesTableProps = {
  id: {
    doc: 'A unique id to connect [Wizard.useStep](/web/forms/Wizard/useStep/) or the [location hooks](/web/forms/Wizard/location-hooks/) when used outside of the `Wizard.Container`.',
    type: 'string',
    status: 'optional',
  },
  initialActiveIndex: {
    doc: 'What step should show initially (defaults to `0` for the first one).',
    type: 'number',
    status: 'optional',
  },
  mode: {
    doc: 'How to show the wizard. Inherited from StepIndicator. Defaults to `strict`.',
    type: ['"static"', '"strict"', '"loose"'],
    status: 'optional',
  },
  omitScrollManagement: {
    doc: 'If set to `true`, the wizard will not scroll to its top when the user navigates to a different step.',
    type: 'boolean',
    status: 'optional',
  },
  omitFocusManagement: {
    doc: 'If set to `true`, the wizard will not set focus on the new step when the user navigates to a different step.',
    type: 'boolean',
    status: 'optional',
  },
  noAnimation: {
    doc: 'If set to `true`, the height animation on step change and list expansion will be omitted. Inherited from StepIndicator. Defaults to `false`.',
    type: 'boolean',
    status: 'optional',
  },
  keepInDOM: {
    doc: 'Determines if all steps should be kept in the DOM. Defaults to `false`.',
    type: 'boolean',
    status: 'optional',
  },
  prerenderFieldProps: {
    doc: 'If set to `true`, the wizard pre-renders all steps so the props of each field are available in the data context. Defaults to `true`.',
    type: 'boolean',
    status: 'optional',
  },
  validationMode: {
    doc: 'Determines if and how the validation will be bypassed.',
    type: ['"bypassOnNavigation"'],
    status: 'optional',
  },
  expandedInitially: {
    doc: 'Set to `true` to have the list be expanded initially. Defaults to `false`.',
    type: 'boolean',
    status: 'optional',
  },
  outset: {
    doc: 'Whether or not to break out (using negative margins) on larger screens. Same as `outset` in [Card](/web/components/card/properties). Defaults to `false`.',
    type: 'boolean',
    status: 'optional',
  },
  children: {
    doc: 'Contents (Step components).',
    type: 'React.ReactNode',
    status: 'required',
  },
  '[Space](/web/layout-and-typography/layout/space/properties)': {
    doc: 'Spacing properties like `top` or `bottom` are supported.',
    type: ['string', 'object'],
    status: 'optional',
  },
}

export const WizardContainerEvents: PropertiesTableProps = {
  onStepChange: {
    doc: 'Will be called when the user navigates to a different step, with step `index` as the first argument and `previous` or `next` (or `stepListModified` when a step gets replaced) as the second argument, and as the third parameter an options object containing `totalSteps`, a `preventNavigation` function, an `id` if given on the `Wizard.Step` and a `previousStep` object containing the previous `index` (and `id` if given on the `Wizard.Step`). When an async function is provided, it will show an indicator during the step change, on the Previous button when going back, on the Next button when going forward, and on the submit buttons when a submit moves to the next step. All form elements will be disabled during the submit. The indicator will be shown for a minimum of 1 second. Related Form.Handler properties: `minimumAsyncBehaviorTime` and `asyncSubmitTimeout`.',
    type: 'function',
    status: 'optional',
  },
  onStepEnter: {
    doc: 'Will be called when a step becomes active: once for the initial step, and each time a different step is shown. It gets the step `index` as the first argument, and as the second parameter an options object containing `totalSteps` and an `id` if given on the `Wizard.Step`. It is not called when the navigation is prevented, or when the step does not change. Useful for analytics.',
    type: 'function',
    status: 'optional',
  },
}
