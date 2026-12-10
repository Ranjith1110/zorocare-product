import { useState } from 'react';
import { useLocation } from 'react-router-dom';
import ServiceDetailShell from '../ServiceDetailShell';
import type { ServiceDetailProps } from '../serviceTypes';
import { mountingRole } from '../../../care/careApi';
import { PartnerManager } from '../../../care/PartnerManagement';
import { ServiceRequests } from '../../../care/ServiceRequests';
import { RulesPanel, ServiceOverview } from '../../../care/ServiceTabs';
const tabs = ['Overview', 'Ambulance Partner', 'Ambulance Request', 'History', 'Settings'].map(label => ({ id: label, label }));

const rules: [string, string][] = [
    ['Eligibility', 'A partner can be assigned only when its registration is verified, it is active, and its availability is Available.'],
    ['Matching', 'Requests are matched on the partner service coverage (city or PIN area) and the ambulance type requested.'],
    ['Lifecycle', 'Pending, Assigned, Confirmed, In Progress, Completed. A request can be rejected or cancelled with a reason until it is in progress.'],
    ['Emergencies', 'ZoroCare does not track vehicles or promise arrival times. Users are told to call the national emergency number for life-threatening situations.'],
];

export default function AmbulanceServicesDetails({ service }: ServiceDetailProps) {
    const [tab, setTab] = useState('Overview');
    const role = mountingRole(useLocation().pathname);
    return <ServiceDetailShell service={service} kpis={[]} tabs={tabs} activeTab={tab} onTabChange={setTab}>
        {tab === 'Overview' ? <ServiceOverview role={role} service="ambulance" /> : tab === 'Ambulance Partner' ? <PartnerManager role={role} service="ambulance" />
            : tab === 'Ambulance Request' ? <ServiceRequests role={role} service="ambulance" scope="open" /> : tab === 'History' ? <ServiceRequests role={role} service="ambulance" scope="history" />
            : <RulesPanel title="Ambulance rules" rules={rules} />}
    </ServiceDetailShell>;
}
