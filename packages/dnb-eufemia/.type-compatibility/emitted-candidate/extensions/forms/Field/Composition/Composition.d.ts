import type { FieldBlockProps } from '../../FieldBlock';
export type FieldCompositionProps = Pick<FieldBlockProps, 'id' | 'label' | 'labelDescription' | 'labelDescriptionInline' | 'labelSrOnly' | 'labelSize' | 'width' | 'align' | 'contentWidth' | 'disabled' | 'error' | 'warning' | 'info' | 'children' | 'help' | 'className' | 'space'>;
declare function CompositionField(props: FieldCompositionProps): import("react").JSX.Element;
export default CompositionField;
