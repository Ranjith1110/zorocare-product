import { useState } from 'react';
import ServiceDetailShell from '../ServiceDetailShell';
import type { ServiceDetailProps } from '../serviceTypes';
import { HealthManagement } from '../../../care/HealthManagement';

const tabs=['Overview','Health Packages','Sponsored Health Checkups','Reports','Settings'].map(label=>({id:label,label}));

export default function HealthCheckupDetails({service}:ServiceDetailProps) {
    const [tab,setTab]=useState('Overview');
    return <ServiceDetailShell service={service} kpis={[]} tabs={tabs} activeTab={tab} onTabChange={setTab}>
        <HealthManagement tab={tab} accent={service.accent}/>
    </ServiceDetailShell>;
}
