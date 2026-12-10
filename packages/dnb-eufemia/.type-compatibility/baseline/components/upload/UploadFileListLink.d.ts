import type { SpacingProps } from '../../shared/types';
export type UploadFileLinkProps = UploadFileAnchorProps & UploadFileButtonProps;
export declare const UploadFileLink: (props: UploadFileLinkProps) => import("react").JSX.Element;
export default UploadFileLink;
type UploadFileButtonProps = {
    text: string;
    onClick?: () => void;
} & SpacingProps;
type UploadFileAnchorProps = {
    text: string;
    href: string;
    download?: boolean;
    /** The download name when `text` is not the file name. */
    fileName?: string;
} & SpacingProps;
