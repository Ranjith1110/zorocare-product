import { useState } from 'react';
import type { FC } from 'react';
import { FiDownload, FiEdit2, FiHeart, FiMapPin, FiPackage, FiPlus, FiShoppingBag, FiTrendingUp } from 'react-icons/fi';

import Button from '../../Button';
import Input from '../../Input';
import ToggleSwitch from '../../ToggleSwitch';
import ServiceDetailShell from '../ServiceDetailShell';
import { useSearch, useStatusFilter } from '../serviceHooks';
import {
  BarRows, ChartCard, DataTable, FilterSelect, IconAction, Identity, OverviewGrid, Panel, SaveBar, SearchField, SectionHeader,
  SettingToggle, SettingsGroup, StatusBadge, TabStack, Td, Toolbar, Tr, TrendArea,
} from '../serviceUi';
import type { ServiceDetailProps, ServiceKpi, TabDef } from '../serviceTypes';

const KPIS: ServiceKpi[] = [
  { title: 'Total Medical Stores', value: '65', trend: '+5%', icon: FiMapPin },
  { title: 'Orders (This Month)', value: '5,842', trend: '+22%', icon: FiShoppingBag },
  { title: 'Revenue (This Month)', value: '₹42.5 L', trend: '+15%', icon: FiTrendingUp },
  { title: 'Active Users', value: '4,120', trend: '+10%', icon: FiHeart },
];

const TABS: TabDef[] = ['Overview', 'Medicals', 'Medicine Ordered', 'History', 'Reports', 'Settings'].map((t) => ({ id: t, label: t }));

interface Store { id: string; name: string; location: string; license: string; orders: string; rating: string; active: boolean }

const STORES: Store[] = [
  { id: 'MED-01', name: 'Apollo Pharmacy', location: 'Bengaluru, KA', license: 'DL-KA-091', orders: '1,240', rating: '4.8', active: true },
  { id: 'MED-02', name: 'MedPlus', location: 'Mumbai, MH', license: 'DL-MH-224', orders: '950', rating: '4.7', active: true },
  { id: 'MED-03', name: 'Wellness Forever', location: 'Delhi, DL', license: 'DL-DL-512', orders: '780', rating: '4.9', active: false },
];

const LIVE_ORDERS = [
  { id: 'ORD-991', patient: 'Arjun Nair', corporate: 'Tech Innovators Pvt Ltd', broker: 'Safeguard Insurance', store: 'Apollo Pharmacy', status: 'Processing' },
  { id: 'ORD-992', patient: 'Sneha Reddy', corporate: 'Global Bytes Solutions', broker: 'SecureLife Advisors', store: 'MedPlus', status: 'Dispatched' },
  { id: 'ORD-993', patient: 'Vikram Singh', corporate: 'Mindful Finance Ltd', broker: 'Trust Insurance', store: 'Wellness Forever', status: 'Pending Rx' },
];

const HISTORY = [
  { id: 'ORD-881', date: '15 May 2024', patient: 'Ravi Kumar', store: 'MedPlus', amount: '₹1,250', status: 'Delivered' },
  { id: 'ORD-882', date: '14 May 2024', patient: 'Priya Patel', store: 'Apollo Pharmacy', amount: '₹840', status: 'Delivered' },
  { id: 'ORD-883', date: '12 May 2024', patient: 'Amit Singh', store: 'Apollo Pharmacy', amount: '₹2,100', status: 'Cancelled' },
];

const MEDICINES_SOLD = [
  { name: 'Paracetamol 500mg', qty: 120, rate: '₹45', total: '₹5,400' },
  { name: 'Vitamin C Complex', qty: 85, rate: '₹120', total: '₹10,200' },
  { name: 'Azithromycin 250mg', qty: 45, rate: '₹85', total: '₹3,825' },
];

