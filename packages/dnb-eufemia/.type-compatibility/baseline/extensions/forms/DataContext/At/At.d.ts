import type { ReactNode } from 'react';
import type { ComponentProps } from '../../types';
export type DataContextAtProps = ComponentProps & {
    /**
     * JSON Pointer path to where in the outer DataContext source to point at.
     */
    path?: string;
    iterate?: boolean;
    children?: ReactNode;
};
declare function At(props: DataContextAtProps): import("react").JSX.Element;
export default At;
