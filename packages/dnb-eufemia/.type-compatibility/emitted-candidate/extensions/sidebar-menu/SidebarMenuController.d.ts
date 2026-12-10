import type { SidebarMenuContent, SidebarMenuController } from './types';
/** Returns a controller that can update props and content before or after a menu mounts. */
export declare function getController(id: string): SidebarMenuController;
export declare function useSidebarMenuProps<Props>(id: string | undefined, props: Props, target: 'menu' | 'responsive'): Props;
export declare function useSidebarMenuContent(id: string | undefined, data: SidebarMenuContent['data'], sections: SidebarMenuContent['sections']): SidebarMenuContent;
