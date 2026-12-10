import type { ReactNode } from 'react';
import type { ContainerMode } from './SectionContainer';
export type SectionContainerProviderProps = {
    validateInitially?: boolean;
    containerMode?: ContainerMode;
    disableEditing?: boolean;
    children: ReactNode;
};
declare function SectionContainerProvider(props: SectionContainerProviderProps): import("react").JSX.Element;
export default SectionContainerProvider;
