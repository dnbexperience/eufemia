import type { ComponentType, ReactNode } from 'react';
export type WithChildrenProps = {
    children?: ReactNode;
};
/**
 * @deprecated Custom components participate in Flex through their rendered DOM.
 * Use only as a temporary adapter while migrating wrapper components.
 */
declare function withChildren<T extends WithChildrenProps>(Component: ComponentType<T>): ComponentType<T>;
export default withChildren;
