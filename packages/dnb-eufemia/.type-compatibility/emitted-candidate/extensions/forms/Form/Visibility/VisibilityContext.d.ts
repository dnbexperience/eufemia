import type { FormVisibilityProps } from './Visibility';
type VisibilityContext = {
    isVisible: boolean;
    keepInDOM: boolean;
    inheritVisibility?: boolean;
    props?: FormVisibilityProps;
};
declare const VisibilityContext: import("react").Context<VisibilityContext>;
export default VisibilityContext;
