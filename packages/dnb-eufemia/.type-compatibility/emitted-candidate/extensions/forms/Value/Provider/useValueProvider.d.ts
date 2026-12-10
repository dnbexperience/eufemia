import type { ValueProps } from '../../types';
import type { ValueProviderProps } from './ValueProvider';
declare function useValueProvider(props?: Omit<ValueProviderProps, 'children'>): {
    extend: <T extends ValueProps>(valueProps: T) => T;
    inheritedProps: {
        top?: import("../../../../shared/types").SpaceType;
        right?: import("../../../../shared/types").SpaceType;
        bottom?: import("../../../../shared/types").SpaceType;
        left?: import("../../../../shared/types").SpaceType;
        space?: import("../../../../shared/types").SpaceTypeAll | import("../../../../shared/types").SpaceTypeMedia;
        innerSpace?: import("../../../../shared/types").SpaceTypeAll | import("../../../../shared/types").SpaceTypeMedia;
        path?: import("../..").RegisteredPath;
        itemPath?: import("../..").Path;
        value?: unknown;
        defaultValue?: unknown;
        className?: string;
        label?: import("react").ReactNode;
        labelSrOnly?: boolean;
        inheritLabel?: boolean;
        defaultLabel?: import("react").ReactNode;
        inheritVisibility?: boolean;
        showEmpty?: boolean;
        placeholder?: import("react").ReactNode;
        inline?: boolean;
        maxWidth?: 'small' | 'medium' | 'large' | 'auto';
        help?: import("../../../../components/help-button/HelpButtonInline").HelpProps;
        transformLabel?: (label: import("react").ReactNode, parameters: {
            convertJsxToString: (label: import("react").ReactNode) => string;
        }) => import("react").ReactNode;
        transformIn?: (external: unknown | unknown) => unknown | unknown;
        toInput?: (external: unknown | unknown) => unknown | unknown;
        fromExternal?: (external: unknown) => unknown;
    };
    inheritedContext: ValueProps;
};
export default useValueProvider;
