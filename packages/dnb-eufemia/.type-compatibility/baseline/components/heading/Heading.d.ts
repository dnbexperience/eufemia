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
declare namespace Heading {
    var Level: typeof HeadingProvider;
    var Increase: (props: HeadingStaticProps) => JSX.Element;
    var Decrease: (props: HeadingStaticProps) => JSX.Element;
    var Up: (props: HeadingStaticProps) => JSX.Element;
    var Down: (props: HeadingStaticProps) => JSX.Element;
    var Reset: (props: HeadingStaticProps) => JSX.Element;
    var resetLevels: typeof import("./HeadingHelpers").resetLevels;
    var setNextLevel: typeof import("./HeadingHelpers").setNextLevel;
}
export default Heading;
type HeadingStaticProps = Omit<HeadingAllProps, 'ref' | 'size'>;
export { resetAllLevels, resetLevels, setNextLevel };
