import { useState } from 'react';
import type { FC, FormEvent } from 'react';
import { FiActivity, FiCheckCircle, FiClock, FiDownload, FiEdit2, FiMapPin, FiPlus, FiTruck, FiUsers } from 'react-icons/fi';

import Button from '../../Button';
import Input from '../../Input';
import Select from '../../Select';
import ServiceDetailShell from '../ServiceDetailShell';
import { useSearch, useStatusFilter } from '../serviceHooks';
import {
  BarRows, CardGrid, ChartCard, DataTable, EmptyState, FilterSelect, FormActions, FormCard, FormPage, IconAction, ImageChip,
  ImageUploadField, MediaCard, MetaLine, OverviewGrid, Panel, SaveBar, SearchField, SectionHeader, SettingToggle, SettingsGroup,
  StatusBadge, TabStack, Td, TextareaField, Toolbar, Tr, TrendArea,
} from '../serviceUi';
import type { ServiceDetailProps, ServiceKpi, TabDef } from '../serviceTypes';

const TABS: TabDef[] = ['Overview', 'Ambulance Partner', 'Ambulance Request', 'History', 'Settings'].map((t) => ({ id: t, label: t }));

interface Partner { id: number; vendorName: string; ambulances: number; locations: string; timings: string; baseFare: string; perKm: string; img: string }

const U = 'https://images.unsplash.com/';
const PARTNERS: Partner[] = [
  { id: 1, vendorName: 'City Lifeline Ambulances', ambulances: 12, locations: 'Mumbai, Pune', timings: '24/7', baseFare: '₹999', perKm: '₹25/km', img: `${U}photo-1587556628543-9ce291c95be2?w=400` },
  { id: 2, vendorName: 'QuickRescue Services', ambulances: 8, locations: 'Delhi NCR', timings: 'Day Shift (8 AM - 8 PM)', baseFare: '₹799', perKm: '₹20/km', img: `${U}photo-1612277795421-9bc7706a4a34?w=400` },
  { id: 3, vendorName: 'Apollo Emergency Response', ambulances: 25, locations: 'Bengaluru, Chennai, Hyderabad', timings: '24/7', baseFare: '₹1499', perKm: '₹30/km', img: `${U}photo-1582719478250-c89cae4dc85b?w=400` },
];

const LIVE_REQUESTS = [
  { id: 'AMB-REQ-101', patient: 'Rahul Verma', phone: '+91 9876543210', location: 'Andheri West, Mumbai', destination: 'Lilavati Hospital', partner: 'City Lifeline Ambulances', status: 'In-Transit' },
  { id: 'AMB-REQ-102', patient: 'Sneha Kapoor', phone: '+91 9123456780', location: 'Koramangala, Bengaluru', destination: 'Apollo Hospitals', partner: 'Apollo Emergency Response', status: 'Dispatched' },
  { id: 'AMB-REQ-103', patient: 'Vikram Singh', phone: '+91 9988776655', location: 'Connaught Place, Delhi', destination: 'AIIMS Delhi', partner: 'Pending Assignment', status: 'Pending' },
];

const HISTORY = [
  { id: 'AMB-REQ-089', date: '15 May 2024', patient: 'Amit Patel', partner: 'City Lifeline Ambulances', distance: '12 KM', fare: '₹1,299', status: 'Completed' },
  { id: 'AMB-REQ-088', date: '14 May 2024', patient: 'Pooja Sharma', partner: 'Apollo Emergency Response', distance: '8 KM', fare: '₹1,499', status: 'Completed' },
  { id: 'AMB-REQ-087', date: '12 May 2024', patient: 'Rohan Gupta', partner: 'QuickRescue Services', distance: '0 KM', fare: '₹0', status: 'Cancelled' },
];

