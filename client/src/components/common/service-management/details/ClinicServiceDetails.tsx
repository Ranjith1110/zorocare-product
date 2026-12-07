import { useState } from 'react';
import type { FC, FormEvent } from 'react';
import { FiCalendar, FiCheckCircle, FiClock, FiDownload, FiEdit2, FiMapPin, FiPlus, FiTrendingUp } from 'react-icons/fi';

import Button from '../../Button';
import Input from '../../Input';
import ToggleSwitch from '../../ToggleSwitch';
import ServiceDetailShell from '../ServiceDetailShell';
import { useSearch, useStatusFilter } from '../serviceHooks';
import {
  BarRows, ChartCard, DataTable, FilterSelect, FormActions, FormCard, FormPage, IconAction, Identity, ImageUploadField,
  OverviewGrid, SaveBar, SearchField, SettingToggle, SettingsGroup, StatusBadge, TabStack, Td, TextareaField, Toolbar, Tr,
  TrendArea, UserTypeBadge,
} from '../serviceUi';
import type { ServiceDetailProps, ServiceKpi, TabDef } from '../serviceTypes';
import type { ClinicPartner, ClinicRequest, ClinicServiceConfig } from './clinicServiceTypes';

interface Props extends ServiceDetailProps {
  config: ClinicServiceConfig;
}

const PartnerForm: FC<{ config: ClinicServiceConfig; onSubmit: (p: ClinicPartner) => void; onCancel: () => void }> = ({ config, onSubmit, onCancel }) => {
  const [img, setImg] = useState<string | null>(null);
  const w = config.words;
  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    onSubmit({
      id: Date.now(),
      name: String(f.get('name')),
      location: String(f.get('location')),
      services: String(f.get('services')),
      vendorPrice: `₹${f.get('vendorPrice')}/Avg`,
      salePrice: `₹${f.get('salePrice')}/Avg`,
      active: true,
      img: img ?? config.defaultImg,
    });
  };
  return (
    <FormPage title={w.formTitle} subtitle={w.formSubtitle} onBack={onCancel}>
      <form onSubmit={submit} className="space-y-4">
        <FormCard title="Basic Details">
          <div className="md:col-span-2"><Input label={w.nameLabel} name="name" required placeholder={w.namePlaceholder} /></div>
          <TextareaField label="Services Provided" name="services" required placeholder={w.servicesPlaceholder} />
          <Input label="Vendor Price (Average ₹)" name="vendorPrice" type="number" min={0} required placeholder="Cost to platform" />
          <Input label="Sale Price (Average ₹)" name="salePrice" type="number" min={0} required placeholder="Cost to patient" />
          <div className="md:col-span-2"><Input label="Location" name="location" required placeholder="City, State" /></div>
          <ImageUploadField label={w.imageLabel} hint="Landscape image recommended" onChange={setImg} />
        </FormCard>
        <FormActions submitLabel="Submit & Add Partner" icon={<FiCheckCircle className="h-4 w-4" />} onCancel={onCancel} />
      </form>
    </FormPage>
  );
};

