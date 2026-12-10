import Card from './CardInner';
import CardAction from './CardAction';
import CardList from './CardList';
import CardListItem from './CardListItem';
export type { CardProps } from './CardInner';
export type { CardInfoProps } from './CardInfo';
export { Card };
export type { CardCloseButtonProps } from './CardCloseButton';
export type { CardMediaButtonProps } from './CardMediaButton';
export type { CardOverlayProps } from './CardOverlay';
declare const CardCompound: typeof Card & {
    Action: typeof CardAction;
    Info: ((props: import("./CardInfo").CardInfoProps) => import("react").JSX.Element) & {
        CloseButton: typeof import("./CardCloseButton").default;
        MediaButton: typeof import("./CardMediaButton").default;
        Overlay: typeof import("./CardOverlay").default;
    };
    List: typeof CardList;
    ListItem: typeof CardListItem;
};
export default CardCompound;
