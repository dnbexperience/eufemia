/**
 * Web CopyOnClick Component
 */
import type { CopyOnClickAllProps } from './types';
import CopyOnClickButton from './CopyOnClickButton';
export type * from './types';
declare function CopyOnClick({ children, className, disabled, showCursor, copyContent, tooltipContent, ...props }: CopyOnClickAllProps): import("react").JSX.Element;
declare namespace CopyOnClick {
    export { CopyOnClickButton as Button };
}
export default CopyOnClick;