const PartnerForm: FC<{ onSubmit: (p: Partner) => void; onCancel: () => void }> = ({ onSubmit, onCancel }) => {
  const [img, setImg] = useState<string | null>(null);
  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    onSubmit({
      id: Date.now(),
      vendorName: String(f.get('vendorName')),
      ambulances: Number(f.get('ambulances')),
      locations: String(f.get('locations')),
      timings: String(f.get('timings')),
      baseFare: `₹${f.get('baseFare')}`,
      perKm: `₹${f.get('perKm')}/km`,
      img: img ?? `${U}photo-1612277795421-9bc7706a4a34?w=400`,
    });
  };
  return (
    <FormPage title="Onboard Ambulance Partner" subtitle="Register a new vendor, set fleet size, operational timings, and pricing scales." onBack={onCancel}>
      <form onSubmit={submit} className="space-y-4">
        <FormCard title="Vendor Details & Fleet">
          <div className="md:col-span-2"><Input label="Vendor / Partner Name" name="vendorName" required placeholder="e.g., City Lifeline Ambulances" /></div>
          <Input label="Total Available Ambulances" name="ambulances" type="number" min={1} required placeholder="Enter fleet count" />
          <Select label="Operational Timings" name="timings" required defaultValue="24/7" options={[{ label: '24/7 (Round the clock)', value: '24/7' }, 'Day Shift (8 AM - 8 PM)', 'Night Shift (8 PM - 8 AM)']} />
          <TextareaField label="Service Locations (comma separated)" name="locations" required rows={2} placeholder="e.g., Mumbai, Pune, Thane..." />
        </FormCard>
        <FormCard title="Payment Details & Price Scaling">
          <Input label="Base Fare (₹)" name="baseFare" type="number" min={0} required placeholder="Base charge for booking" />
          <Input label="Per Kilometer Rate (₹)" name="perKm" type="number" min={0} required placeholder="Charge per additional KM" />
          <div className="md:col-span-2"><Input label="Bank Account / UPI Details" name="payout" required placeholder="Enter Account No / UPI ID for payouts" /></div>
        </FormCard>
        <FormCard title="Image">
          <ImageUploadField label="Partner / Vehicle Image" hint="16:9 recommended" onChange={setImg} />
        </FormCard>
        <FormActions submitLabel="Submit & Onboard Partner" icon={<FiCheckCircle className="h-4 w-4" />} onCancel={onCancel} />
      </form>
    </FormPage>
  );
};

