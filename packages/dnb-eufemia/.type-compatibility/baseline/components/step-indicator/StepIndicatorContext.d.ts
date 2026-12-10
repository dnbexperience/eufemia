/**
 * Web StepIndicator Context
 *
 */
import type { Dispatch, ReactNode, SetStateAction } from 'react';
import type { ContextProps } from '../../shared/Context';
import type { StepIndicatorData, StepIndicatorMode, StepIndicatorProps } from './StepIndicator';
import type { StepIndicatorItemProps } from './StepIndicatorItem';
type StepIndicatorContextValues = StepIndicatorProviderProps & StepIndicatorProviderStates & ContextProps;
declare const StepIndicatorContext: import("react").Context<StepIndicatorContextValues>;
export default StepIndicatorContext;
export type StepIndicatorProviderProps = Omit<StepIndicatorProps, 'mode' | 'data'> & {
    /**
     * Defines the data/steps showing up in a JavaScript Array or JSON format like `[{title,isCurrent}]`. See parameters and the example above.
     */
    data?: StepIndicatorData;
    /**
     * Defines how the StepIndicator should work. Use `static` for non-interactive steps. Use `strict` for a chronological step order, also, the user can navigate between visited steps. Use `loose` if the user should be able to navigate freely.
     */
    mode?: StepIndicatorMode;
    children: ReactNode;
};
type StepIndicatorProviderStates = {
    data: (string | StepIndicatorItemProps)[];
    activeStep: number;
    open: boolean;
    listOfReachedSteps: number[];
    countSteps: number;
    stepsLabel: string;
    filterAttributes: string[];
    setActiveStep: Dispatch<SetStateAction<number>>;
    openHandler: () => void;
    closeHandler: () => void;
};
export declare function StepIndicatorProvider(props: StepIndicatorProviderProps): import("react").JSX.Element;
