import { Field, Form, Iterate, Value, Wizard } from '../..'
import { Lead } from '../../../../elements'
import type { Translation } from './ChildrenWithAgeTranslations'
import { translations } from './ChildrenWithAgeTranslations'
import type { SectionProps } from '../../Form/Section'
import {
  omitSpacingProps,
  pickSpacingProps,
} from '../../../../components/flex/utils'
import type { SpacingProps } from '../../../../shared/types'
import withComponentMarkers from '../../../../shared/helpers/withComponentMarkers'

type Mode = 'edit' | 'summary'
type Variant = Array<'joint-responsibility' | 'daycare'>

export type ChildrenWithAgeProps = SectionProps & {
  /**
   * `summary` for a `Value.*` version, `edit` for an editable field version. Defaults to `edit`.
   */
  mode?: Mode
  /**
   * Enables additional questions. Can contain `joint-responsibility` and `daycare`.
   */
  enableAdditionalQuestions?: Variant
  /**
   * If defined, a `Wizard.EditButton` will be shown.
   */
  toWizardStep?: number
} & SpacingProps

const maximumChildren = 9

export default function ChildrenWithAge({
  mode,
  enableAdditionalQuestions,
  toWizardStep,
  ...props
}: ChildrenWithAgeProps) {
  const spacingProps = pickSpacingProps<ChildrenWithAgeProps>(props)
  const restProps = omitSpacingProps(props)
  return (
    <Form.Section translations={translations} required {...restProps}>
      {mode === 'summary' ? (
        <SummaryContainer
          toWizardStep={toWizardStep}
          spacingProps={spacingProps}
          enableAdditionalQuestions={enableAdditionalQuestions}
        />
      ) : (
        <EditContainer
          enableAdditionalQuestions={enableAdditionalQuestions}
          spacingProps={spacingProps}
        />
      )}
    </Form.Section>
  )
}

function EditContainer({
  spacingProps,
  enableAdditionalQuestions,
}: ChildrenWithAgeProps & {
  spacingProps?: SpacingProps
}) {
  const tr = Form.useTranslation<Translation>()

  const { getValue } = Form.useData()
  const hasChildren = getValue('/hasChildren') === true

  return (
    <Form.Card {...spacingProps}>
      <Lead>{tr.ChildrenWithAge.hasChildren.title}</Lead>

      <Field.Boolean
        path="/hasChildren"
        label={tr.ChildrenWithAge.hasChildren.fieldLabel}
        variant="buttons"
        errorMessages={{
          'Field.errorRequired': tr.ChildrenWithAge.hasChildren.required,
        }}
      />

      <Form.Visibility pathTrue="/hasChildren" animate>
        <Field.Number
          path="/countChildren"
          label={tr.ChildrenWithAge.countChildren.fieldLabel}
          errorMessages={{
            'NumberField.errorMinimum':
              tr.ChildrenWithAge.countChildren.required,
            'Field.errorRequired':
              tr.ChildrenWithAge.countChildren.required,
          }}
          defaultValue={1}
          width="small"
          showStepControls
          minimum={1}
          maximum={maximumChildren}
          decimalLimit={0}
          allowNegative={false}
        />

        <Iterate.Array
          path="/children"
          countPath="/countChildren"
          countPathLimit={maximumChildren}
          animate
        >
          <Field.Number
            itemPath="/age"
            label={tr.ChildrenWithAge.childrenAge.fieldLabel}
            errorMessages={{
              'Field.errorRequired':
                tr.ChildrenWithAge.childrenAge.required,
            }}
            width="small"
            minimum={0}
            maximum={17}
            decimalLimit={0}
            allowNegative={false}
          />
        </Iterate.Array>
      </Form.Visibility>

      {enableAdditionalQuestions?.includes('daycare') && (
        <Form.Visibility pathTrue="/hasChildren" animate>
          <Field.Boolean
            path="/usesDaycare"
            label={tr.ChildrenWithAge.usesDaycare.fieldLabel}
            variant="buttons"
            errorMessages={{
              'Field.errorRequired':
                tr.ChildrenWithAge.usesDaycare.required,
            }}
            help={{
              title: tr.ChildrenWithAge.usesDaycare.fieldLabel,
              content: tr.renderMessage(
                tr.ChildrenWithAge.usesDaycare.helpText
              ),
            }}
          />
        </Form.Visibility>
      )}

      {enableAdditionalQuestions?.includes('daycare') && hasChildren && (
        <Form.Visibility pathTrue="/usesDaycare" animate>
          <Field.Currency
            path="/daycareExpenses"
            label={tr.ChildrenWithAge.dayCareExpenses.fieldLabel}
            errorMessages={{
              'Field.errorRequired':
                tr.ChildrenWithAge.dayCareExpenses.required,
            }}
            minimum={1}
            maximum={1000000}
            decimalLimit={0}
            allowNegative={false}
          />
        </Form.Visibility>
      )}

      {enableAdditionalQuestions?.includes('joint-responsibility') && (
        <Form.Visibility pathTrue="/hasChildren" animate>
          <Field.Boolean
            path="/hasJointResponsibility"
            label={tr.ChildrenWithAge.hasJointResponsibility.fieldLabel}
            variant="buttons"
            errorMessages={{
              'Field.errorRequired':
                tr.ChildrenWithAge.hasJointResponsibility.required,
            }}
          />
        </Form.Visibility>
      )}

      {enableAdditionalQuestions?.includes('joint-responsibility') &&
        hasChildren && (
          <Form.Visibility pathTrue="/hasJointResponsibility" animate>
            <Field.Currency
              path="/jointResponsibilityExpenses"
              label={
                tr.ChildrenWithAge.jointResponsibilityExpenses.fieldLabel
              }
              errorMessages={{
                'Field.errorRequired':
                  tr.ChildrenWithAge.jointResponsibilityExpenses.required,
              }}
              minimum={1}
              maximum={1000000}
              decimalLimit={0}
              allowNegative={false}
            />
          </Form.Visibility>
        )}
    </Form.Card>
  )
}

