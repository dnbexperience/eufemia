import ComponentBox from '../../../../../shared/tags/ComponentBox'
import { P } from '@dnb/eufemia/src'
import { Value } from '@dnb/eufemia/src/extensions/forms'

export const Empty = () => {
  return (
    <ComponentBox>
      <Value.Boolean showEmpty />
    </ComponentBox>
  )
}

export const Placeholder = () => {
  return (
    <ComponentBox>
      <Value.Boolean placeholder="The value was not filled in" />
    </ComponentBox>
  )
}

export const ValueTrue = () => {
  return (
    <ComponentBox socialPreview>
      <Value.Boolean value={true} />
    </ComponentBox>
  )
}

export const ValueFalse = () => {
  return (
    <ComponentBox>
      <Value.Boolean value={false} />
    </ComponentBox>
  )
}

export const Label = () => {
  return (
    <ComponentBox>
      <Value.Boolean label="Label text" showEmpty />
    </ComponentBox>
  )
}

export const LabelAndValue = () => {
  return (
    <ComponentBox>
      <Value.Boolean label="Label text" value={false} />
    </ComponentBox>
  )
}

export const Inline = () => {
  return (
    <ComponentBox>
      <P>
        This is before the component <Value.Boolean value={true} inline />{' '}
        This is after the component
      </P>
    </ComponentBox>
  )
}
