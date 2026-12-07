import { useState } from 'react';
import type { FC, FormEvent } from 'react';
import { FiActivity, FiCheckCircle, FiClock, FiDownload, FiEdit2, FiPackage, FiPlus, FiTrendingUp, FiUsers, FiCalendar } from 'react-icons/fi';

import Button from '../../Button';
import Input from '../../Input';
import Select from '../../Select';
import ServiceDetailShell from '../ServiceDetailShell';
import { useSearch, useStatusFilter } from '../serviceHooks';
import {
  BarRows, CardGrid, ChartCard, DataTable, EmptyState, FilterSelect, FormActions, FormCard, FormPage, IconAction, ImageChip,
  ImageUploadField, MediaCard, MetaLine, OverviewGrid, Panel, SaveBar, SearchField, SettingToggle, SettingsGroup, StatusBadge,
  TabStack, Td, TextareaField, Toolbar, Tr, TrendArea, UserTypeBadge,
} from '../serviceUi';
import type { ServiceDetailProps, ServiceKpi, TabDef } from '../serviceTypes';

const TABS: TabDef[] = ['Overview', 'NRI Request', 'NRI Packages', 'History', 'Settings'].map((t) => ({ id: t, label: t }));

interface NRIPackage { id: number; name: string; category: string; price: string; enrollments: string; services: string; smartRing: string; img: string }

const U = 'https://images.unsplash.com/';
const PACKAGES: NRIPackage[] = [
  { id: 1, name: 'NRI Elite Care', category: 'Elite', price: '₹14,999/mo', enrollments: '120', services: '24/7 RM, Dedicated Doctor, Weekly Vitals', smartRing: 'Included', img: `${U}photo-1573497620053-ea5300f94f21?w=400` },
  { id: 2, name: 'NRI Premium Plus', category: 'Premium', price: '₹9,999/mo', enrollments: '340', services: 'Bi-Weekly Consults, Priority Med Delivery', smartRing: 'Included', img: `${U}photo-1582719478250-c89cae4dc85b?w=400` },
  { id: 3, name: 'NRI Basic Connect', category: 'Basic', price: '₹4,999/mo', enrollments: '850', services: 'Monthly Consults, Health Records Management', smartRing: 'Not Included', img: `${U}photo-1505576399279-565b52d4ac71?w=400` },
];

const REQUESTS = [
  { id: 'REQ-NRI-101', sponsor: 'Priya Sharma', relation: 'Mother (65)', location: 'London, UK', packagePref: 'Elite Care', status: 'Pending Contact' },
  { id: 'REQ-NRI-102', sponsor: 'Rahul Verma', relation: 'Parents', location: 'Dubai, UAE', packagePref: 'Premium Plus', status: 'In-Progress' },
  { id: 'REQ-NRI-103', sponsor: 'Amit Patel', relation: 'Father (72)', location: 'New York, USA', packagePref: 'Basic Connect', status: 'Documents Awaited' },
];

const HISTORY = [
  { id: 'USR-881', name: 'Rohan Gupta (Father)', package: 'NRI Elite Care', type: 'Corporate', startDate: '15 Jan 2024', endDate: '14 Jan 2025', status: 'Active' },
  { id: 'USR-882', name: 'Pooja Sharma (Mother)', package: 'NRI Premium Plus', type: 'Insurance', startDate: '10 Feb 2024', endDate: '09 Feb 2025', status: 'Active' },
  { id: 'USR-883', name: 'Amit Singh (Parents)', package: 'NRI Basic Connect', type: 'Individual', startDate: '01 Jan 2023', endDate: '31 Dec 2023', status: 'Expired' },
];

