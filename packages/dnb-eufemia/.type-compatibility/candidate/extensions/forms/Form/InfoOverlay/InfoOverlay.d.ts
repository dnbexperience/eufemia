import type { ReactNode } from 'react';
import type { SharedStateId } from '../../../../../baseline/shared/helpers/useSharedState';
import type { InfoOverlayContent } from '../../../../../baseline/extensions/forms/Form/InfoOverlay/setContent';
import setContent from '../../../../../baseline/extensions/forms/Form/InfoOverlay/setContent';
export type FormInfoOverlayProps = {
    /**
     * The content to show.
     * If not given, the children will be shown.
     * Can be `success`, `error` or a custom content.
     */
    content?: InfoOverlayContent;
    onCancel?: () => void;
    /**
     * Texts and button settings for the `success` content. See the success object below.
     */
    success?: {
        title?: ReactNode;
        description?: ReactNode;
        buttonText?: ReactNode;
        buttonHref?: string;
        buttonClickHandler?: () => void;
    };
    /**
     * Texts for the `error` content. See the error object below.
     */
    error?: {
        title?: ReactNode;
        description?: ReactNode;
        retryButton?: ReactNode;
        cancelButton?: ReactNode;
    };
    id?: SharedStateId;
    children: ReactNode;
    className?: string;
};
declare function InfoOverlay(props: FormInfoOverlayProps): import("react").JSX.Element;
declare namespace InfoOverlay {
    export { setContent };
}
export default InfoOverlay;
