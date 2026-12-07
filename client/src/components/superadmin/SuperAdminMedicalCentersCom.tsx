import type { FC } from 'react';
import MedicalCentersView from '../common/MedicalCentersView';

const SuperAdminMedicalCentersCom: FC = () => (
    <MedicalCentersView
        workspaceTitle={(name) => `${name} Workspace`}
        workspaceSubtitle={() => 'Manage bookings, checkups, reports, and settings for this clinic.'}
    />
);

export default SuperAdminMedicalCentersCom;
