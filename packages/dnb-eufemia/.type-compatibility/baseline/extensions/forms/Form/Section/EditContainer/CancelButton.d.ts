import type { ComponentProps } from 'react';
import { Button } from '../../../../../components';
type Props = ComponentProps<typeof Button> & {
    showConfirmDialog?: boolean;
};
export default function CancelButton({ showConfirmDialog, ...buttonProps }: Props): import("react").JSX.Element;
export {};
