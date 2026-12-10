export type Inline = {
    type: 'text';
    value: string;
} | {
    type: 'strong' | 'em' | 'del';
    children: Array<Inline>;
} | {
    type: 'code';
    value: string;
} | {
    type: 'link';
    href: string;
    title?: string;
    children: Array<Inline>;
} | {
    type: 'image';
    src: string;
    alt: string;
    title?: string;
} | {
    type: 'br';
};
export type ParseInlineOptions = {
    /**
     * Treat the text as still streaming: unclosed emphasis and code is closed at the end,
     * and unfinished links and images are hidden until they are complete.
     */
    incomplete?: boolean;
};
export declare function parseInline(text: string, { incomplete }?: ParseInlineOptions): Array<Inline>;
