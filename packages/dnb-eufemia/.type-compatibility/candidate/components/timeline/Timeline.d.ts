import type { AllHTMLAttributes, ReactElement, Ref } from 'react';
import type { SpacingProps } from '../../../baseline/shared/types';
import type { SkeletonShow } from '../skeleton/Skeleton';
import type { TimelineItemProps } from '../../../baseline/components/timeline/TimelineItem';
import TimelineItem from '../../../baseline/components/timeline/TimelineItem';
export type TimelineProps = {
    /**
     * If set to `true`, an overlaying skeleton with animation will be shown.
     */
    skeleton?: SkeletonShow;
    /**
     * List of [timeline items](/web/components/timeline/properties#timelineitem-properties) to render. Each object in data can include all properties from [Timeline.Item properties](/web/components/timeline/properties#timelineitem-properties).
     */
    data?: TimelineItemProps[];
    /**
     * Content of the component. Can be used instead of property `data`, by adding [Timeline Item](/web/components/timeline/properties#timelineitem-properties) as children `<Timeline.Item {...properties} />`.
     */
    children?: ReactElement<TimelineItemProps>[] | ReactElement<TimelineItemProps>;
};
export type TimelineAllProps = TimelineProps & Omit<AllHTMLAttributes<HTMLOListElement>, 'type' | 'data'> & SpacingProps & {
    ref?: Ref<HTMLOListElement>;
};
declare function Timeline(localProps: TimelineAllProps): import("react").JSX.Element;
declare namespace Timeline {
    export { TimelineItem as Item };
}
export { TimelineItem };
export default Timeline;
