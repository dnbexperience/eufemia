import type { ReactNode } from 'react';
import type { SpaceAllProps } from '../../../../components/Space';
export type ToolbarParams = {
    index: number;
    items: Array<unknown>;
    value: unknown;
};
export type IterateToolbarProps = Omit<SpaceAllProps, 'children'> & {
    /**
     * `React.ReactNode` or a function that receives an object with the `index`, `items` and `value` of the current item.
     */
    children?: ReactNode | ((params: ToolbarParams) => ReactNode);
};
export default function Toolbar({ children, className, ...rest }?: IterateToolbarProps): import("react").JSX.Element;
