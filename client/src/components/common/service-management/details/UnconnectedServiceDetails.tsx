import { useState } from 'react';
import type { FC } from 'react';
import ServiceDetailShell from '../ServiceDetailShell';
import { EmptyState, Panel } from '../serviceUi';
import type { ServiceDetailProps } from '../serviceTypes';

const tabs = [{ id: 'Overview', label: 'Overview' }];

/**
 * Shown for catalog services that have no backend module yet. It deliberately shows no figures or records:
 * nothing here is real data, so nothing is invented.
 */
const UnconnectedServiceDetails: FC<ServiceDetailProps> = ({ service }) => {
  const [tab, setTab] = useState('Overview');
  return (
    <ServiceDetailShell service={service} kpis={[]} tabs={tabs} activeTab={tab} onTabChange={setTab}>
      <Panel>
        <EmptyState title={`${service.name} is not connected yet`} hint="This service has no management module or database records in the current release, so there is nothing to manage here." />
      </Panel>
    </ServiceDetailShell>
  );
};

export default UnconnectedServiceDetails;
