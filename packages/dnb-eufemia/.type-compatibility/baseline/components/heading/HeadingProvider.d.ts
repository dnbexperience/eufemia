/**
 * Web Heading Provider
 *
 */
import type { HTMLProps } from 'react';
import type { HeadingProps } from './Heading';
export type HeadingProviderProps = HeadingProps;
export type HeadingProviderAllProps = HeadingProviderProps & HTMLProps<HTMLElement>;
export default function HeadingProvider(props: HeadingProviderAllProps): import("react").JSX.Element;
