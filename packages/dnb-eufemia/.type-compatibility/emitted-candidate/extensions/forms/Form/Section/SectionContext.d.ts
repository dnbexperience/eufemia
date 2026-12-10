import type { Path } from '../../types';
import type { SectionProps } from '.';
export type SectionContextState = {
    path?: Path;
    props?: SectionProps;
    errorPrioritization?: Array<'fieldSchema' | 'sectionSchema' | 'contextSchema'>;
};
declare const SectionContext: import("react").Context<SectionContextState>;
export default SectionContext;
