/**
 * Web Space Component
 *
 */
import type { HTMLProps, Ref } from 'react';
import type { DynamicElement, SpacingProps } from '../../../baseline/shared/types';
import type { SkeletonShow } from '../../../baseline/components/Skeleton';
import type { InnerSpaceType } from '../../../baseline/components/space/types';
import SpaceResponsive from '../../../baseline/components/space/SpaceResponsive';
export type SpaceProps = {
    /**
     * Defines the HTML element used. Defaults to `div`.
     */
    element?: DynamicElement;
    /**
     * If set to `true`, then `display: inline-block;` is used, so the HTML elements get aligned horizontally. Defaults to `false`.
     */
    inline?: boolean;
    /**
     * If set to `true`, then a wrapper with `display: flow-root;` is used. This way you avoid **Margin Collapsing**. Defaults to `false`. _Note:_ You can't use `inline={true}` in combination.
     */
    noCollapse?: boolean;
    /**
     * If set to `true`, then the space element will be 100% in `width`.
     */
    stretch?: boolean;
    /**
     * If set to `true`, a loading skeleton will be shown. Defaults to `false`.
     */
    skeleton?: SkeletonShow;
    /**
     * Send along a custom React Ref.
     * Default: `null`
     */
    ref?: Ref<HTMLElement>;
} & Omit<SpacingProps, 'innerSpace'> & {
    innerSpace?: InnerSpaceType;
};
export type SpaceAllProps = SpaceProps & Omit<HTMLProps<HTMLElement>, 'ref'>;
declare function Space(props: SpaceAllProps): import("react").JSX.Element;
declare namespace Space {
    export { SpaceResponsive as ResponsiveContext };
}
export default Space;
