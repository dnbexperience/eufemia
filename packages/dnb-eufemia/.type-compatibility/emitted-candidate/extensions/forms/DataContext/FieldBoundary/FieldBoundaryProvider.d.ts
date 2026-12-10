import type { ReactNode } from 'react';
import type { Path } from '../../types';
export type FieldBoundaryProviderProps = {
    showErrors?: boolean;
    onPathError?: (path: Path, error: Error) => void;
    children: ReactNode;
};
export default function FieldBoundaryProvider(props: FieldBoundaryProviderProps): import("react").JSX.Element;
