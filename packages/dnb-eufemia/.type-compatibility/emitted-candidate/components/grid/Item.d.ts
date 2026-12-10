import type { SpaceAllProps } from '../space/Space';
export type GridItemColumns = number;
export type GridItemSpan = [GridItemColumns, GridItemColumns | 'end'] | 'full';
export type GridItemMedia = {
    small?: GridItemSpan;
    medium?: GridItemSpan;
    large?: GridItemSpan;
};
export type GridItemProps = {
    span?: GridItemMedia | GridItemSpan;
};
export type GridItemAllProps = GridItemProps & Omit<SpaceAllProps, 'span'>;
declare function GridItem(props: GridItemAllProps): import("react").JSX.Element;
export default GridItem;
