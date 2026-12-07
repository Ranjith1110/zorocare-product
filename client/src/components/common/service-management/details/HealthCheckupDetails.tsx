import { useState } from 'react';
import type { FC } from 'react';
import { FiActivity, FiClipboard, FiDownload, FiMapPin, FiMoreVertical, FiPlus, FiShield, FiTrendingUp } from 'react-icons/fi';

import Button from '../../Button';
import ToggleSwitch from '../../ToggleSwitch';
import ServiceDetailShell from '../ServiceDetailShell';
import { useSearch, useStatusFilter } from '../serviceHooks';
import {
  BarRows, CardGrid, ChartCard, DataTable, EmptyState, FilterSelect, IconAction, ImageChip, ImageWithFallback, MediaCard,
  MetaLine, OverviewGrid, Panel, SaveBar, SearchField, SectionHeader, SettingToggle, SettingsGroup, TabStack, Td, Toolbar, Tr, TrendArea,
} from '../serviceUi';
import type { ServiceDetailProps, ServiceKpi, TabDef } from '../serviceTypes';

const KPIS: ServiceKpi[] = [
  { title: 'Total Centers Linked', value: '28', trend: '+2', icon: FiMapPin },
  { title: 'Active Packages', value: '45', trend: '+5', icon: FiClipboard },
  { title: 'Bookings (This Month)', value: '7,845', trend: '+15%', icon: FiTrendingUp },
  { title: 'Sponsored Checkups', value: '1,240', trend: '+8%', icon: FiShield },
];

const TABS: TabDef[] = ['Overview', 'Health Packages', 'Sponsored Health Checkups', 'Reports', 'Settings'].map((t) => ({ id: t, label: t }));

const U = 'https://images.unsplash.com/';
const Q = '?auto=format&fit=crop&q=80&w=400&h=250';

interface HealthPackage { id: number; name: string; center: string; price: string; tests: number; image: string; status: 'Active' | 'Inactive' }
interface SponsoredPackage { id: number; sponsor: string; name: string; center: string; claims: number; image: string; status: 'Active' | 'Inactive' }

const PACKAGES: HealthPackage[] = [
  { id: 1, name: 'Comprehensive Full Body Checkup', center: 'Apollo Diagnostics', price: '₹2,499', tests: 64, image: `${U}photo-1579684385127-1ef15d508118${Q}`, status: 'Active' },
  { id: 2, name: 'Advanced Cardiac Profile', center: 'Lal PathLabs', price: '₹1,899', tests: 12, image: `${U}photo-1581594693702-fbdc51b2763b${Q}`, status: 'Active' },
  { id: 3, name: 'Basic Wellness Panel', center: 'Thyrocare Center', price: '₹999', tests: 32, image: `${U}photo-1576091160399-112ba8d25d1d${Q}`, status: 'Active' },
  { id: 4, name: "Women's Health Screening", center: 'Apollo Diagnostics', price: '₹3,299', tests: 48, image: `${U}photo-1582719508461-905c673771fd${Q}`, status: 'Inactive' },
];

const SPONSORED: SponsoredPackage[] = [
  { id: 1, sponsor: 'Tech Innovators Pvt Ltd', name: 'Annual Employee Health Check', center: 'Apollo Diagnostics', claims: 450, image: `${U}photo-1551076805-e18690c5e561${Q}`, status: 'Active' },
  { id: 2, sponsor: 'Safeguard Insurance', name: 'Premium Policyholder Screening', center: 'Lal PathLabs', claims: 820, image: `${U}photo-1530497610245-94d3c16cda28${Q}`, status: 'Active' },
];

