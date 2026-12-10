/**
 * Web Section Component
 *
 */
import type { CSSProperties, ReactNode, RefObject } from 'react';
import type { SectionAllProps } from '../../../baseline/components/section/types';
export type * from '../../../baseline/components/section/types';
type SectionReturnParams = Record<string, unknown> & {
    className: string;
    ref: RefObject<HTMLElement>;
    children: ReactNode;
    style: CSSProperties;
};
declare function Section(props: SectionAllProps): import("react").JSX.Element;
export default Section;
declare namespace Section {
    var _name: string;
}
export declare function SectionParams(localProps: SectionAllProps): SectionReturnParams;
