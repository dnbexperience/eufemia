import type { HTMLAttributes } from 'react';
export type ChatCodeBlockProps = HTMLAttributes<HTMLPreElement> & {
    code: string;
    language?: string;
};
export default function ChatCodeBlock({ code, language, children, className, ...rest }: ChatCodeBlockProps): import("react").JSX.Element;
