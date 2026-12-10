import type { ButtonProps, ButtonClickEvent } from '../button/Button';
export type FilterPanelButtonProps = Omit<ButtonProps, 'variant' | 'icon' | 'iconPosition' | 'transitionState' | 'aria-expanded' | 'onClick'> & {
    onClick?: (event: ButtonClickEvent) => void;
};
declare function FilterPanelButton({ children, onClick, ref, ...rest }: FilterPanelButtonProps): import("react").JSX.Element;
export default FilterPanelButton;
