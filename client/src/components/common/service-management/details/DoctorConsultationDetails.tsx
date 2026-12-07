import { useState } from 'react';
import type { FC } from 'react';
import { FiActivity, FiDownload, FiEdit2, FiHeart, FiPlus, FiTrendingUp, FiUsers } from 'react-icons/fi';

import Button from '../../Button';
import Input from '../../Input';
import ToggleSwitch from '../../ToggleSwitch';
import ServiceDetailShell from '../ServiceDetailShell';
import { useSearch, useStatusFilter } from '../serviceHooks';
import {
  ChartCard, DataTable, Donut, FilterSelect, IconAction, Identity, OverviewGrid, Panel, SaveBar, SearchField,
  SettingToggle, SettingsGroup, StatusBadge, TabStack, Td, Toolbar, Tr, TrendArea,
} from '../serviceUi';
import type { ServiceDetailProps, ServiceKpi, TabDef } from '../serviceTypes';

const KPIS: ServiceKpi[] = [
  { title: 'Total Doctors', value: '48', trend: '+12%', icon: FiUsers },
  { title: 'Consultations (This Month)', value: '3,285', trend: '+18%', icon: FiActivity },
  { title: 'Prescriptions (This Month)', value: '2,970', trend: '+16%', icon: FiTrendingUp },
  { title: 'Active Users (This Month)', value: '2,100', trend: '+14%', icon: FiHeart },
];

const TABS: TabDef[] = ['Overview', 'Doctors', 'Consultations', 'Prescription Templates', 'Prescription History', 'Settings'].map((t) => ({ id: t, label: t }));

interface Doctor { id: number; name: string; spec: string; exp: string; consults: string; rating: string; active: boolean }
interface Consultation { id: string; patient: string; doctor: string; corporate: string; broker: string; time: string; status: string }

const DOCTORS: Doctor[] = [
  { id: 1, name: 'Dr. Sarah Wilson', spec: 'General Physician', exp: '8 Years', consults: '1,245', rating: '4.8', active: true },
  { id: 2, name: 'Dr. Rahul Kumar', spec: 'Dermatologist', exp: '12 Years', consults: '890', rating: '4.9', active: true },
  { id: 3, name: 'Dr. Priya Patel', spec: 'Pediatrician', exp: '5 Years', consults: '430', rating: '4.6', active: false },
];

const CONSULTATIONS: Consultation[] = [
  { id: 'CNS-001', patient: 'Arjun Nair', doctor: 'Dr. Sarah Wilson', corporate: 'Tech Innovators Pvt Ltd', broker: 'Safeguard Insurance', time: 'Today, 10:30 AM', status: 'Completed' },
  { id: 'CNS-002', patient: 'Sneha Reddy', doctor: 'Dr. Rahul Kumar', corporate: 'Global Bytes Solutions', broker: 'SecureLife Advisors', time: 'Today, 11:15 AM', status: 'Active' },
  { id: 'CNS-003', patient: 'Vikram Singh', doctor: 'Dr. Priya Patel', corporate: 'Mindful Finance Ltd', broker: 'Trust Insurance', time: 'Today, 02:00 PM', status: 'Scheduled' },
];

const RX_HISTORY = [1, 2, 3].map((i) => ({ id: `RX-982${i}`, patient: `John Doe ${i}`, doctor: 'Dr. Sarah Wilson', date: `1${i} May 2024`, diagnosis: 'Viral Fever' }));

const Overview: FC = () => (
  <OverviewGrid>
    <ChartCard title="Usage Overview" range="This Month">
      <TrendArea label="Consultations per week this month" accent="purple" values={[120, 310, 210, 440, 280, 390]} xLabels={['W1', 'W2', 'W3', 'W4', 'W5', 'W6']} />
    </ChartCard>
    <ChartCard title="User Demographics" range="This Month">
      <Donut
        centerLabel="Users"
        centerValue="2,100"
        segments={[
          { label: 'Individual', value: 45, color: 'var(--zc-primary)' },
          { label: 'Corporate', value: 34, color: '#3b82f6' },
          { label: 'Insurance', value: 21, color: 'var(--zc-accent)' },
        ]}
      />
    </ChartCard>
  </OverviewGrid>
);

