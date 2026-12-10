/**
 * Web Textarea Component
 */
import type { TextareaProps } from './types';
export type * from './types';
/**
 * The textarea component is an umbrella component for all textareas which share the same style as the classic `text` textarea field.
 */
export declare function TextareaComponent({ ref, ...ownProps }: TextareaProps): import("react").JSX.Element;
export declare namespace TextareaComponent {
    var displayName: string;
}
declare const Textarea: import("react").MemoExoticComponent<typeof TextareaComponent>;
export default Textarea;