const PackageForm: FC<{ onSubmit: (p: NRIPackage) => void; onCancel: () => void }> = ({ onSubmit, onCancel }) => {
  const [img, setImg] = useState<string | null>(null);
  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    onSubmit({
      id: Date.now(),
      name: String(f.get('packageName')),
      category: String(f.get('category')),
      price: `₹${f.get('price')}/${f.get('billing') === 'Monthly' ? 'mo' : 'yr'}`,
      enrollments: '0',
      services: String(f.get('services')),
      smartRing: f.get('smartRing') === 'yes' ? 'Included' : 'Not Included',
      img: img ?? `${U}photo-1519494026892-80bbd2d6fd0d?w=400`,
    });
  };
  return (
    <FormPage title="Create New NRI Package" subtitle="Configure the tier, included services, Smart Ring option and pricing." onBack={onCancel}>
      <form onSubmit={submit} className="space-y-4">
        <FormCard title="Package Configuration">
          <div className="md:col-span-2"><Input label="Package Name" name="packageName" required placeholder="e.g., NRI Elite Care" /></div>
          <Select label="Category Tier" name="category" required defaultValue="Basic" options={['Basic', 'Premium', 'Elite']} />
          <Select label="Include Smart Ring" name="smartRing" required defaultValue="yes" options={[{ label: 'Yes, With Smart Ring', value: 'yes' }, { label: 'No, Without Smart Ring', value: 'no' }]} />
          <TextareaField label="Included Services (comma separated)" name="services" required placeholder="e.g., Dedicated RM, Weekly Vitals, Priority Ambulance..." />
          <Input label="Price (₹)" name="price" type="number" min={0} required placeholder="Enter amount" />
          <Select label="Billing Cycle" name="billing" required defaultValue="Monthly" options={['Monthly', 'Annually']} />
          <ImageUploadField label="Package Image" hint="16:9 recommended" onChange={setImg} />
        </FormCard>
        <FormActions submitLabel="Submit & Create Package" icon={<FiCheckCircle className="h-4 w-4" />} onCancel={onCancel} />
      </form>
    </FormPage>
  );
};

