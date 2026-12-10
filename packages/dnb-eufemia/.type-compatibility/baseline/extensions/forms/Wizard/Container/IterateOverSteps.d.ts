import type { ReactElement, ReactNode } from 'react';
import type { WizardStepProps as StepProps } from '../Step/Step';
export declare function getWizardStepElement(child: unknown): ReactElement<StepProps> | undefined;
export declare function IterateOverSteps({ children, }: {
    children: ReactNode;
}): ReactNode;
