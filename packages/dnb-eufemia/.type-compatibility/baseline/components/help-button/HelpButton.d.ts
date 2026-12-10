/**
 * Web HelpButton Component
 *
 */
import type { ReactElement, ReactNode } from 'react';
import type { ButtonProps } from '../button/Button';
export type HelpButtonProps = {
    render?: (children: ReactNode, props: ButtonProps) => ReactElement;
} & ButtonProps;
export default function HelpButton(localProps: HelpButtonProps): import("react").JSX.Element;
