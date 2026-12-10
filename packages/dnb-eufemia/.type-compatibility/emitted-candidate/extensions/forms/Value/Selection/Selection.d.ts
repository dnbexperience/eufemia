import type { JSX } from 'react';
import type { Path, ValueProps } from '../../types';
export type ValueSelectionProps = ValueProps<string> & {
    dataPath?: Path;
};
declare function Selection(props: ValueSelectionProps): JSX.Element;
export default Selection;
