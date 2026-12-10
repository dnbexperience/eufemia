import type { JSX, ReactNode } from 'react';
import type { ComponentProps } from '../../types';
import type { StackProps } from '../../../../components/flex/Stack';
import type { VisibleWhen } from '../../Form/Visibility';
export type WizardStepProps = ComponentProps & Omit<StackProps, 'layoutEngine'> & {
    /**
     * Select the internal Flex layout engine. Defaults to `css`. Use `legacy` as a temporary compatibility fallback for custom integrations that depend on the previous wrapper-based layout.
     * Default: `'css'`
     */
    layoutEngine?: StackProps['layoutEngine'];
    /**
     * A unique title of the step.
     */
    title?: ReactNode;
    /**
     * Will treat the step as non-navigable if set to `true`.
     */
    inactive?: boolean;
    /**
     * To determine if the step should be rendered.
     * Used internally by the WizardContainer.
     */
    index?: number;
    /**
     * Will make all nested form fields required.
     */
    required?: boolean;
    /**
     * If set to `false`, the step will not be rendered.
     */
    include?: boolean;
    /**
     * Provide a `path` or `itemPath` together with `hasValue` or `isValid` in order to enable the step. `hasValue` can be a value or a function that returns a boolean. `isValid` uses the validation state of the referenced field.
     */
    includeWhen?: VisibleWhen;
    /**
     * Determines if the step should be kept in the DOM. Defaults to `false`.
     */
    keepInDOM?: boolean;
    /**
     * If set to `true`, the step will always be rendered.
     * For internal use only.
     */
    prerenderFieldProps?: boolean;
};
declare function Step(props: WizardStepProps): JSX.Element;
export default Step;
