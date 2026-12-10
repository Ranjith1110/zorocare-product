import type { FC } from 'react';

import ProgramServiceDetails from './ProgramServiceDetails';
import type { ProgramServiceConfig } from './programServiceTypes';
import type { ServiceDetailProps } from '../serviceTypes';

const CONFIG: ProgramServiceConfig = {
  service: 'care',
  words: {
    singular: 'Care',
    searchPlaceholder: 'Search care programs...',
    formTitle: 'Create New Care Program',
    formSubtitle: 'Configure details, services, and pricing',
    namePlaceholder: 'e.g., Cancer Care Program',
    servicesPlaceholder: 'e.g., Doctor Consults, Nursing, Medicine Delivery...',
    reportHeader: 'Care Program',
    reportsTitle: 'Program Performance Report',
  },
};

const CareProgramsDetails: FC<ServiceDetailProps> = ({ service }) => <ProgramServiceDetails service={service} config={CONFIG} />;

export default CareProgramsDetails;