const Overview: FC = () => (
  <OverviewGrid>
    <ChartCard title="Orders Overview" range="This Month">
      <TrendArea label="Orders per week this month" accent="pink" values={[350, 520, 460, 780, 690, 940]} xLabels={['W1', 'W2', 'W3', 'W4', 'W5', 'W6']} />
    </ChartCard>
    <ChartCard title="Top Performing Stores" range="This Month">
      <BarRows
        accent="pink"
        rows={['Apollo Pharmacy', 'MedPlus', 'Wellness Forever', 'Netmeds'].map((label, i) => ({ label, value: 850 - i * 150, display: `${850 - i * 150} Orders` }))}
      />
    </ChartCard>
  </OverviewGrid>
);

const Medicals: FC = () => {
  const [stores, setStores] = useState(STORES);
  const status = useStatusFilter(stores, (s) => (s.active ? 'Active' : 'Inactive'));
  const { query, setQuery, filtered } = useSearch(status.filtered, (s) => `${s.name} ${s.location} ${s.license}`);
  return (
    <TabStack>
      <Toolbar>
        <SearchField value={query} onChange={setQuery} placeholder="Search medical stores..." />
        <div className="flex flex-col gap-2.5 sm:flex-row">
          <FilterSelect value={status.status} onChange={status.setStatus} options={status.options} label="Filter stores by status" />
          <Button variant="primary" icon={<FiPlus className="h-4 w-4" />} className="w-full sm:w-auto">Onboard Medical Store</Button>
        </div>
      </Toolbar>
      <DataTable head={['Store Name', 'Location', 'License No.', 'Total Orders', 'Status', 'Actions']} empty={filtered.length === 0} emptyTitle="No medical stores found">
        {filtered.map((s) => (
          <Tr key={s.id}>
            <Td><Identity title={s.name} subtitle={`★ ${s.rating} · ${s.id}`} initials={s.name.slice(0, 2).toUpperCase()} /></Td>
            <Td muted>{s.location}</Td>
            <Td muted>{s.license}</Td>
            <Td strong>{s.orders}</Td>
            <Td>
              <ToggleSwitch
                checked={s.active}
                onChange={(on) => setStores((prev) => prev.map((x) => (x.id === s.id ? { ...x, active: on } : x)))}
                label={`${s.name} active`}
              />
            </Td>
            <Td><div className="flex justify-end lg:justify-center"><IconAction label={`Edit ${s.name}`} icon={<FiEdit2 className="h-4 w-4" />} /></div></Td>
          </Tr>
        ))}
      </DataTable>
    </TabStack>
  );
};

const MedicineOrdered: FC = () => {
  const status = useStatusFilter(LIVE_ORDERS, (o) => o.status);
  const { query, setQuery, filtered } = useSearch(status.filtered, (o) => `${o.id} ${o.patient} ${o.corporate} ${o.store}`);
  return (
    <TabStack>
      <Toolbar>
        <SearchField value={query} onChange={setQuery} placeholder="Search live orders..." />
        <FilterSelect value={status.status} onChange={status.setStatus} options={status.options} label="Filter orders by status" />
      </Toolbar>
      <DataTable head={['Order ID', 'User Details', 'Corporate Link', 'Assigned Store', 'Status']} minWidth={800} empty={filtered.length === 0} emptyTitle="No orders found">
        {filtered.map((o) => (
          <Tr key={o.id}>
            <Td><span className="font-semibold text-brand">{o.id}</span></Td>
            <Td strong>{o.patient}</Td>
            <Td>
              <p className="font-medium text-fg">{o.corporate}</p>
              <p className="text-[12px] text-fg-muted">Broker: {o.broker}</p>
            </Td>
            <Td muted>{o.store}</Td>
            <Td><StatusBadge status={o.status} /></Td>
          </Tr>
        ))}
      </DataTable>
    </TabStack>
  );
};

