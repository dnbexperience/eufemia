import type { ReactNode } from 'react';
import type { DlAllProps } from '../../../../elements/Dl';
import type { ValueProps } from '../../types';
export type ValueSummaryListProps = Omit<DlAllProps, 'label' | 'labelSrOnly' | 'children'> & {
    children: ReactNode;
    transformLabel?: ValueProps['transformLabel'];
    inheritVisibility?: ValueProps['inheritVisibility'];
    inheritLabel?: ValueProps['inheritLabel'];
};
declare function SummaryList(props: ValueSummaryListProps): import("react").JSX.Element;
export default SummaryList;
