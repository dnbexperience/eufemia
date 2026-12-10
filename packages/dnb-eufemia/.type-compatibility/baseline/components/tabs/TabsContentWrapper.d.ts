import type { HTMLProps, ReactNode } from 'react';
import type { InnerSpaceType } from '../../shared/types';
export default function ContentWrapper({ id, children, selectedKey, contentStyle, animate, contentInnerSpace, nested, className, style, ...rest }: TabsContentWrapperProps): import("react").JSX.Element;
import type { SectionVariants } from '../Section';
export type TabsContentWrapperSelectedKey = string | number;
export type TabsContentWrapperChildren = ReactNode | ((...args: any[]) => ReactNode);
export type TabsContentWrapperProps = {
    id: string;
    selectedKey?: TabsContentWrapperSelectedKey;
    contentStyle?: SectionVariants | string;
    animate?: boolean;
    contentInnerSpace?: InnerSpaceType | boolean;
    children?: TabsContentWrapperChildren;
    /** Internal: set by <Tabs> for its own tabpanel so it does not self-register presence. */
    nested?: boolean;
} & Omit<HTMLProps<HTMLElement>, 'children' | 'ref' | 'onAnimationStart' | 'onAnimationEnd'>;
