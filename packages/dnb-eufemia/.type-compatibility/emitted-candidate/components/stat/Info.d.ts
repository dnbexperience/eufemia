import type { HTMLProps, JSX } from 'react';
import type { SpacingProps } from '../../shared/types';
import type { SkeletonShow } from '../skeleton/Skeleton';
type InfoOwnProps = {
    element?: keyof JSX.IntrinsicElements;
    variant?: 'plain' | 'subtle' | 'prominent';
    skeleton?: SkeletonShow;
};
export type InfoProps = Omit<HTMLProps<HTMLElement>, keyof InfoOwnProps | 'ref'> & InfoOwnProps & SpacingProps;
declare function Info(props: InfoProps): JSX.Element;
export default Info;
