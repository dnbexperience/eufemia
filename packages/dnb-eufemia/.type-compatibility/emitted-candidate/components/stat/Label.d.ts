import type { ElementType, HTMLProps } from 'react';
import type { SpacingProps } from '../../shared/types';
import type { TypographySize, TypographyWeight } from '../../elements/typography/Typography';
import type { SkeletonShow } from '../skeleton/Skeleton';
type LabelOwnProps = {
    element?: ElementType;
    srOnly?: boolean;
    fontSize?: TypographySize;
    fontWeight?: TypographyWeight;
    variant?: 'plain' | 'subtle';
    skeleton?: SkeletonShow;
};
export type LabelProps = Omit<HTMLProps<HTMLElement>, keyof LabelOwnProps | 'ref'> & LabelOwnProps & SpacingProps;
declare function Label(props: LabelProps): import("react").JSX.Element;
declare namespace Label {
    var _statRole: string;
}
export default Label;
