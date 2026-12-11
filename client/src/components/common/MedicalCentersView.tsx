import type { FC } from 'react';
import MedicalCenters from '../medical-centers/MedicalCenters';

/** Shared Medical Centers module used by both the Super Admin and Admin pages. */
const MedicalCentersView: FC = () => <MedicalCenters />;

export default MedicalCentersView;
