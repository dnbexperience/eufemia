import type { ReactNode } from 'react';
import type { Path, ValueProps } from '../../types';
export type ValueProviderProps = {
    children: ReactNode;
    overwriteProps?: {
        [key: Path]: ValueProps;
    };
} & ValueProps;
declare function ValueProviderProvider(props: ValueProviderProps): import("react").JSX.Element;
export default ValueProviderProvider;
