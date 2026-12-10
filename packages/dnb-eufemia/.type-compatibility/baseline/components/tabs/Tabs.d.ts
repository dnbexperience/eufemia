/**
 * Web Tabs Component
 *
 */
import type { ReactNode } from 'react';
import CustomContent from './TabsCustomContent';
import ContentWrapper from './TabsContentWrapper';
import type { TabsProps } from './types';
export type * from './types';
type TabsWithStatics = ((props: TabsProps) => ReactNode) & {
    Content: typeof CustomContent;
    ContentWrapper: typeof ContentWrapper;
};
declare const Tabs: TabsWithStatics;
export default Tabs;
export declare const Dummy: ({ children }: {
    children: ReactNode;
}) => import("react").JSX.Element;
