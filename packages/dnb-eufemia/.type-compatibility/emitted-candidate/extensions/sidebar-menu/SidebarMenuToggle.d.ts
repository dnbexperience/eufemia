import type { ButtonProps } from '../../components/button/Button';
export type SidebarMenuToggleProps = Omit<ButtonProps, 'aria-expanded' | 'aria-haspopup' | 'aria-controls'> & {
    /** scopeId of the ResponsiveProvider to control from outside its context. */
    scopeId?: string;
    /** Overrides the aria-controls Drawer id. Defaults to the ResponsiveDrawer id. */
    controls?: string;
    /** Id of the inline navigation. Defaults to the ResponsiveAside id. */
    inlineControls?: string;
};
export default function SidebarMenuToggle({ scopeId, controls, inlineControls, icon, variant, className, onClick, ref, ...props }: SidebarMenuToggleProps): import("react").JSX.Element;
