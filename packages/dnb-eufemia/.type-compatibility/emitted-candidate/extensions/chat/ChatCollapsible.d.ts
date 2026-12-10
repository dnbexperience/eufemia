import type { ReactNode } from 'react';
type ChatCollapsibleProps = {
    label: ReactNode;
    open: boolean;
    onToggle: () => void;
    children: ReactNode;
};
declare function ChatCollapsible({ label, open, onToggle, children, }: ChatCollapsibleProps): import("react").JSX.Element;
export default ChatCollapsible;
