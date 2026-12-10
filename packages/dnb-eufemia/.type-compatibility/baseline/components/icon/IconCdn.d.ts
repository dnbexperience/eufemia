import type { IconProps } from './Icon';
import type { ContextProps } from '../../shared/Context';
export declare function renderCdnIcon({ icon, iconBaseUrl, size, inheritColor, iconParams, }: IconProps & {
    icon: string;
    iconParams: Record<string, unknown>;
    iconBaseUrl?: ContextProps['iconBaseUrl'];
}): import("react").JSX.Element;
