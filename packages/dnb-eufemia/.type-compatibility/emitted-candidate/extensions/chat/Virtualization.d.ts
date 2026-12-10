import type { ChatConversationDriver } from './types';
export type ConversationVirtualizationOptions = {
    /** Estimated message height in pixels until measured. */
    estimateSize?: number;
    /** Number of extra messages rendered on each side of the viewport. */
    overscan?: number;
};
export declare function createConversationVirtualization({ estimateSize, overscan, }?: ConversationVirtualizationOptions): ChatConversationDriver;
export declare const virtualizedConversation: ChatConversationDriver;
export default createConversationVirtualization;
