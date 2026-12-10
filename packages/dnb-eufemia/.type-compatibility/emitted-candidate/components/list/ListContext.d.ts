import type { SkeletonShow } from '../Skeleton';
export type ListVariant = 'basic';
export type ListContextValue = {
    variant: ListVariant;
    separated: boolean;
    skeleton?: SkeletonShow;
    disabled?: boolean;
};
export declare const ListContext: import("react").Context<ListContextValue>;
