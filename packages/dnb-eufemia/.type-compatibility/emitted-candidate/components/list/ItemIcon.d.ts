import type { FlexItemAllProps as FlexItemProps } from '../flex/Item';
import { type IconIcon } from '../icon/Icon';
import type { SkeletonShow } from '../Skeleton';
export type ItemIconProps = Omit<FlexItemProps, 'children'> & {
    children: IconIcon;
    /**
     * When `true`, applies skeleton font styling to all child items inside the scroll view. Propagated via context so nested `List.Container` and items inherit it.
     */
    skeleton?: SkeletonShow;
};
declare function ItemIcon({ children, className, skeleton, ...rest }: ItemIconProps): import("react").JSX.Element;
export default ItemIcon;
