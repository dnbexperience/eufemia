import type { HTMLProps, RefObject } from 'react';
import type { SpacingProps } from '../../../../shared/types';
export type FormElementProps = Omit<HTMLProps<HTMLFormElement>, 'ref' | 'autoComplete'> & SpacingProps & {
    ref?: RefObject<HTMLFormElement>;
    /**
     * Set to `false` to allow the browser's native form submission.
     */
    preventDefaultOnSubmit?: boolean;
};
export default function FormElement(props: FormElementProps): import("react").JSX.Element;
