import type { ValueProps } from '../../../../../baseline/extensions/forms/types';
import type { ValueProviderProps } from '../../../../../baseline/extensions/forms/Value/Provider/ValueProvider';
declare function useValueProvider(props?: Omit<ValueProviderProps, 'children'>): {
    extend: <T extends ValueProps>(valueProps: T) => T;
    inheritedProps: {
        top?: import("../../../../../baseline/shared/types").SpaceType;
        right?: import("../../../../../baseline/shared/types").SpaceType;
        bottom?: import("../../../../../baseline/shared/types").SpaceType;
        left?: import("../../../../../baseline/shared/types").SpaceType;
        space?: import("../../../../../baseline/shared/types").SpaceTypeAll | import("../../../../../baseline/shared/types").SpaceTypeMedia;
        innerSpace?: import("../../../../../baseline/shared/types").SpaceTypeAll | import("../../../../../baseline/shared/types").SpaceTypeMedia;
        path?: import("../../../../../baseline/extensions/forms/index").RegisteredPath;
        itemPath?: import("../../../../../baseline/extensions/forms/index").Path;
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
        help?: import("../../../../../baseline/components/help-button/HelpButtonInline").HelpProps;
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
