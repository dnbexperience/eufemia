/**
 * Web StepIndicator Component
 *
 */
import type { HTMLProps, ReactNode } from 'react';
import type { AnchorAllProps } from '../anchor/Anchor';
import type { StepIndicatorMouseEvent } from './StepIndicator';
export type StepIndicatorStatusState = 'warning' | 'information' | 'error';
export type StepIndicatorItemProps = Omit<HTMLProps<HTMLElement>, 'title' | 'data' | 'onClick'> & {
    title: string | ReactNode;
    /**
     * If set to true, this item step will be set as the current selected step. This can be used instead of `currentStep` on the component itself.
     */
    isCurrent?: boolean;
    /**
     * If set to true, this item step will be handled as an inactive step and will not be clickable.
     * Defaults to `false`
     */
    inactive?: boolean;
    /**
     * If set to true, this item step will not be clickable. Same as `inactive`, but will also add the `aria-disabled="true"` .
     * Defaults to `false`.
     */
    disabled?: boolean;
    /**
     * Is used to set the status text.
     */
    status?: string | ReactNode;
    /**
     * Used to set the status state to be either `information`, `error` or `warning`.
     * Defaults to `warning`.
     */
    statusState?: StepIndicatorStatusState;
    /**
     * Will be called once the user clicks on the current or another step. Will be emitted on every click. Returns an object `{ event, item, currentStep }`.
     */
    onClick?: ({ event, item, currentStep }: StepIndicatorMouseEvent) => void;
    currentItemNum: number;
};
declare function StepIndicatorItem({ statusState: statusStateDefault, inactive: inactiveDefault, disabled: disabledDefault, ...restOfProps }: StepIndicatorItemProps): import("react").JSX.Element;
type StepItemButtonProps = AnchorAllProps & Pick<StepIndicatorItemProps, 'status' | 'statusState'>;
export declare function StepItemButton({ children, className, status, statusState, ref, ...props }: StepItemButtonProps): import("react").JSX.Element;
type StepItemWrapperProps = HTMLProps<HTMLElement> & {
    /** Content inside the step button */
    children?: ReactNode;
};
export declare function StepItemWrapper({ children }: StepItemWrapperProps): import("react").JSX.Element;
export default StepIndicatorItem;
