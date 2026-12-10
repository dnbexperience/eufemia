import type { ReactNode } from 'react';
import type { OnStepChange, StepIndex } from '../Context/types';
import type { ComponentProps } from '../../types';
export type WizardContainerProps = ComponentProps & {
    id?: string;
    /**
     * How to show the wizard. Inherited from StepIndicator. Defaults to `strict`.
     */
    mode?: 'static' | 'strict' | 'loose';
    /**
     * If set to `true`, the wizard will not scroll to the first step when the user navigates to a different step.
     */
    omitScrollManagement?: boolean;
    /**
     * If set to `true`, the wizard will not set focus on the next step when the user navigates to a different step.
     */
    omitFocusManagement?: boolean;
    /**
     * What step should show initially (defaults to `0` for the first one).
     */
    initialActiveIndex?: StepIndex;
    /**
     * Will be called when the user navigates to a different step, with step `index` as the first argument and `previous` or `next` (or `stepListModified` when a step gets replaced) as the second argument, and as the third parameter an options object containing `totalSteps`, a `preventNavigation` function, an `id` if given on the `Wizard.Step` and a `previousStep` object containing the previous `index` (and `id` if given on the `Wizard.Step`). When an async function is provided, it will show an indicator during the step change, on the Previous button when going back, on the Next button when going forward, and on the submit buttons when a submit moves to the next step. All form elements will be disabled during the submit. The indicator will be shown for a minimum of 1 second. Related Form.Handler properties: `minimumAsyncBehaviorTime` and `asyncSubmitTimeout`.
     */
    onStepChange?: OnStepChange;
    /**
     * If set to `true`, the height animation on step change and list expansion will be omitted. Inherited from StepIndicator. Defaults to `false`.
     */
    noAnimation?: boolean;
    /**
     * Set to `true` to have the list be expanded initially. Defaults to `false`.
     */
    expandedInitially?: boolean;
    /**
     * Determines if all steps should be kept in the DOM. Defaults to `false`.
     */
    keepInDOM?: boolean;
    /**
     * Whether or not to break out (using negative margins) on larger screens. Same as `outset` in [Card](/web/components/card/properties). Defaults to `false`.
     */
    outset?: boolean;
    /**
     * If set to `true`, the wizard pre-renders all steps so the props of each field are available in the data context. Defaults to `true`.
     */
    prerenderFieldProps?: boolean;
    /**
     * Determines if and how the validation will be bypassed.
     */
    validationMode?: 'bypassOnNavigation';
    /**
     * Contents (Step components).
     */
    children: ReactNode;
};
declare function WizardContainer(props: WizardContainerProps): import("react").JSX.Element;
export default WizardContainer;