const AmbulanceServicesDetails: FC<ServiceDetailProps> = ({ service }) => {
  const [tab, setTab] = useState('Overview');
  const [adding, setAdding] = useState(false);
  const [partners, setPartners] = useState(PARTNERS);
  const partnerSearch = useSearch(partners, (p) => `${p.vendorName} ${p.locations}`);
  const reqStatus = useStatusFilter(LIVE_REQUESTS, (r) => r.status);
  const reqSearch = useSearch(reqStatus.filtered, (r) => `${r.id} ${r.patient} ${r.location} ${r.destination} ${r.partner}`);
  const histStatus = useStatusFilter(HISTORY, (h) => h.status);
  const histSearch = useSearch(histStatus.filtered, (h) => `${h.id} ${h.patient} ${h.partner}`);

  const kpis: ServiceKpi[] = [
    { title: 'Ambulance Partners', value: String(partners.length), trend: '+2%', icon: FiUsers },
    { title: 'Available Ambulances', value: '45', trend: '+10%', icon: FiTruck },
    { title: 'Requests (This Month)', value: '1,245', trend: '+15%', icon: FiActivity },
    { title: 'Avg Response Time', value: '12 Mins', trend: '-2 Mins', icon: FiClock },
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
      viewLabel="View Ambulance Portal"
    >
      {tab === 'Overview' && (
        <OverviewGrid>
          <ChartCard title="Emergency Requests Trend" range="Last 6 Months">
            <TrendArea label="Emergency requests over the last six months" accent="red" values={[120, 310, 190, 460, 270, 380]} xLabels={['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun']} />
          </ChartCard>
          <ChartCard title="Top Locations by Requests" range="This Month">
            <BarRows
              accent="red"
              rows={[{ label: 'Mumbai', value: 450, display: '450' }, { label: 'Bengaluru', value: 320, display: '320' }, { label: 'Delhi NCR', value: 210, display: '210' }, { label: 'Pune', value: 150, display: '150' }]}
            />
          </ChartCard>
        </OverviewGrid>
      )}

      {tab === 'Ambulance Partner' && (adding ? (
        <PartnerForm
          onCancel={() => setAdding(false)}
          onSubmit={(p) => {
            setPartners((prev) => [p, ...prev]);
            setAdding(false);
          }}
        />
      ) : (
        <TabStack>
          <Toolbar>
            <SearchField value={partnerSearch.query} onChange={partnerSearch.setQuery} placeholder="Search partners..." />
            <Button variant="primary" icon={<FiPlus className="h-4 w-4" />} onClick={() => setAdding(true)} className="w-full sm:w-auto">Add Ambulance Partner</Button>
          </Toolbar>
          {partnerSearch.filtered.length === 0 ? (
            <Panel><EmptyState title="No partners found" hint="Try a different search." /></Panel>
          ) : (
            <CardGrid>
              {partnerSearch.filtered.map((p) => (
                <MediaCard
                  key={p.id}
                  img={p.img}
                  title={p.vendorName}
                  chips={<ImageChip>{p.baseFare} Base</ImageChip>}
                  footerLeft={<><FiTruck className="h-3.5 w-3.5 shrink-0" /><span>{p.ambulances} Ambulances</span></>}
                  footerRight={<IconAction label={`Edit ${p.vendorName}`} icon={<FiEdit2 className="h-4 w-4" />} />}
                >
                  <MetaLine icon={<FiMapPin className="h-3.5 w-3.5" />}>{p.locations}</MetaLine>
                  <MetaLine icon={<FiClock className="h-3.5 w-3.5" />}>{p.timings}</MetaLine>
                  <MetaLine icon={<FiActivity className="h-3.5 w-3.5" />}>{p.perKm}</MetaLine>
                </MediaCard>
              ))}
            </CardGrid>
          )}
        </TabStack>
      ))}

      {tab === 'Ambulance Request' && (
        <TabStack>
          <Toolbar>
            <SearchField value={reqSearch.query} onChange={reqSearch.setQuery} placeholder="Search requests..." />
            <FilterSelect value={reqStatus.status} onChange={reqStatus.setStatus} options={reqStatus.options} label="Filter requests by status" />
          </Toolbar>
          <p className="text-[13px] font-semibold text-fg">Live Ambulance Requests</p>
          <DataTable head={['Req ID', 'Patient Details', 'Pickup Location', 'Drop Destination', 'Assigned Partner', 'Status']} minWidth={900} empty={reqSearch.filtered.length === 0} emptyTitle="No requests found">
            {reqSearch.filtered.map((r) => (
              <Tr key={r.id}>
                <Td><span className="font-semibold text-brand">{r.id}</span></Td>
                <Td>
                  <p className="font-semibold text-fg">{r.patient}</p>
                  <p className="text-[12px] text-fg-muted">{r.phone}</p>
                </Td>
                <Td muted>{r.location}</Td>
                <Td>{r.destination}</Td>
                <Td>{r.partner.includes('Pending') ? <span className="font-medium italic text-amber-700">{r.partner}</span> : <span className="text-fg-muted">{r.partner}</span>}</Td>
                <Td><StatusBadge status={r.status} /></Td>
              </Tr>
            ))}
          </DataTable>
        </TabStack>
      )}

      {tab === 'History' && (
        <TabStack>
          <SectionHeader title="Completed & Past Requests" actions={<Button variant="neutral" icon={<FiDownload className="h-4 w-4" />}>Export History</Button>} />
          <Toolbar>
            <SearchField value={histSearch.query} onChange={histSearch.setQuery} placeholder="Search history..." />
            <FilterSelect value={histStatus.status} onChange={histStatus.setStatus} options={histStatus.options} label="Filter history by status" />
          </Toolbar>
          <DataTable head={['Req ID', 'Date', 'Patient Name', 'Partner Vendor', 'Distance', 'Total Fare', 'Status']} minWidth={820} empty={histSearch.filtered.length === 0} emptyTitle="No history found">
            {histSearch.filtered.map((h) => (
              <Tr key={h.id}>
                <Td><span className="font-semibold text-fg">{h.id}</span></Td>
                <Td muted>{h.date}</Td>
                <Td strong>{h.patient}</Td>
                <Td muted>{h.partner}</Td>
                <Td muted>{h.distance}</Td>
                <Td strong>{h.fare}</Td>
                <Td><StatusBadge status={h.status} /></Td>
              </Tr>
            ))}
          </DataTable>
        </TabStack>
      )}

      {tab === 'Settings' && (
        <div className="max-w-4xl space-y-6">
          <SettingsGroup title="Ambulance Dispatch Settings">
            <SettingToggle title="Auto-Dispatch Nearest Partner" desc="Automatically assign based on geolocation" defaultChecked />
            <SettingToggle title="Require Upfront Base Fare" desc="Mandatory payment before dispatch" defaultChecked />
            <SettingToggle title="Enable Live GPS Tracking" desc="Share live tracking link with patient" defaultChecked />
            <SettingToggle title="Allow Partner Cancellation" desc="Vendors can decline requests" />
          </SettingsGroup>
          <SaveBar label="Save Operations Settings" />
        </div>
      )}
    </ServiceDetailShell>
  );
};

export default AmbulanceServicesDetails;
