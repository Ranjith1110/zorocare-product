import type { FC } from 'react';
import HealthcheckupsView from '../common/HealthcheckupsView';

const COPY = {
    intro: 'Manage and monitor health checkups for your employees and their dependents.',
    sponsoredNote: 'Health checkups sponsored for your employees under the corporate plan.',
    premiumNote: 'Premium health checkups available for employees with corporate discounts.',
    descriptions: [
        'Essential tests to assess overall health and fitness of employees.',
        'Advanced tests to evaluate cardiovascular health.',
        'Comprehensive tests to assess liver function and health.',
        'Monitor blood sugar and diabetes related parameters.',
        'Complete body checkup for overall employee wellness.',
        'Comprehensive checkup for busy professionals.',
        'In-depth evaluation of heart health.',
        'Assess lung health and respiratory wellness.',
        'Evaluate digestive system and related parameters.',
        'Specialized checkup for women\'s health.',
    ],
    steps: [
        { title: 'Check eligible checkups', description: 'sponsored for the team.' },
        { title: 'Select a date & preferred', description: 'lab/center.' },
        { title: 'Book health checkup', description: 'easily.' },
        { title: 'Visit the center and get', description: 'tests done.' },
        { title: 'Receive reports', description: 'digitally.' },
    ],
};

const CorporateHealthcheckupsCom: FC = () => <HealthcheckupsView copy={COPY} />;

export default CorporateHealthcheckupsCom;
