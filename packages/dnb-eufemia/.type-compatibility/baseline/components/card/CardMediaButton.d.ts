import type { MouseEvent, RefObject } from 'react';
import type { ButtonProps } from '../button/Button';
type PlaybackClickHandler = (event: MouseEvent<HTMLButtonElement>) => void | boolean;
export type CardMediaButtonProps = Omit<ButtonProps, 'href' | 'type' | 'icon' | 'transitionState' | 'onClick'> & {
    /** Override the translated play label. */
    playTitle?: string;
    /** Override the translated pause label. */
    pauseTitle?: string;
    /** Handles custom playback, or runs before toggling video playback. Return false to cancel the video toggle. */
    onClick?: PlaybackClickHandler;
} & ({
    /** Stable ref attached to the video element. Replacement elements are detected after commits. */
    videoRef: RefObject<HTMLVideoElement | null>;
    /** Autoplay muted video unless reduced motion is enabled. Defaults to true. */
    autoPlay?: boolean;
    playing?: never;
} | {
    /** Current playback state for a custom player. The application owns playback and motion preferences. */
    playing: boolean;
    onClick: PlaybackClickHandler;
    videoRef?: never;
    autoPlay?: never;
});
declare function CardMediaButton(props: CardMediaButtonProps): import("react").JSX.Element;
export default CardMediaButton;
