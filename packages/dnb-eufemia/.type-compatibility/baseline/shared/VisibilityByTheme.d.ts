import type { ReactNode } from 'react';
import type { ThemeNames, ThemeProps } from './Theme';
type VisibilityByThemeProps = {
    /**
     * A valid theme brand or object.
     * Will pass children on a match.
     */
    visible?: ThemeParams;
    /**
     * A valid theme brand or object.
     * Will omit passing children on a match.
     * NB: "visible" takes presence over "hidden"
     */
    hidden?: ThemeParams;
    /**
     * Any kind of a React Node that should render on a match.
     */
    children: ReactNode;
};
type ThemeItem = ThemeNames | ThemeProps;
type ThemeParams = ThemeItem | Array<ThemeItem>;
declare function VisibilityByTheme({ children, visible, hidden, }: VisibilityByThemeProps): ReactNode;
declare namespace VisibilityByTheme {
    var Brand: () => "Carnegie" | "Eiendom" | "Sbanken" | "DNB";
    var Name: () => "Carnegie" | "Eiendom" | "Sbanken" | "DNB";
}
export default VisibilityByTheme;
