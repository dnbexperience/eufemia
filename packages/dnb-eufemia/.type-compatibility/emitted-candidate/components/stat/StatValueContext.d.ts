type StatValueContextValue = {
    useBasisSize: boolean;
    defaultMainWeight: 'regular' | 'medium' | null;
};
declare const StatValueContext: import("react").Context<StatValueContextValue>;
export default StatValueContext;
