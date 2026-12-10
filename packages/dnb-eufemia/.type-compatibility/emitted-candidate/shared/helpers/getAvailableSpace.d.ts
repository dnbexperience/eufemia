type VerticalBounds = {
    top: number;
    bottom: number;
};
export declare function getViewportBounds(): {
    top: number;
    bottom: number;
    height: number;
};
/** Available vertical space in the same coordinate system as the anchor. */
export default function getAvailableSpace(anchor: VerticalBounds, { viewport, margin, offset, }?: {
    viewport?: VerticalBounds;
    margin?: number;
    offset?: number;
}): {
    top: number;
    bottom: number;
    above: number;
    below: number;
};
export {};
