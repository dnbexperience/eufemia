import type { ReactNode } from 'react';
import type { IconIcon, IconSize } from '../../icon/Icon';
type ButtonContentProps = {
    title?: ReactNode;
    content?: ReactNode;
    customContent?: ReactNode;
    icon?: IconIcon | ReactNode | (() => ReactNode);
    iconSize?: IconSize | string | number;
    bounding?: boolean;
    skeleton?: boolean;
    isIconOnly?: boolean;
    iconElement?: ReactNode;
    transitionState?: string;
};
export default function ButtonContent({ title, content, customContent, icon, iconSize, bounding, skeleton, isIconOnly, iconElement, transitionState, }: ButtonContentProps): import("react").JSX.Element;
export {};
