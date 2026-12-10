/**
 * Web CopyOnClick Component
 */
import type { CopyOnClickAllProps } from '../../../baseline/components/copy-on-click/types';
import CopyOnClickButton from '../../../baseline/components/copy-on-click/CopyOnClickButton';
export type * from '../../../baseline/components/copy-on-click/types';
declare function CopyOnClick({ children, className, disabled, showCursor, copyContent, tooltipContent, ...props }: CopyOnClickAllProps): import("react").JSX.Element;
declare namespace CopyOnClick {
    export { CopyOnClickButton as Button };
}
export default CopyOnClick;
