import type { ButtonProps } from '../../../../components/Button';
import type { Path } from '../../types';
export type IteratePushButtonProps = ButtonProps & {
    path?: Path;
    itemPath?: Path;
    pushValue: unknown | ((value: unknown) => void);
    /**
     * Used internally
     */
    value?: unknown;
};
declare function PushButton(props: IteratePushButtonProps): import("react").JSX.Element;
export default PushButton;
