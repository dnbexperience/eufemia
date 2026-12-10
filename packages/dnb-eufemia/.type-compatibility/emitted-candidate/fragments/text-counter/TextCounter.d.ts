import type { HTMLAttributes } from 'react';
import type { LocaleProps, SpacingProps } from '../../shared/types';
export type TextCounterProps = {
    variant?: 'down' | 'up' | true;
    text: string;
    max: number;
} & HTMLAttributes<HTMLParagraphElement> & LocaleProps & SpacingProps;
export default function TextCounter(localProps: TextCounterProps): import("react").JSX.Element;
