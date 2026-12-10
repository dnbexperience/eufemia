import type { ReactNode } from 'react';
export type FormAppearanceProps = {
    size?: 'medium' | 'large';
    children: ReactNode;
};
declare function FormAppearance({ children, size, ...rest }: FormAppearanceProps): import("react").JSX.Element;
export default FormAppearance;
