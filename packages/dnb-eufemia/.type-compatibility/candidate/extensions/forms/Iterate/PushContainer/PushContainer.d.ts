import type { ReactNode } from 'react';
import type { IsolationProps } from '../../../../../baseline/extensions/forms/Form/Isolation/index';
import type { IterateEditContainerAllProps as EditContainerProps } from '../../../../../baseline/extensions/forms/Iterate/EditContainer/index';
import OpenButton from '../../../../../baseline/extensions/forms/Iterate/PushContainer/OpenButton';
import type { OnCommit, Path } from '../../../../../baseline/extensions/forms/types';
import type { SpacingProps } from '../../../../../baseline/shared/types';
import type { JsonObject } from '../../../../../baseline/extensions/forms/utils/index';
type OnlyPathRequired = {
    /**
     * The path to the array to add the new item to. Required when `itemPath` is not given.
     */
    path: Path;
    /**
     * The path to the item in a nested array, to add the new item to. Required when `path` is not given.
     */
    itemPath?: Path;
};
type OnlyItemPathRequired = {
    /**
     * The path to the array to add the new item to. Required when `itemPath` is not given.
     */
    path?: Path;
    /**
     * The path to the item in a nested array, to add the new item to. Required when `path` is not given.
     */
    itemPath: Path;
};
export type IteratePushContainerProps = (OnlyPathRequired | OnlyItemPathRequired) & {
    /**
     * The title of the container.
     */
    title?: ReactNode;
    /**
     * If the fields inside the container are required.
     */
    required?: boolean;
    /**
     * The index to insert the new item at.
     */
    insertAt?: number;
    /**
     * The button to open container.
     */
    openButton?: ReactNode;
    /**
     * Define when the "open button" should be shown.
     * Should be a function that returns a boolean.
     */
    showOpenButtonWhen?: (list: unknown[]) => boolean;
    /**
     * Prefilled data to be used by fields. The data will be put into this path: `/pushContainerItems/0`. Use `defaultData` when possible.
     */
    data?: unknown | Record<string, unknown>;
    /**
     * Prefilled data to be used by fields. The data will be put into this path: `/pushContainerItems/0`.
     */
    defaultData?: unknown | Record<string, unknown>;
    /**
     * Provide additional data that will be put into the root of the isolated data context (parallel to `/pushContainerItems/0`).
     */
    isolatedData?: Record<string, unknown>;
    /**
     * Prevent the form from being submitted when there are fields with errors inside the PushContainer.
     */
    bubbleValidation?: boolean;
    /**
     * Prevents uncommitted changes before the form is submitted. Will display an error message if user tries to submit without committing their changes.
     */
    preventUncommittedChanges?: boolean;
    /**
     * Show a button to clear the PushContainer data.
     */
    showResetButton?: boolean;
    /**
     * A custom toolbar to be shown below the container.
     */
    toolbar?: ReactNode;
    /**
     * Will be called when the user clicks on the "Done" button.
     */
    onCommit?: OnCommit;
    /**
     * The container contents.
     */
    children: ReactNode;
} & Pick<IsolationProps<JsonObject>, 'dataReference'>;
export type IteratePushContainerAllProps = IteratePushContainerProps & SpacingProps & Omit<EditContainerProps, 'data'>;
declare function PushContainer(props: IteratePushContainerAllProps): import("react").JSX.Element;
declare namespace PushContainer {
    export { OpenButton };
}
export default PushContainer;
