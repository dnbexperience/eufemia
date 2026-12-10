import type { HTMLProps } from 'react';
import type { ModalHeaderProps } from '../../modal/parts/ModalHeader';
type DrawerHeaderProps = {
    titleClass?: string;
} & ModalHeaderProps;
export default function DrawerHeader({ className, titleClass, size, ref, ...props }: DrawerHeaderProps & Omit<HTMLProps<HTMLElement>, 'size' | 'children'>): import("react").JSX.Element;
export {};
