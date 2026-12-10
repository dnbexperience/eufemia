import type { BadgeProps } from '../../components/badge/Badge';
export default function SidebarMenuBadge({ badge, badgeProps, }?: {
    badge?: BadgeProps['content'];
    badgeProps?: Omit<BadgeProps, 'content' | 'children'>;
}): import("react").JSX.Element;
