import { useState } from 'react';
import type { FC } from 'react';

import ServiceDetailShell from '../ServiceDetailShell';
import { ProgramManagement } from '../../../care/ProgramManagement';
import type { ServiceDetailProps, TabDef } from '../serviceTypes';
import type { ProgramServiceConfig } from './programServiceTypes';

interface Props extends ServiceDetailProps {
  config: ProgramServiceConfig;
}

const TABS: TabDef[] = ['Overview', 'Programs', 'Reports', 'Settings'].map((t) => ({ id: t, label: t }));

const ProgramServiceDetails: FC<Props> = ({ service, config }) => {
  const [tab, setTab] = useState('Overview');
  return (
    <ServiceDetailShell service={service} kpis={[]} tabs={TABS} activeTab={tab} onTabChange={setTab}>
      <ProgramManagement service={config.service} words={config.words} tab={tab} accent={service.accent} />
    </ServiceDetailShell>
  );
};

export default ProgramServiceDetails;
