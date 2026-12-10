export type OutsideClickEvent = MouseEvent | TouchEvent | KeyboardEvent;
export type OutsideClickOptions = {
    /**
     * Returns `true` when the target counts as inside, like a trigger or the content.
     */
    isInside: (target: Node, event: Event) => boolean;
    /**
     * Called on a press, a tap or a released key outside.
     */
    onOutsideClick: (event: OutsideClickEvent) => void;
    /**
     * Listen in the capture phase, so events that are stopped from propagating still count.
     * Defaults to `false`.
     */
    capture?: boolean;
    /**
     * The released keys that count, like `Tab` when it moves the focus out.
     * Defaults to all keys. An empty list ignores the keyboard.
     */
    keys?: Array<string>;
    /**
     * The event that counts as a mouse or pen press. Defaults to `mousedown`.
     */
    pressEvent?: 'mousedown' | 'pointerdown';
    /**
     * Gets the events that a parent stops before they reach the document.
     */
    subscribe?: (listener: (event: Event) => void) => () => void;
};
/**
 * Calls `onOutsideClick` when the user presses outside.
 * A tap counts, but a touch that scrolls does not.
 * Returns a function that removes the listeners.
 */
export declare function addOutsideClickListener({ isInside, onOutsideClick, capture, keys, pressEvent, subscribe, }: OutsideClickOptions): () => any;
/**
 * Calls `onOutsideClick` while `enabled` when the user presses outside.
 */
export default function useOutsideClick({ enabled, ...options }: OutsideClickOptions & {
    enabled: boolean;
}): void;
