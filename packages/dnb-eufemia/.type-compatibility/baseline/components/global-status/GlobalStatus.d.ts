/**
 * Web GlobalStatus Component
 */
import type { ReactNode } from 'react';
import GlobalStatusController, { GlobalStatusInterceptor, GlobalStatusRemove } from './GlobalStatusController';
import type { GlobalStatusInterceptorProps, GlobalStatusProps } from './types';
export type * from './types';
type GlobalStatusWithStatics = ((props: GlobalStatusProps) => ReactNode) & {
    create: (props: GlobalStatusInterceptorProps) => GlobalStatusInterceptor;
    Update: (props: GlobalStatusInterceptorProps) => any;
    Add: typeof GlobalStatusController;
    Remove: typeof GlobalStatusRemove;
};
declare const GlobalStatus: GlobalStatusWithStatics;
export default GlobalStatus;
