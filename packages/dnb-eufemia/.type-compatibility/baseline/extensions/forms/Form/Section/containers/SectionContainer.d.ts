import type { RefObject } from 'react';
import type { FlexContainerAllProps as FlexContainerProps } from '../../../../../components/flex/Container';
export type ContainerMode = 'view' | 'edit' | 'auto';
export type SectionContainerProps = {
    /**
     * Defines the variant of the container. Can be `outline`, `filled` or `basic`. Defaults to `outline`.
     */
    variant?: 'outline' | 'basic' | 'filled';
};
export type SectionContainerAllProps = {
    mode: ContainerMode;
    open?: boolean | undefined;
    ariaLabel?: string;
    omitFocusManagementRef?: RefObject<boolean | undefined>;
} & SectionContainerProps;
declare function SectionContainer(props: SectionContainerAllProps & FlexContainerProps): import("react").JSX.Element;
export default SectionContainer;
