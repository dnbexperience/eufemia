/**
 * False on the server and during hydration, true in all other client renders.
 * Set `waitForHydration` to false to skip the extra render after hydration.
 */
export default function useCanUseDOM({ waitForHydration, }?: {
    waitForHydration?: boolean;
}): boolean;
