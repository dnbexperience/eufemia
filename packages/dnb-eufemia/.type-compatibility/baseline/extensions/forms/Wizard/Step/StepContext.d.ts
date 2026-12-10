import type { StepIndex } from '../Context/types';
export type WizardStepContextState = {
    index?: StepIndex;
};
declare const WizardStepContext: import("react").Context<WizardStepContextState>;
export default WizardStepContext;
