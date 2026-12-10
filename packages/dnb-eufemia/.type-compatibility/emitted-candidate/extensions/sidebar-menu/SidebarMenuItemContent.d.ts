import type { ReactNode } from 'react';
import type { IconIcon } from '../../components/icon/Icon';
export default function SidebarMenuItemContent({ icon, text, children, textSuffix, }: {
    icon?: IconIcon;
    text?: ReactNode;
    children?: ReactNode;
    textSuffix?: ReactNode;
}): import("react").JSX.Element;
