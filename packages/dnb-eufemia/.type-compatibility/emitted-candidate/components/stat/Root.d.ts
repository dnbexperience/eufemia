import type { HTMLProps } from 'react';
import type { SpacingProps } from '../../shared/types';
import type { SkeletonShow } from '../skeleton/Skeleton';
type RootOwnProps = {
    visualOrder?: 'label-content' | 'content-label';
    skeleton?: SkeletonShow;
};
export type RootProps = Omit<HTMLProps<HTMLElement>, keyof RootOwnProps | 'ref'> & RootOwnProps & SpacingProps;
declare function Root(props: RootProps): import("react").JSX.Element;
export default Root;
