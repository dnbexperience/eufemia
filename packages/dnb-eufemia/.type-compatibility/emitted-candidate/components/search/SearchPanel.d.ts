import type { ReactNode } from 'react';
import type { PopoverProps } from '../popover/types';
import type { SearchAutocompleteProps } from './SearchAutocomplete';
export type SearchPanelContentProps = {
    results: ReactNode;
    close: () => void;
};
export type SearchPanelProps = Omit<SearchAutocompleteProps, 'inline' | 'resultsRender' | 'skipPortal' | 'preventClose' | 'children' | 'align'> & {
    /** Describe the panel's results and controls, including how to reach them. */
    panelDescription: string;
    /** Align the results surface with the input. Defaults to `left`. */
    align?: 'left' | 'center' | 'right';
    /** Place the inline results alongside custom controls outside the listbox. */
    children?: (props: SearchPanelContentProps) => ReactNode;
    /** Configure the position and appearance of the results surface. */
    popoverProps?: Pick<PopoverProps, 'fixedPosition' | 'placement' | 'triggerOffset' | 'autoAlignMode' | 'className' | 'noAnimation' | 'hideCloseButton'>;
};
declare function SearchPanel(localProps: SearchPanelProps): import("react").JSX.Element;
export default SearchPanel;
