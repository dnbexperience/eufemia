import type { ContextState } from '../../DataContext/Context';
type Choice = string | number;
export declare function getUnavailableChoices(value: Choice[] | undefined, { errors, getDataValue }: ContextState, identifier: string, hasOption: (choice: Choice) => boolean): Set<Choice>;
export declare function RemoveUnavailableChoices({ onRemove, getNextFocus, className, }: {
    className?: string;
    onRemove: () => void;
    getNextFocus?: () => HTMLElement | null | undefined;
}): import("react").JSX.Element;
export {};
