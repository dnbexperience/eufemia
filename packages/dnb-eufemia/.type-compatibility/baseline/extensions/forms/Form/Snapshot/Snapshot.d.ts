import type { ReactNode } from 'react';
import type { SharedStateId } from '../../../../shared/helpers/useSharedState';
export type SnapshotId = SharedStateId | number;
export type SnapshotName = string;
export type SnapshotProps = {
    name: SnapshotName;
    children: ReactNode;
};
declare function SnapshotProvider(props: SnapshotProps): import("react").JSX.Element;
export default SnapshotProvider;
