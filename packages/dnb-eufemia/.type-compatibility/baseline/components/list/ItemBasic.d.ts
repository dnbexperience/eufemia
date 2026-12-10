import type { ReactNode } from 'react';
import type { ItemContentProps } from './ItemContent';
import type { IconIcon } from '../icon/Icon';
export type ItemBasicProps = {
    id?: string;
    icon?: IconIcon;
    title?: ReactNode;
    /**
     * Select the internal Flex layout engine of the row. Defaults to `css`, which leaves the children unchanged, so cells rendered by your own components are placed like cells used directly. When `gap`, `rowGap` or `divider` is set, it defaults to `legacy`, so the row keeps the spacing it had before. Use `legacy` only as a temporary compatibility fallback.
     * Default: `'css'`
     */
    layoutEngine?: ItemContentProps['layoutEngine'];
} & Omit<ItemContentProps, 'title' | 'layoutEngine'>;
declare function ItemBasic(props: ItemBasicProps): import("react").JSX.Element;
export default ItemBasic;
