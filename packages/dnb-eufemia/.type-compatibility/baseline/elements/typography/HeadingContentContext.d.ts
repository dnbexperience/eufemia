import type { ReactNode } from 'react';
import type { ThemeProps } from '../../shared/Theme';
import type { TypographyProps } from './types';
type HeadingContentRenderer = (children: ReactNode, options: Pick<TypographyProps, 'family' | 'size'> & Pick<ThemeProps, 'brand'>) => ReactNode;
declare const _default: import("react").Context<HeadingContentRenderer>;
export default _default;
