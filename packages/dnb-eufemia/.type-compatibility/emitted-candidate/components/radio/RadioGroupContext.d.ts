/**
 * Web RadioGroup Context
 *
 */
import type { SyntheticEvent } from 'react';
import type { RadioGroupLabelPosition, RadioGroupSize } from './RadioGroup';
import type { SkeletonShow } from '../skeleton/Skeleton';
export type RadioGroupContextValue = {
    name?: string;
    value?: string;
    size?: RadioGroupSize;
    disabled?: boolean;
    readOnly?: boolean;
    labelPosition?: RadioGroupLabelPosition;
    skeleton?: SkeletonShow;
    onChange?: (args: {
        value: string;
        event: SyntheticEvent;
    }) => void;
};
declare const RadioGroupContext: import("react").Context<RadioGroupContextValue>;
export default RadioGroupContext;
