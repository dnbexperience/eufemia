/**
 * HTML Element
 *
 */
import type { JSX, Ref, RefObject } from 'react';
import type { TypographyContextType, TypographyProps, TypographyProviderProps, TypographySize, TypographyUseProps } from './types';
export type * from './types';
export declare const TypographyContext: import("react").Context<TypographyContextType>;
type TypographyInternalProps = {
    ref?: RefObject<HTMLElement> | Ref<unknown>;
};
type TypographyComponent = {
    (props: TypographyProps & TypographyInternalProps): JSX.Element;
    /** @deprecated use Typography.Context */
    Provider: typeof Provider;
    Context: typeof Provider;
};
declare const Typography: TypographyComponent;
declare const Provider: ({ children, ...rest }: TypographyProviderProps) => JSX.Element;
export default Typography;
export { Provider };
export declare function getHeadingLineHeightSize(fontSize: TypographySize): TypographySize;
/** Updates props.style based on props.proseMaxWidth and typography context values */
export declare const useTypography: <Props extends TypographyUseProps>({ proseMaxWidth: proseMaxWidthProp, ...rest }: Props) => Omit<Props & TypographyUseProps, "proseMaxWidth">;
