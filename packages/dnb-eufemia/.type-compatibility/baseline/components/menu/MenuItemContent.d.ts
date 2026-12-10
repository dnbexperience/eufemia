import type { ReactNode } from 'react';
import type { IconIcon } from '../icon/Icon';
export type MenuItemContentProps = {
    icon?: IconIcon;
    text?: ReactNode;
    children?: ReactNode;
};
export default function MenuItemContent({ icon, text, children, }: MenuItemContentProps): import("react").JSX.Element;
