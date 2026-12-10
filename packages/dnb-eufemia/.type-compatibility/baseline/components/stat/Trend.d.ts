import type { HTMLProps, JSX, ReactNode } from 'react';
import type { SpacingProps } from '../../shared/types';
import type { SkeletonShow } from '../skeleton/Skeleton';
type TrendOwnProps = {
    value?: number | string;
    element?: keyof JSX.IntrinsicElements;
    srLabel?: ReactNode;
    tone?: 'positive' | 'negative' | 'neutral';
    skeleton?: SkeletonShow;
};
export type TrendProps = Omit<HTMLProps<HTMLElement>, keyof TrendOwnProps | 'ref'> & TrendOwnProps & SpacingProps;
declare function Trend(props: TrendProps): JSX.Element;
export default Trend;
