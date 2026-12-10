import type { SkeletonShow } from '../skeleton/Skeleton';
type StatRootContextValue = {
    inRoot: boolean;
    skeleton?: SkeletonShow;
};
declare const StatRootContext: import("react").Context<StatRootContextValue>;
export default StatRootContext;
