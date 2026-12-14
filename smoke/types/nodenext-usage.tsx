// In a Node.js ES module project, the package must have real types, not `any`.
import { Button } from '@dnb/eufemia'
import { Field, Form } from '@dnb/eufemia/extensions/forms/index.js'

export const form = (
  <Form.Handler>
    <Field.String path="/name" />
    <Button text="Send" type="submit" />
  </Form.Handler>
)

// @ts-expect-error Fails when Button has no types.
export const misuse = <Button notAProp />
