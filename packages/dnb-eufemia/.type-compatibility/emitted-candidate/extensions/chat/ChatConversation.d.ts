import type { ChatConversationControls, ChatConversationProps, ChatConversationScrollState, ChatConversationVisibility } from './types';
type Store<T> = {
    get: () => T;
    set: (value: T) => void;
    subscribe: (listener: () => void) => () => void;
    isActive: () => boolean;
};
export type ConversationApi = {
    controls: ChatConversationControls;
    scrollState: Store<ChatConversationScrollState>;
    visibility: Store<ChatConversationVisibility>;
};
export declare const ChatConversationContext: import("react").Context<ConversationApi>;
declare function ChatConversation(props: ChatConversationProps): import("react").JSX.Element;
/**
 * Scroll an `Chat.Conversation`. Inside the conversation it needs no `id`.
 */
export declare function useConversation(id?: string): ChatConversationControls;
/**
 * Whether an `Chat.Conversation` is scrolled to the start or the end.
 */
export declare function useConversationScrollState(id?: string): ChatConversationScrollState;
/**
 * Which messages of an `Chat.Conversation` are visible, and which turn the
 * user reads. The messages are only tracked while this hook is used.
 */
export declare function useConversationVisibility(id?: string): ChatConversationVisibility;
export declare const DEFAULT_SCROLL_STATE: ChatConversationScrollState;
export declare const NO_VISIBILITY: ChatConversationVisibility;
export declare function createStore<T extends Record<string, unknown>>(initial: T, onActiveChange?: (isActive: boolean) => void): Store<T>;
export declare function useRegisterConversation(id: string | undefined, api: ConversationApi): void;
export default ChatConversation;
