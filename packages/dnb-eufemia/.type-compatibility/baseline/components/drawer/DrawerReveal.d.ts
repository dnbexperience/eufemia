import type { DrawerDriver } from './types';
export type DrawerRevealOptions = {
    /** CSS selector for the page surfaces to move. Keep the Drawer outside these surfaces. */
    target: string;
};
/** Create once outside rendering to preserve the Drawer state. */
export declare function createDrawerReveal({ target, }: DrawerRevealOptions): DrawerDriver;
