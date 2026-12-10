import type { JSX } from 'react';
import DrawerBody from '../../../baseline/components/drawer/parts/DrawerBody';
import DrawerHeader from '../../../baseline/components/drawer/parts/DrawerHeader';
import DrawerNavigation from '../../../baseline/components/drawer/parts/DrawerNavigation';
import type { DrawerProps, DrawerContentProps } from '../../../baseline/components/drawer/types';
export type DrawerAllProps = DrawerProps & DrawerContentProps;
declare function Drawer(ownProps: DrawerAllProps): JSX.Element;
declare namespace Drawer {
    export { DrawerBody as Body };
    export { DrawerHeader as Header };
    export { DrawerNavigation as Navigation };
}
export default Drawer;
