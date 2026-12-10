/**
 * Web FormStatus Component
 */
import type { MemoExoticComponent, ReactNode, Ref } from 'react';
import type { ErrorIconProps, FormStatusProps, InfoIconProps, MarketingIconProps, SuccessIconProps, WarnIconProps } from './types';
export type * from './types';
/**
 * Shared status-related props used by form components that display a FormStatus.
 */
export type FormStatusIcon = typeof ErrorIcon | typeof WarnIcon | typeof InfoIcon | typeof SuccessIcon | typeof MarketingIcon;
declare const FormStatus: MemoExoticComponent<(props: FormStatusProps & {
    ref?: Ref<HTMLElement>;
}) => ReactNode>;
export default FormStatus;
export declare const ErrorIcon: (props: ErrorIconProps) => import("react").JSX.Element;
export declare const WarnIcon: (props: WarnIconProps) => import("react").JSX.Element;
export declare const InfoIcon: (props: InfoIconProps) => import("react").JSX.Element;
export declare const SuccessIcon: (props: SuccessIconProps) => import("react").JSX.Element;
export declare const MarketingIcon: (props: MarketingIconProps) => import("react").JSX.Element;
export declare function setMaxWidthToElement({ element, id, widthElement, widthSelector, }: {
    element: HTMLElement;
    id?: string | null;
    widthElement?: HTMLElement | null;
    widthSelector?: string | null;
}): void;
