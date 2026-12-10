/**
 * Web CopyOnClick Component
 */
import type { CopyOnClickAllProps } from './types';
import CopyOnClickButton from './CopyOnClickButton';
export type * from './types';
declare const CopyOnClick: {
    ({ children, className, disabled, showCursor, copyContent, tooltipContent, ...props }: CopyOnClickAllProps): import("react").JSX.Element;
    Button: typeof CopyOnClickButton;
};
export default CopyOnClick;
