import type { ChipProps } from './types';
import ChipGroup from './ChipGroup';
export type * from './types';
declare function Chip(localProps: ChipProps): import("react").JSX.Element;
declare namespace Chip {
    export { ChipGroup as Group };
}
export default Chip;
