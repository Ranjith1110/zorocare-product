import { useState } from 'react';
import type { FC } from 'react';
import Input from '../../Input';
import ServiceDetailShell from '../ServiceDetailShell';
import { SaveBar, SettingToggle, SettingsGroup } from '../serviceUi';
import type { ServiceDetailProps } from '../serviceTypes';
import { PharmacyManagement } from '../../../care/ServiceOperations';

const tabs=['Overview','Medicals','Medicine Ordered','Reports','Settings'].map(label=>({id:label,label}));

const Settings: FC = () => (
  <div className="max-w-4xl space-y-6">
    <SettingsGroup title="Order Routing & Verification">
      <SettingToggle title="Require Valid Prescription" desc="Mandatory for scheduled drugs" defaultChecked />
      <SettingToggle title="Auto-Route to Nearest Store" desc="Based on user pin-code" defaultChecked />
      <SettingToggle title="Allow Alternate Brands" desc="If prescribed medicine is out of stock" />
    </SettingsGroup>
    <SettingsGroup title="Delivery & Fees">
      <Input label="Base Delivery Fee (₹)" type="number" defaultValue="40" />
      <Input label="Max Delivery Radius (KM)" type="number" defaultValue="15" />
    </SettingsGroup>
    <SaveBar label="Save Settings" />
  </div>
);

export default function OrderMedicineDetails({service}:ServiceDetailProps) {
    const [tab,setTab]=useState('Overview');
    const [store,setStore]=useState<number>();
    return <ServiceDetailShell live service={service} kpis={[]} tabs={tabs} activeTab={tab} onTabChange={id=>{setTab(id);setStore(undefined);}}>
        {tab==='Settings'?<Settings />:<PharmacyManagement tab={tab} orderStore={store} openOrders={record=>{setStore(record.id);setTab('Medicine Ordered');}}/>}
    </ServiceDetailShell>;
}
