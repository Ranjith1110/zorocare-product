import { useState } from 'react';
import { useLocation } from 'react-router-dom';
import ServiceDetailShell from '../ServiceDetailShell';
import type { ServiceDetailProps } from '../serviceTypes';
import { mountingRole } from '../../../care/careApi';
import { OpticalManagement } from '../../../care/OpticalManagement';
import { RulesPanel, ServiceOverview } from '../../../care/ServiceTabs';
const tabs = ['Overview', 'Optical Partner', 'Optical Request', 'History', 'Settings'].map(label => ({ id: label, label }));

const rules: [string, string][] = [
    ['Stock', 'Stock is reserved in the same transaction that places an order and restored if the order is cancelled.'],
    ['Prescriptions', 'Prescription values are stored exactly as entered. ZoroCare never calculates or recommends values, and an order cannot be processed until a person verifies the prescription.'],
    ['Pricing', 'Orders keep the lens specification and price recorded when they were placed.'],
    ['Lifecycle', 'Pending, Confirmed, Processing, Ready for collection or delivery, Completed. An order can be cancelled until it is completed.'],
];

export default function OpticalServicesDetails({ service }: ServiceDetailProps) {
    const [tab, setTab] = useState('Overview');
    const role = mountingRole(useLocation().pathname);
    return <ServiceDetailShell service={service} kpis={[]} tabs={tabs} activeTab={tab} onTabChange={setTab}>
        {tab === 'Overview' ? <ServiceOverview role={role} service="optical" /> : tab === 'Settings' ? <RulesPanel title="Optical rules" rules={rules} /> : <OpticalManagement role={role} tab={tab} />}
    </ServiceDetailShell>;
}
