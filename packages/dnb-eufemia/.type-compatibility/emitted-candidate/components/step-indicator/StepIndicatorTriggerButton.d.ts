/**
 * Web StepIndicator Component
 *
 */
import type { ButtonProps } from '../button/Button';
type StepIndicatorTriggerButtonProps = ButtonProps & {
    isNested?: boolean;
    className?: string;
};
declare function StepIndicatorTriggerButton({ className, isNested, ...rest }: StepIndicatorTriggerButtonProps): import("react").JSX.Element;
export default StepIndicatorTriggerButton;
