import { useState } from 'react';
import type { FC, FormEvent } from 'react';
import { FiActivity, FiCheckCircle, FiDownload, FiEdit2, FiPlus, FiUsers } from 'react-icons/fi';

import Button from '../../Button';
import Input from '../../Input';
import Select from '../../Select';
import ServiceDetailShell from '../ServiceDetailShell';
import { useSearch } from '../serviceHooks';
import {
  BarRows, CardGrid, ChartCard, DataTable, EmptyState, FormActions, FormCard, FormPage, IconAction, ImageChip, ImageUploadField,
  MediaCard, MetaLine, OverviewGrid, Panel, SaveBar, SearchField, SectionHeader, SettingToggle, SettingsGroup, TabStack, Td,
  TextareaField, Toolbar, Tr, TrendArea,
} from '../serviceUi';
import type { ServiceDetailProps, ServiceKpi, TabDef } from '../serviceTypes';
import type { Program, ProgramServiceConfig } from './programServiceTypes';

interface Props extends ServiceDetailProps {
  config: ProgramServiceConfig;
}

const TABS: TabDef[] = ['Overview', 'Programs', 'Reports', 'Settings'].map((t) => ({ id: t, label: t }));
const CYCLE_SUFFIX: Record<string, string> = { Monthly: 'mo', Quarterly: 'qtr', Annually: 'yr' };

const ProgramForm: FC<{ config: ProgramServiceConfig; onSubmit: (p: Program) => void; onCancel: () => void }> = ({ config, onSubmit, onCancel }) => {
  const [img, setImg] = useState<string | null>(null);
  const w = config.words;
  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    onSubmit({
      id: Date.now(),
      name: String(f.get('programName')),
      services: String(f.get('services')),
      price: `₹${f.get('price')}/${CYCLE_SUFFIX[String(f.get('billing'))] ?? 'mo'}`,
      enrollments: '0',
      img: img ?? config.defaultImg,
    });
  };
  return (
    <FormPage title={w.formTitle} subtitle={w.formSubtitle} onBack={onCancel}>
      <form onSubmit={submit} className="space-y-4">
        <FormCard title="Program Details">
          <div className="md:col-span-2"><Input label="Program Name" name="programName" required placeholder={w.namePlaceholder} /></div>
          <TextareaField label="Included Services (comma separated)" name="services" required placeholder={w.servicesPlaceholder} />
          <Input label="Price (₹)" name="price" type="number" min={0} required placeholder="Enter amount" />
          <Select label="Billing Cycle" name="billing" required defaultValue="Monthly" options={['Monthly', 'Quarterly', 'Annually']} />
          <ImageUploadField label="Program Image" hint="Landscape image recommended" onChange={setImg} />
        </FormCard>
        <FormActions submitLabel="Create Program" icon={<FiCheckCircle className="h-4 w-4" />} onCancel={onCancel} />
      </form>
    </FormPage>
  );
};

const ProgramServiceDetails: FC<Props> = ({ service, config }) => {
  const [tab, setTab] = useState('Overview');
  const [adding, setAdding] = useState(false);
  const [programs, setPrograms] = useState<Program[]>(config.programs);
  const { query, setQuery, filtered } = useSearch(programs, (p) => `${p.name} ${p.services}`);
  const w = config.words;

  const kpis: ServiceKpi[] = config.kpis.map((k) => ({ title: k.title, value: k.value ?? String(programs.length), trend: k.trend, icon: k.icon }));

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
      viewLabel={config.viewLabel}
    >
      {tab === 'Overview' && (
        <OverviewGrid>
          <ChartCard title="Enrollment Growth" range="Last 6 Months">
            <TrendArea label="Enrollments over the last six months" accent={service.accent} values={config.overview.trendValues} xLabels={['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun']} />
          </ChartCard>
          <ChartCard title="Top Programs" range="This Month">
            <BarRows rows={config.overview.top} accent={service.accent} />
          </ChartCard>
        </OverviewGrid>
      )}

      {tab === 'Programs' && (adding ? (
        <ProgramForm
          config={config}
          onCancel={() => setAdding(false)}
          onSubmit={(p) => {
            setPrograms((prev) => [p, ...prev]);
            setAdding(false);
          }}
        />
      ) : (
        <TabStack>
          <Toolbar>
            <SearchField value={query} onChange={setQuery} placeholder={w.searchPlaceholder} />
            <Button variant="primary" icon={<FiPlus className="h-4 w-4" />} onClick={() => setAdding(true)} className="w-full sm:w-auto">Add New {w.singular} Program</Button>
          </Toolbar>
          {filtered.length === 0 ? (
            <Panel><EmptyState title="No programs found" hint="Try a different search." /></Panel>
          ) : (
            <CardGrid>
              {filtered.map((p) => (
                <MediaCard
                  key={p.id}
                  img={p.img}
                  title={p.name}
                  chips={<ImageChip>{p.price}</ImageChip>}
                  footerLeft={<><FiUsers className="h-3.5 w-3.5 shrink-0" /><span>{p.enrollments} Enrolled</span></>}
                  footerRight={<IconAction label={`Edit ${p.name}`} icon={<FiEdit2 className="h-4 w-4" />} />}
                >
                  <MetaLine icon={<FiActivity className="h-3.5 w-3.5" />}>{p.services}</MetaLine>
                </MediaCard>
              ))}
            </CardGrid>
          )}
        </TabStack>
      ))}

      {tab === 'Reports' && (
        <TabStack>
          <SectionHeader title={w.reportsTitle} actions={<Button variant="neutral" icon={<FiDownload className="h-4 w-4" />}>Export Report</Button>} />
          <DataTable head={[w.reportHeader, 'Active Enrollments', 'Successfully Completed', 'Revenue Generated', 'Avg Rating']} minWidth={700}>
            {config.reports.map((r) => (
              <Tr key={r.program}>
                <Td strong>{r.program}</Td>
                <Td><span className="font-semibold text-brand">{r.active}</span></Td>
                <Td><span className="font-semibold text-emerald-600">{r.completed}</span></Td>
                <Td strong>{r.revenue}</Td>
                <Td><span className="font-semibold text-amber-700">★ {r.rating}</span></Td>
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
          <SaveBar label="Save Settings" />
        </div>
      )}
    </ServiceDetailShell>
  );
};

export default ProgramServiceDetails;
