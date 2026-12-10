import type { HTMLProps, ReactNode } from 'react';
import type { SpacingProps } from '../space/types';
export type CardListItemProps = {
    /**
     * Center the content of the list item.
     * Use `true` to always center, or `"when-small"` to center only on small screens.
     */
    center?: boolean | 'when-small';
    children: ReactNode;
} & SpacingProps & Omit<HTMLProps<HTMLLIElement>, 'children'>;
declare function CardListItem(props: CardListItemProps): import("react").JSX.Element;
export default CardListItem;
