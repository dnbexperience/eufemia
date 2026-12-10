import type { ReactNode } from 'react';
import { type SpaceResponsiveContextValue } from './SpaceResponsiveContext';
type SpaceResponsiveProps = SpaceResponsiveContextValue & {
    children?: ReactNode;
};
declare function SpaceResponsive({ density, breakOn, off, children, }: SpaceResponsiveProps): import("react").JSX.Element;
export default SpaceResponsive;
