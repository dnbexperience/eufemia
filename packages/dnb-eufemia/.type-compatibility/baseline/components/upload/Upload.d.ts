import useUpload from './useUpload';
import { uploadDefaultProps } from './UploadContext';
import type { UploadAllProps } from './types';
export type * from './types';
export { uploadDefaultProps };
declare const Upload: {
    (localProps: UploadAllProps): import("react").JSX.Element;
    useUpload: typeof useUpload;
};
export default Upload;
