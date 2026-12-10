/**
 * Web Checkbox Component
 */
import type { ChangeEvent, ElementType, HTMLProps, MouseEvent, ReactNode, RefObject } from 'react';
import type { SpacingProps } from '../../shared/types';
import type { FormStatusBaseProps } from '../FormStatus';
import type { SkeletonShow } from '../Skeleton';
export type CheckboxLabelPosition = 'left' | 'right';
export type CheckboxSize = 'default' | 'medium' | 'large';
export type CheckboxOnChangeParams = {
    checked: boolean;
    event: ChangeEvent<HTMLInputElement>;
};
export type CheckboxOnClickParams = MouseEvent<HTMLInputElement> & {
    checked: boolean;
    event: MouseEvent<HTMLInputElement>;
};
export type CheckboxProps = {
    /**
     * Use either the `label` property or provide a custom one.
     */
    label?: ReactNode;
    /**
     * Defines the position of the `label`. Use either `left` or `right`. Defaults to `right`.
     */
    labelPosition?: CheckboxLabelPosition;
    /**
     * Use `true` to make the label only readable by screen readers.
     */
    labelSrOnly?: boolean;
    /**
     * The `id` of the label element. Defaults to `{id}-label`.
     * @private For internal use only.
     */
    labelId?: string;
    /**
     * The `title` of the input - describing it a bit further for accessibility reasons.
     */
    title?: string;
    /**
     * Determine whether the checkbox is checked or not. The default is `false`.
     */
    checked?: boolean | undefined | null;
    /**
     * Controls the checkbox indeterminate (partial) state.
     */
    indeterminate?: boolean;
    /**
     * The size of the checkbox. For now there are `medium` (default) and `large`.
     */
    size?: CheckboxSize;
    /**
     * Text describing the content of the Checkbox more than the label. You can also send in a React component, so it gets wrapped inside the Checkbox component.
     */
    suffix?: ReactNode;
    value?: string;
    element?: ElementType;
    /**
     * If set to `true`, an overlaying skeleton with animation will be shown.
     */
    skeleton?: SkeletonShow;
    /**
     * Will be called on state changes made by the user.
     */
    onChange?: (args: CheckboxOnChangeParams) => void;
    /**
     * Will be called on click, and when the user presses Space or Enter. Call `preventDefault()` to keep the checkbox from changing.
     */
    onClick?: (args: CheckboxOnClickParams) => void;
    /**
     * By providing a `React.Ref` we can get the internally used input element (DOM), e.g. `ref={myRef}` by using `React.useRef(null)`.
     */
    ref?: RefObject<HTMLInputElement> | ((elem: HTMLInputElement) => void);
} & FormStatusBaseProps & SpacingProps & Omit<HTMLProps<HTMLInputElement>, 'ref' | 'label' | 'size' | 'onChange' | 'onClick'>;
declare function Checkbox(localProps: CheckboxProps): import("react").JSX.Element;
export default Checkbox;