const Doctors: FC = () => {
  const { query, setQuery, filtered } = useSearch(DOCTORS, (d) => `${d.name} ${d.spec}`);
  return (
    <TabStack>
      <Toolbar>
        <SearchField value={query} onChange={setQuery} placeholder="Search doctors..." />
        <Button variant="primary" icon={<FiPlus className="h-4 w-4" />} className="w-full sm:w-auto">Onboard Doctor</Button>
      </Toolbar>
      <DataTable head={['Doctor Name', 'Specialty', 'Experience', 'Consultations', 'Status', 'Actions']} empty={filtered.length === 0} emptyTitle="No doctors match your search">
        {filtered.map((d) => (
          <Tr key={d.id}>
            <Td><Identity title={d.name} subtitle={`Rating ${d.rating}`} initials={d.name.replace('Dr. ', '').slice(0, 2).toUpperCase()} /></Td>
            <Td muted>{d.spec}</Td>
            <Td muted>{d.exp}</Td>
            <Td strong>{d.consults}</Td>
            <Td><ToggleSwitch defaultChecked={d.active} label={`${d.name} active`} /></Td>
            <Td><div className="flex justify-end lg:justify-center"><IconAction label={`Edit ${d.name}`} icon={<FiEdit2 className="h-4 w-4" />} /></div></Td>
          </Tr>
        ))}
      </DataTable>
    </TabStack>
  );
};

const Consultations: FC = () => {
  const { status, setStatus, filtered: byStatus, options } = useStatusFilter(CONSULTATIONS, (c) => c.status);
  const { query, setQuery, filtered } = useSearch(byStatus, (c) => `${c.id} ${c.patient} ${c.doctor} ${c.corporate}`);
  return (
    <TabStack>
      <Toolbar>
        <SearchField value={query} onChange={setQuery} placeholder="Search consultations..." />
        <FilterSelect value={status} onChange={setStatus} options={options} label="Filter consultations by status" />
      </Toolbar>
      <DataTable head={['Consult ID', 'Patient / Doctor', 'Corporate Link', 'Schedule', 'Status']} minWidth={820} empty={filtered.length === 0} emptyTitle="No consultations found">
        {filtered.map((c) => (
          <Tr key={c.id}>
            <Td><span className="font-semibold text-brand">{c.id}</span></Td>
            <Td>
              <p className="font-semibold text-fg">{c.patient}</p>
              <p className="text-[12px] text-fg-muted">with {c.doctor}</p>
            </Td>
            <Td>
              <p className="font-medium text-fg">{c.corporate}</p>
              <p className="text-[12px] text-fg-muted">Broker: {c.broker}</p>
            </Td>
            <Td muted>{c.time}</Td>
            <Td><StatusBadge status={c.status} /></Td>
          </Tr>
        ))}
      </DataTable>
    </TabStack>
  );
};

