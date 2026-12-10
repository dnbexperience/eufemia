import type { ValueProps } from '../../types';
import type { ValueProviderProps } from './ValueProvider';
declare function useValueProvider(props?: Omit<ValueProviderProps, 'children'>): {
    extend: <T extends ValueProps>(valueProps: T) => T;
    inheritedProps: {
        value?: unknown;
        label?: import("react").ReactNode;
        path?: import("../..").RegisteredPath;
        top?: import("../../../../shared/types").SpaceType;
        left?: import("../../../../shared/types").SpaceType;
        bottom?: import("../../../../shared/types").SpaceType;
        right?: import("../../../../shared/types").SpaceType;
        space?: import("../../../../shared/types").SpaceTypeAll | import("../../../../shared/types").SpaceTypeMedia;
        innerSpace?: import("../../../../shared/types").SpaceTypeAll | import("../../../../shared/types").SpaceTypeMedia;
        maxWidth?: "small" | "medium" | "large" | "auto";
        help?: import("../../../../components/help-button/HelpButtonInline").HelpProps;
        placeholder?: import("react").ReactNode;
        className?: string;
        defaultValue?: unknown;
        inline?: boolean;
        labelSrOnly?: boolean;
        transformIn?: (external: unknown | unknown) => unknown | unknown;
        toInput?: (external: unknown | unknown) => unknown | unknown;
        fromExternal?: (external: unknown) => unknown;
        itemPath?: import("../..").Path;
        inheritVisibility?: boolean;
        inheritLabel?: boolean;
        defaultLabel?: import("react").ReactNode;
        showEmpty?: boolean;
        transformLabel?: (label: import("react").ReactNode, parameters: {
            convertJsxToString: (label: import("react").ReactNode) => string;
        }) => import("react").ReactNode;
    };
    inheritedContext: ValueProps;
};
export default useValueProvider;
