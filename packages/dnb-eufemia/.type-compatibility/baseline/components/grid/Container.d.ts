import type { SpaceAllProps } from '../space/Space';
export type GridContainerColumns = number;
export type GridContainerMedia = {
    small?: GridContainerColumns | false;
    medium?: GridContainerColumns | false;
    large?: GridContainerColumns | false;
};
export type GridContainerProps = {
    columns?: GridContainerMedia | GridContainerColumns;
    rowGap?: 'x-small' | 'small' | 'medium' | 'large' | boolean;
    columnGap?: 'x-small' | 'small' | 'medium' | 'large' | boolean;
};
export type GridContainerAllProps = GridContainerProps & SpaceAllProps;
declare function GridContainer(props: GridContainerAllProps): import("react").JSX.Element;
export default GridContainer;
