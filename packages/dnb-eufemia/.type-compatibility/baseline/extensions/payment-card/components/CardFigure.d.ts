import type { Translations } from './StatusOverlay';
import type { PaymentCardRawData } from '../PaymentCard';
export type CardData = PaymentCardRawData;
type CardFigureProps = {
    id?: string | null;
    skeleton?: boolean;
    compact?: boolean;
    data: CardData;
    cardStatus: string;
    cardNumber: string;
    translations: Translations;
};
declare function CardFigure({ data, cardStatus, cardNumber, id, skeleton, compact, translations, }: CardFigureProps): import("react").JSX.Element;
export default CardFigure;
