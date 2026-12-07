import type { FC } from 'react';
import MedicalCentersView from '../common/MedicalCentersView';

const AdminMedicalCentersCom: FC = () => (
    <MedicalCentersView
        workspaceTitle={() => 'Clinic Workspace'}
        workspaceSubtitle={(name) => `Currently managing operations for ${name}`}
    />
);

export default AdminMedicalCentersCom;
