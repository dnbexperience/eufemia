export type TableAlign = 'left' | 'center' | 'right' | null;
export type ListItem = {
    checked: boolean | null;
    children: Array<Block>;
};
export type Block = {
    type: 'paragraph';
    text: string;
} | {
    type: 'heading';
    level: 1 | 2 | 3 | 4 | 5 | 6;
    text: string;
} | {
    type: 'code';
    lang: string;
    value: string;
} | {
    type: 'blockquote';
    children: Array<Block>;
} | {
    type: 'list';
    ordered: boolean;
    start: number;
    tight: boolean;
    items: Array<ListItem>;
} | {
    type: 'table';
    align: Array<TableAlign>;
    header: Array<string>;
    rows: Array<Array<string>>;
} | {
    type: 'hr';
};
export type BlockWithSource = Block & {
    source: string;
};
/**
 * Splits markdown into top-level blocks.
 * Each block keeps its `source`, so finished blocks can be memoized while streaming.
 */
export declare function parseBlocks(markdown: string): Array<BlockWithSource>;
