import type { ReactNode } from 'react';
import type { SectionContextState } from '../../../../../baseline/extensions/forms/Form/Section/SectionContext';
import ViewContainer from '../../../../../baseline/extensions/forms/Form/Section/ViewContainer/index';
import EditContainer from '../../../../../baseline/extensions/forms/Form/Section/EditContainer/index';
import Toolbar from '../../../../../baseline/extensions/forms/Form/Section/Toolbar/index';
import type { DataContextProviderProps as DataContextProps } from '../../../../../baseline/extensions/forms/DataContext/Provider/index';
import type { ContainerMode } from '../../../../../baseline/extensions/forms/Form/Section/containers/SectionContainer';
import type { Path, FieldProps, Schema } from '../../../../../baseline/extensions/forms/types';
import type { JsonObject } from '../../../../../baseline/extensions/forms/utils/json-pointer/index';
import type { SharedFieldBlockProps } from '../../../../../baseline/extensions/forms/FieldBlock/index';
export type OverwritePropsDefaults = {
    [key: Path]: (FieldProps & SharedFieldBlockProps) | OverwritePropsDefaults;
};
export type SectionBaseProps<overwriteProps = OverwritePropsDefaults, Data extends JsonObject = JsonObject> = {
    /**
     * A path to the section (JSON Pointer). When defined, fields inside the section will get this path as a prefix of their own path.
     */
    path?: Path;
    /**
     * Overwrite field properties for the section.
     */
    overwriteProps?: overwriteProps | OverwritePropsDefaults;
    /**
     * Makes all fields inside it required.
     */
    required?: boolean;
    /**
     * If set to `true`, the whole section will be validated initially. All fields will then automatically get `validateInitially` and show their error messages. Can be useful in combination with `containerMode="auto"`.
     */
    validateInitially?: boolean;
    /**
     * Defines the container mode. Can be `view`, `edit` or `auto`.
     * When set to `auto`, the mode will initially be "edit" if fields contain errors.
     * Defaults to `auto`.
     */
    containerMode?: ContainerMode;
    /**
     * If set to `true`, the section will stay in view mode and hide the edit toolbar.
     */
    disableEditing?: boolean;
    /**
     * Only for internal use and undocumented for now.
     * Prioritize error techniques for the section.
     * Can be `fieldSchema`, `sectionSchema` or `contextSchema.
     */
    errorPrioritization?: SectionContextState['errorPrioritization'];
} & Pick<DataContextProps<Data>, 'data' | 'defaultData' | 'onChange' | 'translations'>;
export type SectionProps<overwriteProps = OverwritePropsDefaults, Data extends JsonObject = JsonObject> = SectionBaseProps<overwriteProps, Data> & {
    /**
     * Schema to validate the section data.
     * Accepts AJV or Zod schemas and behaves like the schema passed to Form.Handler.
     */
    schema?: Schema | ((props: SectionBaseProps<overwriteProps, Data>) => Schema);
};
export type LocalProps<overwriteProps = OverwritePropsDefaults> = SectionProps<overwriteProps> & {
    children: ReactNode;
};
declare function SectionComponent<overwriteProps = OverwritePropsDefaults>(props: LocalProps<overwriteProps>): import("react").JSX.Element;
declare namespace SectionComponent {
    export { Toolbar };
    export { ViewContainer };
    export { EditContainer };
}
export default SectionComponent;
