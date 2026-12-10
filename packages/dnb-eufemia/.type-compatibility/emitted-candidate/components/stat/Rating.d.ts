import type { HTMLProps, JSX, ReactNode } from 'react';
import type { SpacingProps } from '../../shared/types';
import type { SkeletonShow } from '../skeleton/Skeleton';
type RatingOwnProps = {
    value?: number;
    max?: number;
    variant?: 'stars' | 'progressive';
    element?: keyof JSX.IntrinsicElements;
    srLabel?: ReactNode;
    skeleton?: SkeletonShow;
};
export type RatingProps = Omit<HTMLProps<HTMLElement>, keyof RatingOwnProps | 'ref'> & RatingOwnProps & SpacingProps;
declare function Rating(props: RatingProps): JSX.Element;
export default Rating;
