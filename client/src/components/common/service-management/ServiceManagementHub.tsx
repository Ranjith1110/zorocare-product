import { useLocation } from 'react-router-dom';
import { mountingRole } from '../../care/careApi';
import { useCare } from '../../care/careHooks';
import { useEffect, useMemo, useState } from 'react';
import type { FC } from 'react';
import { FiArrowLeft, FiArrowRight, FiArrowUpRight, FiChevronRight, FiGrid, FiList } from 'react-icons/fi';

import Button from '../Button';
import ManageServiceDetails from './ManageServiceDetails';
import { ACCENTS } from './serviceAccents';
import { CATALOG_KPIS, CATALOG_SERVICES, RECENT_SERVICES } from './serviceCatalogData';
import { EmptyState, FilterSelect, Panel, SearchField, StatusBadge } from './serviceUi';
import type { CatalogService } from './serviceTypes';

type SortKey = 'Default' | 'Newest' | 'Most active' | 'Name A-Z';
const SORTS: SortKey[] = ['Default', 'Newest', 'Most active', 'Name A-Z'];
const STATUSES = ['All Status', 'Active', 'Inactive'];

const toNumber = (v: string) => Number(v.replace(/[^0-9.]/g, '')) || 0;

/**
 * The Service Catalog + Manage Service flow, shared by the Super Admin and Admin portals
 * (their route pages render this component unchanged).
 */
