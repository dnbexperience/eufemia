/**
 * Web Modal Component
 *
 */
import type { HTMLProps, ReactNode } from 'react';
import type { SectionProps } from '../../section/Section';
export type ModalHeaderProps = {
    /**
     * The content which will appear when triggering the modal/drawer.
     */
    children?: ReactNode;
    /**
     * The modal/drawer title. Displays on the very top of the content.
     */
    title?: ReactNode;
    /**
     * Give the h1 component a classname (maps to `dnb-modal__title`)
     */
    titleClass?: string;
    /**
     * Font size of the title (maps to `dnb-h--<size>`)
     * Default: `large`
     */
    size?: 'medium' | 'large' | 'x-large' | 'xx-large';
} & Omit<SectionProps, 'children'>;
export default function ModalHeader({ title, children, titleClass, size, ref, ...sectionProps }: ModalHeaderProps & Omit<HTMLProps<HTMLElement>, 'size' | 'title' | 'children'>): import("react").JSX.Element;
