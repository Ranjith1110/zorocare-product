import type { FC } from 'react';

import AmbulanceServicesDetails from './details/AmbulanceServicesDetails';
import CareProgramsDetails from './details/CareProgramsDetails';
import DentalServicesDetails from './details/DentalServicesDetails';
import DoctorConsultationDetails from './details/DoctorConsultationDetails';
import EyeCareServicesDetails from './details/EyeCareServicesDetails';
import HealthCheckupDetails from './details/HealthCheckupDetails';
import NRIServicesDetails from './details/NRIServicesDetails';
import OpticalServicesDetails from './details/OpticalServicesDetails';
import OrderMedicineDetails from './details/OrderMedicineDetails';
import WellnessProgramsDetails from './details/WellnessProgramsDetails';
import { Panel } from './serviceUi';
import type { ServiceData } from './serviceTypes';

/**
 * Picks the Manage Service screen for a catalog service. One switch serves both the Super Admin and
 * Admin portals, so a service is implemented exactly once.
 */
const ManageServiceDetails: FC<{ service: ServiceData | null }> = ({ service }) => {
  if (!service) return null;
  switch (service.name) {
    case 'Instant Doctor Consultation':
      return <DoctorConsultationDetails service={service} />;
    case 'Order Medicine':
      return <OrderMedicineDetails service={service} />;
    case 'Health Checkup Booking':
      return <HealthCheckupDetails service={service} />;
    case 'Care Programs':
      return <CareProgramsDetails service={service} />;
    case 'Wellness Programs':
      return <WellnessProgramsDetails service={service} />;
    case 'Ambulance Services':
      return <AmbulanceServicesDetails service={service} />;
    case 'NRI Services':
      return <NRIServicesDetails service={service} />;
    case 'Dental Services':
      return <DentalServicesDetails service={service} />;
    case 'Eye Care Services':
      return <EyeCareServicesDetails service={service} />;
    case 'Optical Services':
      return <OpticalServicesDetails service={service} />;
    default:
      return (
        <Panel className="p-6 text-center">
          <h3 className="mb-1 text-lg font-semibold text-fg">{service.name}</h3>
          <p className="text-[13px] text-fg-muted">The detailed management module for this service is under construction.</p>
        </Panel>
      );
  }
};

export default ManageServiceDetails;
