import type { ReactNode } from 'react';
import type { SharedStateId } from '../../../../shared/helpers/useSharedState';
export type FormOutletProps = {
    /**
     * Required Form.Handler id used to link this outlet to a specific form context.
     */
    formHandlerId: SharedStateId;
    /**
     * Content rendered inside the linked Form.Handler context.
     */
    children: ReactNode;
};
declare function Outlet(props: FormOutletProps): import("react").JSX.Element;
export default Outlet;
