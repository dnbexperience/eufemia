/**
 * VippsWalletButton Component
 *
 */
import { type ButtonProps } from '../../components/button/Button';
export type VippsWalletButtonProps = Omit<ButtonProps, 'variant'> & {
    pending?: boolean;
};
export default function VippsWalletButton({ className, pending, ...props }: VippsWalletButtonProps): import("react").JSX.Element;
export declare function VippsLogo(): import("react").JSX.Element;
