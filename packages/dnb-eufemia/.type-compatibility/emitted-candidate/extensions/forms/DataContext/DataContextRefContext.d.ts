import type { ContextState } from './Context';
export type DataContextRef = {
    current: ContextState | undefined;
};
declare const DataContextRefContext: import("react").Context<DataContextRef>;
export default DataContextRefContext;
