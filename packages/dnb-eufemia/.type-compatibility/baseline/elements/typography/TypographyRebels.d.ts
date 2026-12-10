import type { ReactNode } from 'react';
export type TypographyRebelsProps = {
    /** Maximum Rebels per heading, capped at 2 and one per word. Use 0 to disable. */
    maxPerHeading?: number;
    children: ReactNode;
};
export default function TypographyRebels({ maxPerHeading, children, }: TypographyRebelsProps): import("react").JSX.Element;
