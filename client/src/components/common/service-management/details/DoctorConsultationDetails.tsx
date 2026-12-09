import { useState } from 'react';
import ServiceDetailShell from '../ServiceDetailShell';
import type { ServiceDetailProps } from '../serviceTypes';
import { ConsultationManagement } from '../../../care/ServiceOperations';

const tabs=['Overview','Doctors','Consultations','Prescription Templates','Prescription History','Settings'].map(label=>({id:label,label}));

export default function DoctorConsultationDetails({service}:ServiceDetailProps) {
    const [tab,setTab]=useState('Overview');
    return <ServiceDetailShell live service={service} kpis={[]} tabs={tabs} activeTab={tab} onTabChange={setTab}>
        <ConsultationManagement tab={tab}/>
    </ServiceDetailShell>;
}
