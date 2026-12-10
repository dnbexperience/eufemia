import type { DlProps } from '../../../../elements/Dl';
export type SummaryListContextProps = {
    layout?: DlProps['layout'];
    isNested?: boolean;
    verifyChild?: () => void;
};
declare const SummaryListContext: import("react").Context<SummaryListContextProps>;
export default SummaryListContext;
