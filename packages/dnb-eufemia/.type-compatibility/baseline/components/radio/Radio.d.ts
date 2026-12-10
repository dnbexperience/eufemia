/**
 * Web Radio Component
 */
import RadioGroup from './RadioGroup';
import type { RadioProps } from './types';
export type * from './types';
declare const parseChecked: (state: string | boolean | null | undefined) => boolean;
/**
 * The radio component is our enhancement of the classic radio button.
 */
declare function RadioComponent({ ref: externalRef, ...ownProps }: RadioProps): import("react").JSX.Element;
declare const Radio: typeof RadioComponent & {
    Group: typeof RadioGroup;
    parseChecked: typeof parseChecked;
};
export default Radio;
