import type { ElementType, HTMLProps } from 'react';
import type { SpacingProps } from '../../shared/types';
import type { SkeletonShow } from '../skeleton/Skeleton';
type ContentOwnProps = {
    element?: ElementType;
    direction?: 'horizontal' | 'vertical';
    skeleton?: SkeletonShow;
};
export type ContentProps = Omit<HTMLProps<HTMLElement>, keyof ContentOwnProps | 'ref'> & ContentOwnProps & SpacingProps;
declare function Content(props: ContentProps): import("react").JSX.Element;
declare namespace Content {
    var _statRole: string;
}
export default Content;
