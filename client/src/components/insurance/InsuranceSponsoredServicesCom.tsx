import type { FC } from 'react';
import SponsoredServicesView from '../common/SponsoredServicesView';

const COPY = {
    amountTitle: 'Amount Sponsored',
    activeTitle: 'Active Sponsored',
    intro: 'Explore and book sponsored healthcare services for your employees and their dependents.',
};

const InsuranceSponsoredServicesCom: FC = () => <SponsoredServicesView copy={COPY} />;

export default InsuranceSponsoredServicesCom;