const ClinicServiceDetails: FC<Props> = ({ service, config }) => {
  const [tab, setTab] = useState('Overview');
  const [adding, setAdding] = useState(false);
  const [partners, setPartners] = useState<ClinicPartner[]>(config.partners);
  const [requests, setRequests] = useState<ClinicRequest[]>(config.requests);
  const w = config.words;
  const k = config.kpi;

  const kpis: ServiceKpi[] = [
    { title: k.partnersTitle, value: String(partners.length), trend: k.partnersTrend, icon: FiMapPin },
    { title: 'Appointments (This Month)', value: k.appointments, trend: k.appointmentsTrend, icon: FiCalendar },
    { title: 'Pending Requests', value: String(requests.filter((r) => r.status === 'Pending').length), trend: k.pendingTrend, icon: FiClock },
    { title: 'Revenue Generated', value: k.revenue, trend: k.revenueTrend, icon: FiTrendingUp },
  ];
  const tabs: TabDef[] = ['Overview', config.partnerTab, config.requestTab, 'History', 'Settings'].map((t) => ({ id: t, label: t }));

  const partnerSearch = useSearch(partners, (p) => `${p.name} ${p.location} ${p.services}`);
  const partnerStatus = useStatusFilter(partnerSearch.filtered, (p) => (p.active ? 'Active' : 'Inactive'));
  const requestStatus = useStatusFilter(requests, (r) => r.status);
  const requestSearch = useSearch(requestStatus.filtered, (r) => `${r.id} ${r.patient} ${r.clinic} ${r.type}`);
  const historyType = useStatusFilter(config.history, (h) => h.userType);
  const historySearch = useSearch(historyType.filtered, (h) => `${h.id} ${h.patient} ${h.clinic} ${h.treatment}`);

  const changeTab = (id: string) => {
    setTab(id);
    setAdding(false);
  };

  return (
    <ServiceDetailShell service={service} kpis={kpis} tabs={tabs} activeTab={tab} onTabChange={changeTab} viewLabel={config.viewLabel}>
      {tab === 'Overview' && (
        <OverviewGrid>
          <ChartCard title="Appointments Trend" range="Last 6 Months">
            <TrendArea label="Appointments over the last six months" accent={service.accent} values={config.overview.trendValues} xLabels={['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun']} />
          </ChartCard>
          <ChartCard title={config.overview.topTitle} range="This Month">
            <BarRows rows={config.overview.top} accent={service.accent} />
          </ChartCard>
        </OverviewGrid>
      )}

      {tab === config.partnerTab && (adding ? (
        <PartnerForm
          config={config}
          onCancel={() => setAdding(false)}
          onSubmit={(p) => {
            setPartners((prev) => [p, ...prev]);
            setAdding(false);
          }}
        />
      ) : (
        <TabStack>
          <Toolbar>
            <SearchField value={partnerSearch.query} onChange={partnerSearch.setQuery} placeholder={w.searchPartners} />
            <div className="flex flex-col gap-2.5 sm:flex-row">
              <FilterSelect value={partnerStatus.status} onChange={partnerStatus.setStatus} options={partnerStatus.options} label="Filter by status" />
              <Button variant="primary" icon={<FiPlus className="h-4 w-4" />} onClick={() => setAdding(true)} className="w-full sm:w-auto">{w.addButton}</Button>
            </div>
          </Toolbar>
          <DataTable
            head={[w.detailsHeader, 'Location', 'Services Provided', 'Pricing Margin', 'Status', 'Actions']}
            minWidth={880}
            empty={partnerStatus.filtered.length === 0}
            emptyTitle={`No ${w.partnerPlural} found`}
          >
            {partnerStatus.filtered.map((p) => (
              <Tr key={p.id}>
                <Td><Identity title={p.name} img={p.img} /></Td>
                <Td muted>{p.location}</Td>
                <Td muted className="max-w-xs"><span className="line-clamp-2" title={p.services}>{p.services}</span></Td>
                <Td>
                  <p className="text-[12px] text-fg-muted">Vendor: <span className="font-semibold text-fg">{p.vendorPrice}</span></p>
                  <p className="text-[12px] text-fg-muted">Sale: <span className="font-semibold text-brand">{p.salePrice}</span></p>
                </Td>
                <Td>
                  <ToggleSwitch
                    checked={p.active}
                    onChange={(on) => setPartners((prev) => prev.map((x) => (x.id === p.id ? { ...x, active: on } : x)))}
                    label={`${p.name} active`}
                  />
                </Td>
                <Td><div className="flex justify-end lg:justify-center"><IconAction label={`Edit ${p.name}`} icon={<FiEdit2 className="h-4 w-4" />} /></div></Td>
              </Tr>
            ))}
          </DataTable>
        </TabStack>
      ))}

      {tab === config.requestTab && (
        <TabStack>
          <Toolbar>
            <SearchField value={requestSearch.query} onChange={requestSearch.setQuery} placeholder="Search requests..." />
            <FilterSelect value={requestStatus.status} onChange={requestStatus.setStatus} options={requestStatus.options} label="Filter requests by status" />
          </Toolbar>
          <DataTable
            head={['Req ID', 'Patient Name', w.selectedHeader, w.typeHeader, 'Requested Slot', 'Status', 'Action']}
            minWidth={860}
            empty={requestSearch.filtered.length === 0}
            emptyTitle="No requests found"
          >
            {requestSearch.filtered.map((r) => (
              <Tr key={r.id}>
                <Td><span className="font-semibold text-brand">{r.id}</span></Td>
                <Td strong>{r.patient}</Td>
                <Td muted>{r.clinic}</Td>
                <Td>{r.type}</Td>
                <Td muted>{r.slot}</Td>
                <Td><StatusBadge status={r.status} /></Td>
                <Td>
                  <div className="flex justify-end lg:justify-start">
                    {r.status === 'Pending' ? (
                      <Button variant="primary" className="!min-h-9 !px-3 !text-[12px]" onClick={() => setRequests((prev) => prev.map((x) => (x.id === r.id ? { ...x, status: 'Approved' } : x)))}>
                        Approve
                      </Button>
                    ) : (
                      <span className="flex items-center gap-1 text-[12px] font-semibold text-emerald-600"><FiCheckCircle className="h-3.5 w-3.5" /> Confirmed</span>
                    )}
                  </div>
                </Td>
              </Tr>
            ))}
          </DataTable>
        </TabStack>
      )}

      {tab === 'History' && (
        <TabStack>
          <Toolbar>
            <SearchField value={historySearch.query} onChange={historySearch.setQuery} placeholder="Search history..." />
            <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
              <span className="inline-flex h-10 items-center gap-2 rounded-lg border border-line bg-surface px-3 text-[12px] font-medium text-fg-muted">
                <FiCalendar className="h-3.5 w-3.5" /> 01 May 2024 – 31 May 2024
              </span>
              <FilterSelect value={historyType.status} onChange={historyType.setStatus} options={historyType.options} label="Filter by user type" allLabel="All user types" />
              <Button variant="neutral" icon={<FiDownload className="h-4 w-4" />} className="w-full sm:w-auto">Export</Button>
            </div>
          </Toolbar>
          <p className="text-[13px] font-semibold text-fg">{w.historyTitle}</p>
          <DataTable
            head={[w.historyIdHeader, 'Date', 'Patient Name', w.historyPartnerHeader, w.historyTreatmentHeader, 'User Type']}
            minWidth={780}
            empty={historySearch.filtered.length === 0}
            emptyTitle="No history found"
          >
            {historySearch.filtered.map((h) => (
              <Tr key={h.id}>
                <Td><span className="font-semibold text-fg">{h.id}</span></Td>
                <Td muted>{h.date}</Td>
                <Td strong>{h.patient}</Td>
                <Td muted>{h.clinic}</Td>
                <Td>{h.treatment}</Td>
                <Td><UserTypeBadge type={h.userType} /></Td>
              </Tr>
            ))}
          </DataTable>
        </TabStack>
      )}

      {tab === 'Settings' && (
        <div className="max-w-4xl space-y-6">
          {config.settings.map((g) => (
            <SettingsGroup key={g.title} title={g.title}>
              {g.items.map((i) => <SettingToggle key={i.title} title={i.title} desc={i.desc} defaultChecked={i.on ?? true} />)}
            </SettingsGroup>
          ))}
          <SaveBar label="Save Operations Settings" />
        </div>
      )}
    </ServiceDetailShell>
  );
};

export default ClinicServiceDetails;
