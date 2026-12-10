/**
 * Web Drawer Component
 *
 */
import type { JSX } from 'react';
import type { DialogContentProps } from './types';
export default function DialogContent({ modalContent, navContent, headerContent, alignContent, className, preventCoreStyle, spacing, fullscreen, noAnimation, noAnimationOnMobile, minWidth: minWidthProp, maxWidth: maxWidthProp, variant, confirmType, icon, description, status, hideDecline, hideConfirm, onConfirm, onDecline, declineText, confirmText, scrollbarGutter, ...rest }: DialogContentProps): JSX.Element;