const REPORTS = [
  { center: 'Apollo Diagnostics', location: 'Bengaluru, KA', total: 3200, completed: 3100, pending: 100, revenue: '₹45,50,000' },
  { center: 'Lal PathLabs', location: 'Delhi, DL', total: 2450, completed: 2390, pending: 60, revenue: '₹38,20,000' },
  { center: 'Thyrocare Center', location: 'Hyderabad, TG', total: 1200, completed: 1150, pending: 50, revenue: '₹15,40,000' },
  { center: 'SRL Diagnostics', location: 'Mumbai, MH', total: 995, completed: 900, pending: 95, revenue: '₹12,80,000' },
];

const Packages: FC = () => {
  const [items, setItems] = useState(PACKAGES);
  const status = useStatusFilter(items, (p) => p.status);
  const { query, setQuery, filtered } = useSearch(status.filtered, (p) => `${p.name} ${p.center}`);
  return (
    <TabStack>
      <Toolbar>
        <SearchField value={query} onChange={setQuery} placeholder="Search packages..." />
        <div className="flex flex-col gap-2.5 sm:flex-row">
          <FilterSelect value={status.status} onChange={status.setStatus} options={status.options} label="Filter packages by status" />
          <Button variant="primary" icon={<FiPlus className="h-4 w-4" />} className="w-full sm:w-auto">Create Customized Package</Button>
        </div>
      </Toolbar>
      {filtered.length === 0 ? (
        <Panel><EmptyState title="No packages found" hint="Try a different search or status." /></Panel>
      ) : (
        <CardGrid>
          {filtered.map((p) => (
            <MediaCard
              key={p.id}
              img={p.image}
              title={p.name}
              chips={<ImageChip><span className="inline-flex items-center gap-1"><FiActivity className="h-3 w-3 text-brand" />{p.tests} Tests</span></ImageChip>}
              footerLeft={<span className="font-heading text-[16px] font-bold text-fg">{p.price}</span>}
              footerRight={
                <div className="flex items-center gap-1">
                  <ToggleSwitch
                    checked={p.status === 'Active'}
                    onChange={(on) => setItems((prev) => prev.map((x) => (x.id === p.id ? { ...x, status: on ? 'Active' : 'Inactive' } : x)))}
                    label={`${p.name} active`}
                  />
                  <IconAction label={`More actions for ${p.name}`} icon={<FiMoreVertical className="h-4 w-4" />} />
                </div>
              }
            >
              <MetaLine icon={<FiMapPin className="h-3.5 w-3.5" />}>Fetched from <strong className="font-semibold text-fg">{p.center}</strong></MetaLine>
            </MediaCard>
          ))}
        </CardGrid>
      )}
    </TabStack>
  );
};

const Sponsored: FC = () => {
  const [items, setItems] = useState(SPONSORED);
  return (
    <TabStack>
      <SectionHeader
        title="Corporate & Insurance Sponsored Packages"
        subtitle="Packages fully or partially paid by B2B partners."
        actions={<Button variant="primary" icon={<FiShield className="h-4 w-4" />} className="w-full sm:w-auto">Create Sponsored Package</Button>}
      />
      <CardGrid>
        {items.map((p) => (
          <Panel key={p.id} className="flex h-full flex-col overflow-hidden transition-shadow hover:shadow-md">
            <div className="relative h-32 shrink-0 bg-surface-2">
              <ImageWithFallback src={p.image} alt={p.name} className="h-full w-full object-cover" />
              <div className="absolute inset-0 bg-gradient-to-t from-ink/85 via-ink/20 to-transparent" aria-hidden />
              <div className="absolute inset-x-3 bottom-3">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-white/80">Sponsor</p>
                <h4 className="text-[13px] font-semibold leading-tight text-white">{p.sponsor}</h4>
              </div>
            </div>
            <div className="flex flex-1 flex-col p-4">
              <h4 className="mb-2 text-[14px] font-semibold leading-snug text-fg">{p.name}</h4>
              <p className="mb-3 flex items-center gap-1.5 text-[12px] text-fg-muted"><FiMapPin className="h-3.5 w-3.5 shrink-0" />Center: <strong className="font-semibold text-fg">{p.center}</strong></p>
              <div className="mt-auto flex items-center justify-between border-t border-line pt-3">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-fg-subtle">Claims Handled</p>
                  <p className="text-[15px] font-semibold text-fg">{p.claims}</p>
                </div>
                <ToggleSwitch
                  checked={p.status === 'Active'}
                  onChange={(on) => setItems((prev) => prev.map((x) => (x.id === p.id ? { ...x, status: on ? 'Active' : 'Inactive' } : x)))}
                  label={`${p.name} active`}
                />
              </div>
            </div>
          </Panel>
        ))}
      </CardGrid>
    </TabStack>
  );
};

