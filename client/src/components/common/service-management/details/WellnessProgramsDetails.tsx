import type { FC } from 'react';

import ProgramServiceDetails from './ProgramServiceDetails';
import type { ProgramServiceConfig } from './programServiceTypes';
import type { ServiceDetailProps } from '../serviceTypes';

const CONFIG: ProgramServiceConfig = {
  service: 'wellness',
  words: {
    singular: 'Wellness',
    searchPlaceholder: 'Search wellness programs...',
    formTitle: 'Create New Wellness Program',
    formSubtitle: 'Configure details, services, and pricing',
    namePlaceholder: 'e.g., Mindfulness & Meditation',
    servicesPlaceholder: 'e.g., Live Sessions, 1-on-1 Consults, Diet Plan...',
    reportHeader: 'Wellness Program',
    reportsTitle: 'Program Performance Report',
  },
};

const WellnessProgramsDetails: FC<ServiceDetailProps> = ({ service }) => <ProgramServiceDetails service={service} config={CONFIG} />;

export default WellnessProgramsDetails;
