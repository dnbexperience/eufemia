import type { AllHTMLAttributes, ReactNode } from 'react';
import type { IconIcon } from '../icon/Icon';
import type { SkeletonShow } from '../skeleton/Skeleton';
export type TimelineItemState = 'completed' | 'current' | 'upcoming';
export type TimelineItemProps = {
    /**
     * Icon displaying on the left side.
     * Default: `check` for state `completed`, `pin` for state `current`, and `calendar` for state `upcoming` .
     */
    icon?: IconIcon;
    /**
     * Text displaying the title of the item's corresponding page.
     * Defaults to a translation based on the icon.
     */
    iconAlt?: string;
    /**
     * Text displaying the title of the timeline item.
     */
    title: ReactNode;
    /**
     * Text displaying the subtitle of the timeline item.
     */
    subtitle?: ReactNode | ReactNode[];
    /**
     * Text displaying info message of the timeline item.
     */
    infoMessage?: ReactNode;
    /**
     * The component state. State 'completed', 'current' or 'upcoming'.
     * Default: `null`
     */
    state: TimelineItemState;
    /**
     * Skeleton should be applied when loading content
     * Default: `null`
     */
    skeleton?: SkeletonShow;
};
export type TimelineItemAllProps = TimelineItemProps & Omit<AllHTMLAttributes<HTMLLIElement>, 'title' | 'name'>;
declare const TimelineItem: (localProps: TimelineItemAllProps) => import("react").JSX.Element;
export default TimelineItem;
