import type { ContainerMode } from './SectionContainer';
export type SectionContainerContextState = {
    validateInitially?: boolean;
    containerMode?: ContainerMode;
    initialContainerMode?: ContainerMode;
    switchContainerMode?: (mode: ContainerMode) => void;
    disableEditing?: boolean;
};
declare const SectionContainerContext: import("react").Context<SectionContainerContextState>;
export default SectionContainerContext;
