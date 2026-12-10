/**
 * HTML Element
 *
 */
import type { AllHTMLAttributes, Ref } from 'react';
import type { SpacingProps } from '../../shared/types';
export type DtProps = AllHTMLAttributes<HTMLDListElement>;
declare function Dt({ ref, ...props }: DtProps & SpacingProps & {
    ref?: Ref<HTMLDListElement>;
}): import("react").JSX.Element;
export default Dt;
