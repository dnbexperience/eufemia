import type { ReactNode } from 'react';
import type { ValueProps } from '../types';
import type { HelpProps } from '../../../components/help-button/HelpButtonInline';
/**
 * ValueBlockProps are documented in ValueDocs.ts
 */
export type ValueBlockProps = Omit<ValueProps<any>, 'value'> & {
    id?: string;
    /** The id to link an element with */
    forId?: string;
    /**
     * Provide help content for the value.
     */
    help?: HelpProps;
    /**
     * The layout of the value block.
     * (Undocumented for now, as there is only one layout option, vertical.)
     */
    layout?: 'vertical';
    /**
     * Used internally by the Composition component
     */
    composition?: boolean;
    /**
     * Used internally by the Composition component
     */
    gap?: 'xx-small' | 'x-small' | 'small' | 'medium' | 'large' | false;
    children?: ReactNode;
};
declare function ValueBlock(localProps: ValueBlockProps): import("react").JSX.Element;
export default ValueBlock;
export declare function isValueEmpty(value: unknown): boolean;
