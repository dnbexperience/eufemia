import type { SkeletonShow } from '../skeleton/Skeleton';
export type TimelineContextValue = {
    skeleton?: SkeletonShow;
};
declare const TimelineContext: import("react").Context<TimelineContextValue>;
export default TimelineContext;
