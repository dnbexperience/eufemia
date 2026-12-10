import type { JSX } from 'react';
import DrawerBody from './parts/DrawerBody';
import DrawerHeader from './parts/DrawerHeader';
import DrawerNavigation from './parts/DrawerNavigation';
import type { DrawerProps, DrawerContentProps } from './types';
export type DrawerAllProps = DrawerProps & DrawerContentProps;
declare function Drawer(ownProps: DrawerAllProps): JSX.Element;
declare namespace Drawer {
    export { DrawerBody as Body };
    export { DrawerHeader as Header };
    export { DrawerNavigation as Navigation };
}
export default Drawer;
