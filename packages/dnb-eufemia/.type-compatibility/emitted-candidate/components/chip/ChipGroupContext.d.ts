import type { ChipChangeEvent, ChipGroupProps, ChipValue } from './types';
type ChipGroupContextValue = Pick<ChipGroupProps, 'name' | 'variant' | 'size' | 'selectionMode' | 'disabled' | 'readOnly' | 'skeleton'> & {
    value?: ChipValue;
    values: ChipValue[];
    invalid: boolean;
    describedBy?: string;
    onChange: (event: ChipChangeEvent) => void;
};
declare const _default: import("react").Context<ChipGroupContextValue>;
export default _default;
