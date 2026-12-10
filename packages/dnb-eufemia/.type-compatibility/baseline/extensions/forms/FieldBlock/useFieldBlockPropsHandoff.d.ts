import type { FieldBlockProps } from './FieldBlock';
/** Passes field props by id within a scoped render or the browser. */
export declare function useFieldBlockPropsHandoff(id: string): {
    set(props: FieldBlockProps): void;
    get(): FieldBlockProps | undefined;
};
