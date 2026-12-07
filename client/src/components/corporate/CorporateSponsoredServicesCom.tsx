import type { FC } from 'react';
import SponsoredServicesView from '../common/SponsoredServicesView';

const COPY = {
    amountTitle: 'Total Spend',
    activeTitle: 'Active Enrollments',
    intro: 'Explore and manage sponsored healthcare services for your employees and their dependents.',
};

const CorporateSponsoredServicesCom: FC = () => <SponsoredServicesView copy={COPY} />;

export default CorporateSponsoredServicesCom;
