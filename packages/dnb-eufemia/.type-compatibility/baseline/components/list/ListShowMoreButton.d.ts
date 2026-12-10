import type { ButtonProps } from '../button/Button';
export type ListShowMoreButtonSharedState = {
    expanded: boolean;
};
export type ListShowMoreButtonProps = {
    id: string;
    /**
     * Button label shown when the list is collapsed. Defaults to the localized `List.showMore` translation.
     */
    showMore?: string;
    /**
     * Button label shown when the list is expanded. Defaults to the localized `List.showLess` translation.
     */
    showLess?: string;
} & Omit<ButtonProps, 'id' | 'text' | 'icon' | 'onClick' | 'variant'>;
declare function ListShowMoreButton(props: ListShowMoreButtonProps): import("react").JSX.Element;
export default ListShowMoreButton;
