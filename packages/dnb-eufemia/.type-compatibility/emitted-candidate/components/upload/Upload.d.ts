import useUpload from './useUpload';
import { uploadDefaultProps } from './UploadContext';
import type { UploadAllProps } from './types';
export type * from './types';
export { uploadDefaultProps };
declare function Upload(localProps: UploadAllProps): import("react").JSX.Element;
declare namespace Upload {
    export { useUpload };
}
export default Upload;
