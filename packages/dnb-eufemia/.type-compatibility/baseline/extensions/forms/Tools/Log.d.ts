import type { ReactNode } from 'react';
import type { SectionAllProps } from '../../../components/Section';
declare function Log({ placeholder, label, data: logData, style, ...props }: Omit<SectionAllProps, 'data' | 'label'> & {
    data?: unknown;
    label?: ReactNode;
    placeholder?: ReactNode;
}): import("react").JSX.Element;
export default Log;
