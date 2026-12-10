import { useState } from 'react';
import { useLocation } from 'react-router-dom';
import ServiceDetailShell from '../ServiceDetailShell';
import type { ServiceDetailProps } from '../serviceTypes';
import { mountingRole } from '../../../care/careApi';
import { NriManagement } from '../../../care/NriManagement';
import { RulesPanel, ServiceOverview } from '../../../care/ServiceTabs';
const tabs = ['Overview', 'NRI Request', 'NRI Package', 'History', 'Settings'].map(label => ({ id: label, label }));

const rules: [string, string][] = [
    ['Dual currency', 'Each package carries a price in the country currency and a price in Indian rupees. Both are entered by an administrator; no exchange rate is used.'],
    ['Price snapshot', 'An inquiry keeps the package name and both prices as they were when it was submitted, even if the package changes later.'],
    ['Lead lifecycle', 'New, Contacted, In Progress, then Converted or Closed. Converted means the customer agreed to proceed.'],
    ['Service status', 'Delivery of the service is tracked separately once a lead is converted. Quoted prices are not revenue.'],
];

export default function NRIServicesDetails({ service }: ServiceDetailProps) {
    const [tab, setTab] = useState('Overview');
    const role = mountingRole(useLocation().pathname);
    return <ServiceDetailShell service={service} kpis={[]} tabs={tabs} activeTab={tab} onTabChange={setTab}>
        {tab === 'Overview' ? <ServiceOverview role={role} service="nri" /> : tab === 'Settings' ? <RulesPanel title="NRI rules" rules={rules} /> : <NriManagement role={role} tab={tab} />}
    </ServiceDetailShell>;
}