const NRIServicesDetails: FC<ServiceDetailProps> = ({ service }) => {
  const [tab, setTab] = useState('Overview');
  const [adding, setAdding] = useState(false);
  const [packages, setPackages] = useState(PACKAGES);
  const reqStatus = useStatusFilter(REQUESTS, (r) => r.status);
  const reqSearch = useSearch(reqStatus.filtered, (r) => `${r.id} ${r.sponsor} ${r.location} ${r.packagePref}`);
  const pkgSearch = useSearch(packages, (p) => `${p.name} ${p.category} ${p.services}`);
  const histStatus = useStatusFilter(HISTORY, (h) => h.status);
  const histSearch = useSearch(histStatus.filtered, (h) => `${h.id} ${h.name} ${h.package}`);

  const kpis: ServiceKpi[] = [
    { title: 'Active NRI Users', value: '1,310', trend: '+8%', icon: FiUsers },
    { title: 'Pending Requests', value: '45', trend: '-2%', icon: FiClock },
    { title: 'Active Packages', value: String(packages.length), trend: '+1', icon: FiPackage },
    { title: 'Monthly Revenue', value: '₹1.1 Cr', trend: '+14%', icon: FiTrendingUp },
  ];

  return (
    <ServiceDetailShell
      service={service}
      kpis={kpis}
      tabs={TABS}
      activeTab={tab}
      onTabChange={(id) => {
        setTab(id);
        setAdding(false);
      }}
      viewLabel="View NRI Portal"
    >
      {tab === 'Overview' && (
        <OverviewGrid>
          <ChartCard title="NRI Onboarding Trend" range="Last 6 Months">
            <TrendArea label="NRI onboarding over the last six months" accent="teal" values={[60, 110, 90, 170, 150, 230]} xLabels={['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun']} />
          </ChartCard>
          <ChartCard title="Package Distribution" range="Overall">
            <BarRows accent="teal" rows={[{ label: 'NRI Basic Connect', value: 850, display: '850' }, { label: 'NRI Premium Plus', value: 340, display: '340' }, { label: 'NRI Elite Care', value: 120, display: '120' }]} />
          </ChartCard>
        </OverviewGrid>
      )}

      {tab === 'NRI Request' && (
        <TabStack>
          <Toolbar>
            <SearchField value={reqSearch.query} onChange={reqSearch.setQuery} placeholder="Search requests..." />
            <FilterSelect value={reqStatus.status} onChange={reqStatus.setStatus} options={reqStatus.options} label="Filter requests by status" />
          </Toolbar>
          <DataTable head={['Req ID', 'Sponsor (NRI)', 'Beneficiary Relation', 'Sponsor Location', 'Pref. Package', 'Status', 'Action']} minWidth={860} empty={reqSearch.filtered.length === 0} emptyTitle="No requests found">
            {reqSearch.filtered.map((r) => (
              <Tr key={r.id}>
                <Td><span className="font-semibold text-brand">{r.id}</span></Td>
                <Td strong>{r.sponsor}</Td>
                <Td muted>{r.relation}</Td>
                <Td muted>{r.location}</Td>
                <Td>{r.packagePref}</Td>
                <Td><StatusBadge status={r.status} /></Td>
                <Td><div className="flex justify-end lg:justify-start"><IconAction label={`Edit ${r.id}`} icon={<FiEdit2 className="h-4 w-4" />} /></div></Td>
              </Tr>
            ))}
          </DataTable>
        </TabStack>
      )}

      {tab === 'NRI Packages' && (adding ? (
        <PackageForm
          onCancel={() => setAdding(false)}
          onSubmit={(p) => {
            setPackages((prev) => [p, ...prev]);
            setAdding(false);
          }}
        />
      ) : (
        <TabStack>
          <Toolbar>
            <SearchField value={pkgSearch.query} onChange={pkgSearch.setQuery} placeholder="Search packages..." />
            <Button variant="primary" icon={<FiPlus className="h-4 w-4" />} onClick={() => setAdding(true)} className="w-full sm:w-auto">Add New NRI Package</Button>
          </Toolbar>
          {pkgSearch.filtered.length === 0 ? (
            <Panel><EmptyState title="No packages found" hint="Try a different search." /></Panel>
          ) : (
            <CardGrid>
              {pkgSearch.filtered.map((p) => (
                <MediaCard
                  key={p.id}
                  img={p.img}
                  title={p.name}
                  chips={<><ImageChip tone="dark">{p.category}</ImageChip><ImageChip>{p.price}</ImageChip></>}
                  footerLeft={<><FiUsers className="h-3.5 w-3.5 shrink-0" /><span>{p.enrollments} Active Users</span></>}
                  footerRight={<IconAction label={`Edit ${p.name}`} icon={<FiEdit2 className="h-4 w-4" />} />}
                >
                  <MetaLine icon={<FiActivity className="h-3.5 w-3.5" />}>{p.services}</MetaLine>
                  <MetaLine icon={<FiPackage className="h-3.5 w-3.5" />}><span className="font-semibold text-fg">Smart Ring: {p.smartRing}</span></MetaLine>
                </MediaCard>
              ))}
            </CardGrid>
          )}
        </TabStack>
      ))}

      {tab === 'History' && (
        <TabStack>
          <Toolbar>
            <SearchField value={histSearch.query} onChange={histSearch.setQuery} placeholder="Search enrolled users..." />
            <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
              <span className="inline-flex h-10 items-center gap-2 rounded-lg border border-line bg-surface px-3 text-[12px] font-medium text-fg-muted">
                <FiCalendar className="h-3.5 w-3.5" /> 01 Jan 2024 – 31 May 2024
              </span>
              <FilterSelect value={histStatus.status} onChange={histStatus.setStatus} options={histStatus.options} label="Filter history by status" />
              <Button variant="neutral" icon={<FiDownload className="h-4 w-4" />} className="w-full sm:w-auto">Export</Button>
            </div>
          </Toolbar>
          <p className="text-[13px] font-semibold text-fg">Enrolled Users History</p>
          <DataTable head={['User ID', 'Beneficiary Name', 'Subscribed Package', 'User Type', 'Start Date', 'End Date', 'Status']} minWidth={900} empty={histSearch.filtered.length === 0} emptyTitle="No users found">
            {histSearch.filtered.map((h) => (
              <Tr key={h.id}>
                <Td><span className="font-semibold text-fg">{h.id}</span></Td>
                <Td strong>{h.name}</Td>
                <Td muted>{h.package}</Td>
                <Td><UserTypeBadge type={h.type} /></Td>
                <Td muted>{h.startDate}</Td>
                <Td muted>{h.endDate}</Td>
                <Td><StatusBadge status={h.status} /></Td>
              </Tr>
            ))}
          </DataTable>
        </TabStack>
      )}

      {tab === 'Settings' && (
        <div className="max-w-4xl space-y-6">
          <SettingsGroup title="NRI Operational Rules">
            <SettingToggle title="Require KYC/Passport Verification" desc="Mandatory for NRI sponsors" defaultChecked />
            <SettingToggle title="Enable International Payment Gateway" desc="Accept foreign cards & currencies" defaultChecked />
            <SettingToggle title="Auto-Assign Relationship Manager" desc="Assign RM immediately upon payment" defaultChecked />
            <SettingToggle title="Bi-Weekly Health Reports to Sponsor" desc="Automatically email updates" defaultChecked />
          </SettingsGroup>
          <SaveBar label="Save Operations Settings" />
        </div>
      )}
    </ServiceDetailShell>
  );
};

export default NRIServicesDetails;
