/**
 * Web Heading Component
 *
 */
import type { JSX } from 'react';
import HeadingProvider from './HeadingProvider';
import { resetLevels, resetAllLevels, setNextLevel } from './HeadingHelpers';
import type { HeadingAllProps } from './types';
export type * from './types';
declare function Heading(props: HeadingAllProps): JSX.Element;
export default Heading;
declare namespace Heading {
    export { HeadingProvider as Level };
    export var Increase: (props: HeadingStaticProps) => JSX.Element;
    export var Decrease: (props: HeadingStaticProps) => JSX.Element;
    export var Up: (props: HeadingStaticProps) => JSX.Element;
    export var Down: (props: HeadingStaticProps) => JSX.Element;
    export var Reset: (props: HeadingStaticProps) => JSX.Element;
    export { resetLevels };
    export { setNextLevel };
}
type HeadingStaticProps = Omit<HeadingAllProps, 'ref' | 'size'>;
export { resetAllLevels, resetLevels, setNextLevel };