function SummaryContainer({
  spacingProps,
  toWizardStep,
}: ChildrenWithAgeProps & {
  spacingProps?: SpacingProps
}) {
  const tr = Form.useTranslation<Translation>()

  return (
    <Form.Card {...spacingProps}>
      <Lead>{tr.ChildrenWithAge.hasChildren.title}</Lead>

      <Value.SummaryList>
        <Value.Boolean
          path="/hasChildren"
          label={tr.ChildrenWithAge.hasChildren.fieldLabel}
        />
        <Form.Visibility pathTrue="/hasChildren">
          <Value.Number
            path="/countChildren"
            label={tr.ChildrenWithAge.countChildren.fieldLabel}
            suffix={tr.ChildrenWithAge.countChildren.suffix}
            maximum={maximumChildren}
          />
          <Iterate.Array path="/children">
            <Value.Number
              itemPath="/age"
              label={tr.ChildrenWithAge.childrenAge.fieldLabel}
              suffix={tr.ChildrenWithAge.childrenAge.suffix}
              defaultValue="–"
            />
          </Iterate.Array>
          <Form.Visibility pathDefined="/usesDaycare">
            <Value.Boolean
              label={tr.ChildrenWithAge.usesDaycare.fieldLabel}
              path="/usesDaycare"
            />
            <Form.Visibility pathTrue="/usesDaycare">
              <Value.Currency
                label={tr.ChildrenWithAge.dayCareExpenses.fieldLabel}
                path="/daycareExpenses"
                decimals={0}
              />
            </Form.Visibility>
          </Form.Visibility>

          <Form.Visibility pathDefined="/hasJointResponsibility">
            <Value.Boolean
              path="/hasJointResponsibility"
              label={tr.ChildrenWithAge.hasJointResponsibility.fieldLabel}
            />
            <Form.Visibility pathTrue="/hasJointResponsibility">
              <Value.Currency
                label={
                  tr.ChildrenWithAge.jointResponsibilityExpenses.fieldLabel
                }
                path="/jointResponsibilityExpenses"
                decimals={0}
              />
            </Form.Visibility>
          </Form.Visibility>
        </Form.Visibility>
      </Value.SummaryList>

      {typeof toWizardStep === 'number' ? (
        <Wizard.EditButton toStep={toWizardStep} />
      ) : null}
    </Form.Card>
  )
}

withComponentMarkers(ChildrenWithAge, { _supportsSpacingProps: true })
