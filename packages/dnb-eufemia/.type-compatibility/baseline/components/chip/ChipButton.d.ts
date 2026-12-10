import type { MouseEvent, ReactNode } from 'react';
import type { ChipProps } from './types';
type ChipButtonProps = Omit<ChipProps, 'value' | 'onChange' | 'size'> & {
    value: string;
    label: ReactNode;
    labelPosition: 'right';
    onChange: (change: {
        checked: boolean;
        event: MouseEvent<HTMLButtonElement>;
    }) => void;
};
declare function ChipButton(props: ChipButtonProps): import("react").JSX.Element;
export default ChipButton;
