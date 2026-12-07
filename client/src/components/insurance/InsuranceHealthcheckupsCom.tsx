import type { FC } from 'react';
import HealthcheckupsView from '../common/HealthcheckupsView';

const COPY = {
    intro: 'Choose from a wide range of health checkups to keep you and your family healthy.',
    sponsoredNote: 'Health checkups sponsored by your employer or insurance partner.',
    premiumNote: 'Book premium health checkups with best prices and offers.',
    descriptions: [
        'Essential tests to assess your overall health and fitness.',
        'Advanced tests to evaluate your heart health.',
        'Comprehensive tests to assess liver function and health.',
        'Monitor your blood sugar and diabetes related parameters.',
        'Complete body checkup for your overall wellness.',
        'Comprehensive checkup for busy professionals.',
        'In-depth evaluation of your heart health.',
        'Assess your lung health and respiratory wellness.',
        'Evaluate your digestive system and related parameters.',
        'Specialized checkup for women\'s health.',
    ],
    steps: [
        { title: 'Check eligible checkups', description: 'sponsored for you.' },
        { title: 'Select a date & preferred', description: 'lab/center.' },
        { title: 'Book your health checkup', description: 'easily.' },
        { title: 'Visit the center and get', description: 'your tests done.' },
        { title: 'Receive your reports', description: 'digitally.' },
    ],
};

const InsuranceHealthcheckupsCom: FC = () => <HealthcheckupsView copy={COPY} />;

export default InsuranceHealthcheckupsCom;