const PrescriptionTemplate: FC = () => {
  const [logo, setLogo] = useState(true);
  const [signature, setSignature] = useState(true);
  const [vitals, setVitals] = useState(true);
  const [followUp, setFollowUp] = useState(true);
  return (
    <div className="flex flex-col items-start gap-4 lg:flex-row">
      <Panel className="w-full shrink-0 p-4 lg:w-72">
        <h3 className="mb-3 border-b border-line pb-2.5 text-[14px] font-semibold text-fg">Template Settings</h3>
        <ul className="m-0 list-none space-y-3 p-0">
          {([
            ['Include Clinic Logo', logo, setLogo],
            ['Show Doctor Signature', signature, setSignature],
            ['Include Patient Vitals', vitals, setVitals],
            ['Show Follow-up Date', followUp, setFollowUp],
          ] as const).map(([label, on, set]) => (
            <li key={label} className="flex items-center justify-between gap-3">
              <span className="text-[13px] font-medium text-fg">{label}</span>
              <ToggleSwitch checked={on} onChange={set} label={label} />
            </li>
          ))}
        </ul>
        <div className="mt-4 border-t border-line pt-4"><SaveBar label="Save Template" /></div>
      </Panel>

      <Panel className="relative w-full min-w-0 flex-1 overflow-hidden p-4 shadow-sm sm:p-6">
        <div className="absolute inset-x-0 top-0 h-1.5 bg-primary" aria-hidden />
        <div className="mb-5 flex flex-col gap-3 border-b border-line pb-5 pt-1 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex items-center gap-3">
            {logo && (
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-brand-soft text-brand"><FiActivity className="h-5 w-5" /></span>
            )}
            <div>
              <h4 className="text-[17px] font-bold leading-tight text-fg">Zoro Care E-Clinic</h4>
              <p className="text-[12px] text-fg-muted">Digital Healthcare Solutions</p>
            </div>
          </div>
          <div className="sm:text-right">
            <p className="text-[14px] font-semibold text-fg">Dr. Sarah Wilson</p>
            <p className="text-[12px] text-fg-muted">MBBS, MD (General Medicine)</p>
            <p className="text-[12px] text-fg-muted">Reg No: MED-847294</p>
          </div>
        </div>

        <dl className="m-0 mb-4 grid grid-cols-2 gap-3 rounded-lg bg-surface-2 p-3.5 sm:grid-cols-3">
          {[['Patient Name', 'Mr. Arjun Nair (32/M)'], ['Date', '16 Jun 2026'], ['Consult ID', 'CNS-001']].map(([k, v]) => (
            <div key={k}>
              <dt className="text-[11px] font-semibold uppercase tracking-wide text-fg-subtle">{k}</dt>
              <dd className="m-0 text-[13px] font-semibold text-fg">{v}</dd>
            </div>
          ))}
        </dl>

        {vitals && (
          <p className="mb-4 flex flex-wrap gap-x-5 gap-y-1 text-[12px] text-fg-muted">
            <span><strong className="text-fg">BP:</strong> 120/80 mmHg</span>
            <span><strong className="text-fg">Temp:</strong> 98.6 °F</span>
            <span><strong className="text-fg">Weight:</strong> 72 kg</span>
          </p>
        )}

        <div className="min-h-40">
          <p className="mb-3 text-[26px] font-bold italic leading-none text-fg-subtle" aria-hidden>Rx</p>
          <ul className="m-0 list-none space-y-3 p-0 text-[13px]">
            {[
              ['1. Paracetamol 500mg', 'Take after meals', '1-0-1 (5 Days)'],
              ['2. Vitamin C Supplement', 'Take in the morning', '1-0-0 (10 Days)'],
            ].map(([n, note, dose]) => (
              <li key={n} className="flex flex-col gap-1 border-b border-line pb-2.5 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <strong className="text-fg">{n}</strong>
                  <p className="text-[12px] text-fg-muted">{note}</p>
                </div>
                <span className="font-semibold text-fg-muted">{dose}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="mt-6 flex flex-col gap-4 border-t border-line pt-4 sm:flex-row sm:items-end sm:justify-between">
          {followUp ? <p className="text-[12px] text-fg-muted"><strong className="text-fg">Follow-up:</strong> 23 Jun 2026</p> : <span />}
          {signature && (
            <div className="text-center sm:text-right">
              <p className="font-signature text-xl text-brand">S. Wilson</p>
              <p className="mt-1 border-t border-dashed border-line-strong pt-1 text-[11px] font-semibold text-fg">Digital Signature</p>
            </div>
          )}
        </div>
      </Panel>
    </div>
  );
};

const PrescriptionHistory: FC = () => {
  const { query, setQuery, filtered } = useSearch(RX_HISTORY, (r) => `${r.id} ${r.patient} ${r.doctor} ${r.diagnosis}`);
  return (
    <TabStack>
      <Toolbar><SearchField value={query} onChange={setQuery} placeholder="Search prescriptions..." /></Toolbar>
      <DataTable head={['Rx ID', 'Patient Name', 'Doctor', 'Date', 'Diagnosis', 'Actions']} empty={filtered.length === 0} emptyTitle="No prescriptions found">
        {filtered.map((r) => (
          <Tr key={r.id}>
            <Td><span className="font-semibold text-brand">{r.id}</span></Td>
            <Td strong>{r.patient}</Td>
            <Td muted>{r.doctor}</Td>
            <Td muted>{r.date}</Td>
            <Td muted>{r.diagnosis}</Td>
            <Td><div className="flex justify-end lg:justify-center"><IconAction label={`Download ${r.id}`} icon={<FiDownload className="h-4 w-4" />} /></div></Td>
          </Tr>
        ))}
      </DataTable>
    </TabStack>
  );
};

const Settings: FC = () => (
  <div className="max-w-4xl space-y-6">
    <SettingsGroup title="Operational Settings">
      <SettingToggle title="Auto-Assign Doctors" desc="Route patients to the first available doctor" defaultChecked />
      <SettingToggle title="Require Patient Vitals" desc="Mandatory before joining the call" defaultChecked />
      <SettingToggle title="Enable HD Video Calls" desc="Uses more bandwidth" defaultChecked />
    </SettingsGroup>
    <SettingsGroup title="Pricing & Limits">
      <Input label="Base Consultation Fee (₹)" type="number" defaultValue="499" />
      <Input label="Max Consultation Time (Mins)" type="number" defaultValue="20" />
    </SettingsGroup>
    <SaveBar label="Save Settings" />
  </div>
);

const DoctorConsultationDetails: FC<ServiceDetailProps> = ({ service }) => {
  const [tab, setTab] = useState('Overview');
  return (
    <ServiceDetailShell service={service} kpis={KPIS} tabs={TABS} activeTab={tab} onTabChange={setTab} viewLabel="View Public Page">
      {tab === 'Overview' && <Overview />}
      {tab === 'Doctors' && <Doctors />}
      {tab === 'Consultations' && <Consultations />}
      {tab === 'Prescription Templates' && <PrescriptionTemplate />}
      {tab === 'Prescription History' && <PrescriptionHistory />}
      {tab === 'Settings' && <Settings />}
    </ServiceDetailShell>
  );
};

export default DoctorConsultationDetails;
