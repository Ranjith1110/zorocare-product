import type { FC } from 'react';
import AdminDoctorConsultationDetails from './detailed-services/AdminDoctorConsultationDetails';
import AdminOrderMedicineDetails from './detailed-services/AdminOrderMedicineDetails';
import AdminHealthCheckupDetails from './detailed-services/AdminHealthCheckupDetails';
import AdminCareProgramsDetails from './detailed-services/AdminCareProgramsDetails';
import AdminWellnessProgramsDetails from './detailed-services/AdminWellnessProgramsDetails';
import AdminAmbulanceServicesDetails from './detailed-services/AdminAmbulanceServicesDetails';
import AdminNRIServicesDetails from './detailed-services/AdminNRIServicesDetails';
import AdminDentalServicesDetails from './detailed-services/AdminDentalServicesDetails';
import AdminEyeCareServicesDetails from './detailed-services/AdminEyeCareServicesDetails';
import AdminOpticalServicesDetails from './detailed-services/AdminOpticalServicesDetails';

import type { ServiceData } from '../../types/service';
export type { ServiceData } from '../../types/service';

interface AdminManageServiceDetailsProps {
    service: ServiceData | null;
}

const AdminManageServiceDetails: FC<AdminManageServiceDetailsProps> = ({ service }) => {
    if (!service) return null;

    switch (service.name) {
        case 'Instant Doctor Consultation':
            return <AdminDoctorConsultationDetails service={service} />;
        case 'Order Medicine':
            return <AdminOrderMedicineDetails service={service} />;
        case 'Health Checkup Booking':
            return <AdminHealthCheckupDetails service={service} />;
        case 'Care Programs': 
            return <AdminCareProgramsDetails service={service} />;
        case 'Wellness Programs': 
            return <AdminWellnessProgramsDetails service={service} />;
        case 'Ambulance Services': 
            return <AdminAmbulanceServicesDetails service={service} />;
        case 'NRI Services': 
            return <AdminNRIServicesDetails service={service} />;
        case 'Dental Services': 
            return <AdminDentalServicesDetails service={service} />;
        case 'Eye Care Services': 
            return <AdminEyeCareServicesDetails service={service} />;
        case 'Optical Services':
            return <AdminOpticalServicesDetails service={service} />;
        default:
            return (
                <div className="bg-app-surface p-4 rounded-lg border border-app-divider shadow-sm text-center">
                    <h3 className="text-xl font-bold text-app-text mb-2">{service.name}</h3>
                    <p className="text-app-muted">Detailed management module for this service is currently under construction.</p>
                </div>
            );
    }
};

export default AdminManageServiceDetails;