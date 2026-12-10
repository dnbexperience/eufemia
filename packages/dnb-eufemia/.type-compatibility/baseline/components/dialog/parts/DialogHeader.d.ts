import type { HTMLProps } from 'react';
import type { ModalHeaderProps } from '../../modal/parts/ModalHeader';
import type { SpacingProps } from '../../../shared/types';
type DialogHeaderProps = {
    titleClass?: string;
} & ModalHeaderProps & SpacingProps;
export default function DialogHeader({ className, titleClass, size, ref, ...props }: DialogHeaderProps & Omit<HTMLProps<HTMLElement>, 'size' | 'children'>): import("react").JSX.Element;
export {};
