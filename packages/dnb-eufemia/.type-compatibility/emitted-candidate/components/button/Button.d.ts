/**
 * Web Button Component
 */
import type { ButtonProps } from './types';
export type * from './types';
declare function getContent(props: ButtonProps): any;
/**
 * The button component should be used as the call-to-action in a form, or as a user interaction mechanism. Generally speaking, a button should not be used when a link would do the trick. Exceptions are made at times when it is used as a navigation element in the action-nav element.
 */
declare function Button({ ref, transitionState, ...restProps }: ButtonProps): import("react").JSX.Element;
declare namespace Button {
    export { getContent };
}
export default Button;