const History: FC = () => {
  const status = useStatusFilter(HISTORY, (h) => h.status);
  const { query, setQuery, filtered } = useSearch(status.filtered, (h) => `${h.id} ${h.patient} ${h.store}`);
  return (
    <TabStack>
      <Toolbar>
        <SearchField value={query} onChange={setQuery} placeholder="Search order history..." />
        <div className="flex flex-col gap-2.5 sm:flex-row">
          <FilterSelect value={status.status} onChange={status.setStatus} options={status.options} label="Filter history by status" />
          <Button variant="neutral" icon={<FiDownload className="h-4 w-4" />} className="w-full sm:w-auto">Export</Button>
        </div>
      </Toolbar>
      <DataTable head={['Order ID', 'Date', 'Patient Name', 'Store', 'Amount', 'Status']} empty={filtered.length === 0} emptyTitle="No orders found">
        {filtered.map((h) => (
          <Tr key={h.id}>
            <Td><span className="font-semibold text-fg">{h.id}</span></Td>
            <Td muted>{h.date}</Td>
            <Td strong>{h.patient}</Td>
            <Td muted>{h.store}</Td>
            <Td strong>{h.amount}</Td>
            <Td><StatusBadge status={h.status} /></Td>
          </Tr>
        ))}
      </DataTable>
    </TabStack>
  );
};

const Reports: FC = () => {
  const [selected, setSelected] = useState<Store>(STORES[0]);
  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-[18rem_minmax(0,1fr)]">
      <Panel className="overflow-hidden self-start">
        <p className="border-b border-line bg-surface-2 px-4 py-3 text-[13px] font-semibold text-fg">Select Medical Store</p>
        <div role="listbox" aria-label="Medical stores" className="flex gap-2 overflow-x-auto p-2 lg:flex-col lg:overflow-visible">
          {STORES.map((s) => {
            const on = s.id === selected.id;
            return (
              <button
                key={s.id}
                type="button"
                role="option"
                aria-selected={on}
                onClick={() => setSelected(s)}
                className={`min-w-44 shrink-0 rounded-lg border px-3 py-2.5 text-left transition-colors lg:min-w-0 ${on ? 'border-primary bg-brand-soft' : 'border-transparent hover:bg-surface-2'}`}
              >
                <span className={`block text-[13px] font-semibold ${on ? 'text-brand' : 'text-fg'}`}>{s.name}</span>
                <span className="block text-[12px] text-fg-muted">{s.location} · {s.orders} orders</span>
              </button>
            );
          })}
        </div>
      </Panel>
      <div className="min-w-0 space-y-3">
        <SectionHeader
          title={`${selected.name} – Sales Report`}
          subtitle="Medicines sold this month"
          actions={<IconAction label="Download sales report" icon={<FiDownload className="h-4 w-4" />} />}
        />
        <DataTable head={['Medicine Name', 'Qty Sold', 'Rate', 'Total Revenue']} minWidth={520}>
          {MEDICINES_SOLD.map((m) => (
            <Tr key={m.name}>
              <Td strong><span className="inline-flex items-center gap-2"><FiPackage className="h-4 w-4 shrink-0 text-fg-subtle" />{m.name}</span></Td>
              <Td>{m.qty}</Td>
              <Td muted>{m.rate}</Td>
              <Td><span className="font-semibold text-emerald-600">{m.total}</span></Td>
            </Tr>
          ))}
        </DataTable>
      </div>
    </div>
  );
};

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

const OrderMedicineDetails: FC<ServiceDetailProps> = ({ service }) => {
  const [tab, setTab] = useState('Overview');
  return (
    <ServiceDetailShell service={service} kpis={KPIS} tabs={TABS} activeTab={tab} onTabChange={setTab} viewLabel="View Public Page">
      {tab === 'Overview' && <Overview />}
      {tab === 'Medicals' && <Medicals />}
      {tab === 'Medicine Ordered' && <MedicineOrdered />}
      {tab === 'History' && <History />}
      {tab === 'Reports' && <Reports />}
      {tab === 'Settings' && <Settings />}
    </ServiceDetailShell>
  );
};

export default OrderMedicineDetails;