const ServiceManagementHub: FC = () => {
  const [active, setActive] = useState<CatalogService | null>(null);
  const [view, setView] = useState<'grid' | 'list'>('grid');
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState('All Status');
  const [sort, setSort] = useState<SortKey>('Default');

  const role = mountingRole(useLocation().pathname);
  const consultationCounts = useCare<{doctors:number;total:number}>(role,active?null:'/consultations/summary');
  const medicineCounts = useCare<{stores:number;orders:number}>(role,active?null:'/orders/overview');

  useEffect(() => {
    if (active) window.scrollTo({ top: 0, behavior: 'auto' });
  }, [active]);

  const services = useMemo(() => {
    const q = query.trim().toLowerCase();
    const records = CATALOG_SERVICES.map(service=>{
      if(service.name==='Instant Doctor Consultation') return {...service,stat1Value:consultationCounts.data?.doctors.toLocaleString()??'—',
        stat2Value:consultationCounts.data?.total.toLocaleString()??'—'};
      if(service.name==='Order Medicine') return {...service,stat1Value:medicineCounts.data?.stores.toLocaleString()??'—',
        stat2Value:medicineCounts.data?.orders.toLocaleString()??'—'};
      return service;
    });
    const list = records.filter(
      (s) => (status === 'All Status' || s.status === status) && (!q || `${s.name} ${s.desc}`.toLowerCase().includes(q)),
    );
    if (sort === 'Newest') return [...list].sort((a, b) => b.id - a.id);
    if (sort === 'Most active') return [...list].sort((a, b) => toNumber(b.stat2Value) - toNumber(a.stat2Value));
    if (sort === 'Name A-Z') return [...list].sort((a, b) => a.name.localeCompare(b.name));
    return list;
  }, [query, status, sort, consultationCounts.data, medicineCounts.data]);

  const openByName = (name: string) => {
    const s = CATALOG_SERVICES.find((x) => x.name === name);
    if (s) setActive(s);
  };

  const resetFilters = () => {
    setQuery('');
    setStatus('All Status');
    setSort('Default');
  };

  return (
    <div className="w-full space-y-5 pb-8 animate-in fade-in duration-300">
      <div data-tour="svc-hub-header" className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <h2 className="font-heading text-[22px] font-bold leading-tight text-fg lg:text-[26px]">Service Management</h2>
          <p className="mt-0.5 text-[12px] text-fg-muted sm:text-[13px]">Manage platform services, partners, configurations and operations</p>
        </div>
        {active && (
          <Button data-tour="svc-back" variant="neutral" onClick={() => setActive(null)} className="shrink-0 self-start sm:self-auto" icon={<FiArrowLeft className="h-4 w-4" />}>
            Back to Catalog
          </Button>
        )}
      </div>

      {active ? (
        <ManageServiceDetails key={active.id} service={active} />
      ) : (
        <>
          <dl data-tour="svc-catalog-kpis" className="m-0 grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-3 lg:grid-cols-5">
            {CATALOG_KPIS.map((k, i) => {
              const Icon = k.icon;
              return (
                <Panel key={k.title} className={`p-3.5 ${i === CATALOG_KPIS.length - 1 ? 'max-sm:col-span-2' : ''}`}>
                  <div className="flex items-start gap-3">
                    <span className={`hidden h-9 w-9 shrink-0 items-center justify-center rounded-lg min-[400px]:flex ${ACCENTS[k.accent].chip}`}>
                      <Icon className="h-4 w-4" />
                    </span>
                    <div className="min-w-0">
                      <dt className="text-[11px] font-medium leading-tight text-fg-muted">{k.title}</dt>
                      <dd className="m-0 mt-1 font-heading text-[20px] font-bold leading-none text-fg">{k.value}</dd>
                      <dd className="m-0 mt-1 flex flex-wrap items-center gap-x-1 text-[11px] text-fg-subtle">
                        {k.trend && (
                          <span className="flex items-center font-semibold text-emerald-600"><FiArrowUpRight className="mr-0.5 h-3 w-3" />{k.trend}</span>
                        )}
                        {k.subtitle}
                      </dd>
                    </div>
                  </div>
                </Panel>
              );
            })}
          </dl>

          <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-12">
            <section data-tour="svc-catalog" className="min-w-0 space-y-3 xl:col-span-9" aria-label="Service catalog">
              <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center lg:justify-between">
                <h3 className="text-[15px] font-semibold text-fg">Service Catalog <span className="ml-1 text-[12px] font-medium text-fg-subtle">{services.length} of {CATALOG_SERVICES.length}</span></h3>
                <div data-tour="svc-filters" className="flex flex-col gap-2 sm:flex-row sm:items-center">
                  <SearchField value={query} onChange={setQuery} placeholder="Search service..." className="sm:!w-56" />
                  <div className="grid grid-cols-2 gap-2 sm:contents">
                    <FilterSelect value={status} onChange={setStatus} options={STATUSES} label="Filter by status" className="sm:!w-36" />
                    <FilterSelect value={sort} onChange={(v) => setSort(v as SortKey)} options={SORTS} label="Sort services" className="sm:!w-40" />
                  </div>
                  <div data-tour="svc-layout" role="group" aria-label="Catalog layout" className="hidden h-10 shrink-0 overflow-hidden rounded-lg border border-line bg-surface sm:flex">
                    {([['grid', FiGrid, 'Grid view'], ['list', FiList, 'List view']] as const).map(([key, Icon, label]) => (
                      <button
                        key={key}
                        type="button"
                        aria-label={label}
                        aria-pressed={view === key}
                        onClick={() => setView(key)}
                        className={`flex w-10 items-center justify-center transition-colors ${view === key ? 'bg-brand-soft text-brand' : 'text-fg-subtle hover:bg-surface-2'}`}
                      >
                        <Icon className="h-4 w-4" />
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {services.length === 0 ? (
                <Panel>
                  <EmptyState title="No services match your filters" hint="Clear the search or status filter to see every service." />
                  <div className="flex justify-center pb-6"><Button variant="neutral" onClick={resetFilters}>Clear filters</Button></div>
                </Panel>
              ) : (
                <ul className={`m-0 list-none p-0 ${view === 'grid' ? 'grid grid-cols-1 gap-3 min-[560px]:grid-cols-2 lg:grid-cols-3' : 'flex flex-col gap-2.5'}`}>
                  {services.map((s) => {
                    const Icon = s.icon;
                    return view === 'grid' ? (
                      <li key={s.id} className="flex">
                        <Panel className="flex w-full flex-col p-4 transition-shadow hover:shadow-md">
                          <div className="mb-3 flex items-start justify-between gap-2">
                            <span className={`flex h-10 w-10 items-center justify-center rounded-xl ${ACCENTS[s.accent].chip}`}><Icon className="h-5 w-5" /></span>
                            <StatusBadge status={s.status} />
                          </div>
                          <h4 className="text-[14px] font-semibold leading-snug text-fg">{s.name}</h4>
                          <p className="mb-3 mt-1 flex-1 text-[12px] leading-relaxed text-fg-muted max-sm:line-clamp-2">{s.desc}</p>
                          <div className="mb-3 grid grid-cols-2 gap-2 border-t border-line pt-3 text-[12px]">
                            <div><p className="truncate text-fg-subtle">{s.stat1Label}</p><p className="font-semibold text-fg">{s.stat1Value}</p></div>
                            <div><p className="truncate text-fg-subtle">{s.stat2Label}</p><p className="font-semibold text-fg">{s.stat2Value}</p></div>
                          </div>
                          <Button data-tour={`svc-manage-${s.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`} variant="secondary" onClick={() => setActive(s)} className="w-full" aria-label={`Manage ${s.name}`}>
                            Manage Service <FiChevronRight className="h-4 w-4" />
                          </Button>
                        </Panel>
                      </li>
                    ) : (
                      <li key={s.id}>
                        <Panel className="flex flex-col gap-3 p-3.5 transition-shadow hover:shadow-md md:flex-row md:items-center md:gap-5">
                          <div className="flex min-w-0 flex-1 items-center gap-3">
                            <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${ACCENTS[s.accent].chip}`}><Icon className="h-5 w-5" /></span>
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-2"><h4 className="text-[14px] font-semibold text-fg">{s.name}</h4><StatusBadge status={s.status} /></div>
                              <p className="truncate text-[12px] text-fg-muted">{s.desc}</p>
                            </div>
                          </div>
                          <div className="flex items-center gap-6 text-[12px] md:border-l md:border-line md:pl-5">
                            <div className="w-28"><p className="truncate text-fg-subtle">{s.stat1Label}</p><p className="font-semibold text-fg">{s.stat1Value}</p></div>
                            <div className="w-28"><p className="truncate text-fg-subtle">{s.stat2Label}</p><p className="font-semibold text-fg">{s.stat2Value}</p></div>
                          </div>
                          <Button data-tour={`svc-manage-${s.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`} variant="secondary" onClick={() => setActive(s)} className="w-full shrink-0 md:w-auto" aria-label={`Manage ${s.name}`}>
                            Manage <FiChevronRight className="h-4 w-4" />
                          </Button>
                        </Panel>
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>

            <aside data-tour="svc-recent" className="min-w-0 xl:col-span-3" aria-label="Recently updated services">
              <h3 className="mb-3 text-[15px] font-semibold text-fg">Recently Updated</h3>
              <Panel className="p-2">
                <ul className="m-0 list-none p-0">
                  {RECENT_SERVICES.map((r) => {
                    const Icon = r.icon;
                    return (
                      <li key={r.name}>
                        <button type="button" onClick={() => openByName(r.name)} className="group flex w-full items-center gap-3 rounded-lg p-2.5 text-left transition-colors hover:bg-surface-2">
                          <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${ACCENTS[r.accent].chip}`}><Icon className="h-4 w-4" /></span>
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-[13px] font-semibold text-fg group-hover:text-brand">{r.name}</span>
                            <span className="block text-[11px] text-fg-subtle">Updated {r.date}</span>
                          </span>
                          <FiChevronRight className="h-4 w-4 shrink-0 text-fg-subtle" />
                        </button>
                      </li>
                    );
                  })}
                </ul>
                <Button variant="secondary" onClick={resetFilters} className="mt-1 w-full">View All Services <FiArrowRight className="h-4 w-4" /></Button>
              </Panel>
            </aside>
          </div>
        </>
      )}
    </div>
  );
};

export default ServiceManagementHub;