const Reports: FC = () => (
  <TabStack>
    <SectionHeader title="Medical Center Booking Report" actions={<Button variant="neutral" icon={<FiDownload className="h-4 w-4" />}>Export Report</Button>} />
    <DataTable head={['Medical Center', 'Total Bookings', 'Completed', 'Pending / No-Show', 'Revenue Generated']} minWidth={700}>
      {REPORTS.map((r) => (
        <Tr key={r.center}>
          <Td>
            <p className="font-semibold text-fg">{r.center}</p>
            <p className="flex items-center gap-1 text-[12px] text-fg-muted"><FiMapPin className="h-3 w-3" />{r.location}</p>
          </Td>
          <Td strong>{r.total.toLocaleString('en-IN')}</Td>
          <Td><span className="font-semibold text-emerald-600">{r.completed.toLocaleString('en-IN')}</span></Td>
          <Td><span className="font-semibold text-amber-700">{r.pending}</span></Td>
          <Td><span className="font-semibold text-brand">{r.revenue}</span></Td>
        </Tr>
      ))}
    </DataTable>
  </TabStack>
);

const Overview: FC = () => (
  <OverviewGrid>
    <ChartCard title="Bookings Overview" range="This Month">
      <TrendArea label="Bookings per week this month" accent="orange" values={[900, 1400, 1200, 1900, 1700, 2300]} xLabels={['W1', 'W2', 'W3', 'W4', 'W5', 'W6']} />
    </ChartCard>
    <ChartCard title="Top Medical Centers" range="This Month">
      <BarRows
        accent="orange"
        rows={['Apollo Diagnostics', 'Lal PathLabs', 'Thyrocare Center', 'SRL Diagnostics'].map((label, i) => ({ label, value: 3200 - i * 600, display: `${(3200 - i * 600).toLocaleString('en-IN')}` }))}
      />
    </ChartCard>
  </OverviewGrid>
);

const Settings: FC = () => (
  <div className="max-w-4xl space-y-6">
    <SettingsGroup title="Booking Configurations">
      <SettingToggle title="Require Fasting Confirmation" desc="For blood tests & lipid profiles" defaultChecked />
      <SettingToggle title="Auto-Assign Nearest Center" desc="Based on user location / pin-code" defaultChecked />
      <SettingToggle title="Allow Home Sample Collection" desc="If supported by the medical center" defaultChecked />
      <SettingToggle title="Digital Reports via WhatsApp" desc="Auto-send reports upon generation" defaultChecked />
    </SettingsGroup>
    <SaveBar label="Save Settings" />
  </div>
);

const HealthCheckupDetails: FC<ServiceDetailProps> = ({ service }) => {
  const [tab, setTab] = useState('Overview');
  return (
    <ServiceDetailShell service={service} kpis={KPIS} tabs={TABS} activeTab={tab} onTabChange={setTab} viewLabel="View Public Page">
      {tab === 'Overview' && <Overview />}
      {tab === 'Health Packages' && <Packages />}
      {tab === 'Sponsored Health Checkups' && <Sponsored />}
      {tab === 'Reports' && <Reports />}
      {tab === 'Settings' && <Settings />}
    </ServiceDetailShell>
  );
};

export default HealthCheckupDetails;
