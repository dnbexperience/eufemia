import useUpload from '../../../baseline/components/upload/useUpload';
import { uploadDefaultProps } from '../../../baseline/components/upload/UploadContext';
import type { UploadAllProps } from '../../../baseline/components/upload/types';
export type * from '../../../baseline/components/upload/types';
export { uploadDefaultProps };
declare function Upload(localProps: UploadAllProps): import("react").JSX.Element;
declare namespace Upload {
    export { useUpload };
}
export default Upload;
