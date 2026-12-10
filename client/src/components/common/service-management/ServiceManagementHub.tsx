import { useLocation } from 'react-router-dom';
import { mountingRole, money } from '../../care/careApi';
import { useCare } from '../../care/careHooks';
import { useEffect, useMemo, useState } from 'react';
import type { FC } from 'react';
import { FiArrowDownRight, FiArrowLeft, FiArrowRight, FiArrowUpRight, FiChevronRight, FiGrid, FiList, FiShield, FiTrendingUp, FiUsers, FiCalendar } from 'react-icons/fi';
import type { IconType } from 'react-icons';

import Button from '../Button';
import ManageServiceDetails from './ManageServiceDetails';
import { ACCENTS } from './serviceAccents';
import type { AccentKey } from './serviceAccents';
import { CATALOG_SERVICES, figuresFor } from './serviceCatalogData';
import type { CatalogOverview } from './serviceCatalogData';
import { EmptyState, FilterSelect, Panel, SearchField, StatusBadge } from './serviceUi';
import type { CatalogService } from './serviceTypes';

type SortKey = 'Default' | 'Newest' | 'Most active' | 'Name A-Z';
const SORTS: SortKey[] = ['Default', 'Newest', 'Most active', 'Name A-Z'];
const STATUSES = ['All Status', 'Active', 'Inactive', 'Not Connected'];
const REFRESH_MS = 30000;

const count = (n: number | null) => (n === null ? '—' : n.toLocaleString('en-IN'));

interface Kpi { title: string; value: string; subtitle: string; trend?: number | null; icon: IconType; accent: AccentKey }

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
  // One real overview for the whole hub. It refreshes while the catalog is open, so records created or
  // removed elsewhere show up without a page reload. It is not requested while a service is open.
  const overview = useCare<CatalogOverview>(role, active ? null : '/catalog', REFRESH_MS);
  const data = overview.data;

  useEffect(() => {
    if (active) window.scrollTo({ top: 0, behavior: 'auto' });
  }, [active]);

  const kpis = useMemo<Kpi[]>(() => {
    const connected = CATALOG_SERVICES.filter((s) => s.connected);
    const running = data ? connected.filter((s) => figuresFor(s, data).active).length : null;
    const trend = data && data.previous_transactions > 0 ? Math.round(((data.transactions - data.previous_transactions) * 100) / data.previous_transactions) : null;
    return [
      { title: 'Total Services', value: String(CATALOG_SERVICES.length), subtitle: `${connected.length} connected to the backend`, icon: FiGrid, accent: 'purple' },
      { title: 'Active Services', value: running === null ? '—' : String(running), subtitle: 'With at least one active record', icon: FiShield, accent: 'emerald' },
      { title: 'Partners Onboarded', value: data ? count(data.active_doctors + data.active_stores + data.active_providers) : '—', subtitle: 'Doctors, stores and providers', icon: FiUsers, accent: 'blue' },
      { title: 'Transactions (This Month)', value: data ? count(data.transactions) : '—', subtitle: trend === null ? 'Consultations, orders, bookings' : 'vs last month', trend, icon: FiCalendar, accent: 'orange' },
      { title: 'Booked Value (This Month)', value: data ? money(data.booked_paise) : '—', subtitle: 'Orders and bookings, not settled revenue', icon: FiTrendingUp, accent: 'purple' },
    ];
  }, [data]);

  const cards = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = CATALOG_SERVICES.map((service) => {
      const f = figuresFor(service, data);
      const label = !service.connected ? 'Not Connected' : data ? (f.active ? 'Active' : 'Inactive') : 'Loading';
      return { service, f, label };
    }).filter(({ service, label }) => (status === 'All Status' || label === status) && (!q || `${service.name} ${service.desc}`.toLowerCase().includes(q)));
    if (sort === 'Newest') return [...list].sort((a, b) => b.service.id - a.service.id);
    if (sort === 'Most active') return [...list].sort((a, b) => (b.f.stat2 ?? -1) - (a.f.stat2 ?? -1));
    if (sort === 'Name A-Z') return [...list].sort((a, b) => a.service.name.localeCompare(b.service.name));
    return list;
  }, [query, status, sort, data]);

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
            {kpis.map((k, i) => {
              const Icon = k.icon;
              const down = typeof k.trend === 'number' && k.trend < 0;
              return (
                <Panel key={k.title} className={`p-3.5 ${i === kpis.length - 1 ? 'max-sm:col-span-2' : ''}`}>
                  <div className="flex items-start gap-3">
                    <span className={`hidden h-9 w-9 shrink-0 items-center justify-center rounded-lg min-[400px]:flex ${ACCENTS[k.accent].chip}`}>
                      <Icon className="h-4 w-4" />
                    </span>
                    <div className="min-w-0">
                      <dt className="text-[11px] font-medium leading-tight text-fg-muted">{k.title}</dt>
                      <dd className="m-0 mt-1 font-heading text-[20px] font-bold leading-none text-fg">{k.value}</dd>
                      <dd className="m-0 mt-1 flex flex-wrap items-center gap-x-1 text-[11px] text-fg-subtle">
                        {typeof k.trend === 'number' && (
                          <span className={`flex items-center font-semibold ${down ? 'text-red-600' : 'text-emerald-600'}`}>
                            {down ? <FiArrowDownRight className="mr-0.5 h-3 w-3" /> : <FiArrowUpRight className="mr-0.5 h-3 w-3" />}{k.trend > 0 ? '+' : ''}{k.trend}%
                          </span>
                        )}
                        {k.subtitle}
                      </dd>
                    </div>
                  </div>
                </Panel>
              );
            })}
          </dl>

          {overview.error && (
            <Panel className="flex flex-wrap items-center justify-between gap-2 border-red-500/40 p-3 text-[13px] text-red-700 dark:text-red-300">
              <span role="alert">{overview.error}</span>
              <Button variant="neutral" onClick={overview.reload}>Retry</Button>
            </Panel>
          )}

          <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-12">
            <section data-tour="svc-catalog" className="min-w-0 space-y-3 xl:col-span-9" aria-label="Service catalog">
              <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center lg:justify-between">
                <h3 className="text-[15px] font-semibold text-fg">Service Catalog <span className="ml-1 text-[12px] font-medium text-fg-subtle">{cards.length} of {CATALOG_SERVICES.length}</span></h3>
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

              {cards.length === 0 ? (
                <Panel>
                  <EmptyState title="No services match your filters" hint="Clear the search or status filter to see every service." />
                  <div className="flex justify-center pb-6"><Button variant="neutral" onClick={resetFilters}>Clear filters</Button></div>
                </Panel>
              ) : (
                <ul className={`m-0 list-none p-0 ${view === 'grid' ? 'grid grid-cols-1 gap-3 min-[560px]:grid-cols-2 lg:grid-cols-3' : 'flex flex-col gap-2.5'}`}>
                  {cards.map(({ service: s, f, label }) => {
                    const Icon = s.icon;
                    return view === 'grid' ? (
                      <li key={s.id} className="flex">
                        <Panel className="flex w-full flex-col p-4 transition-shadow hover:shadow-md">
                          <div className="mb-3 flex items-start justify-between gap-2">
                            <span className={`flex h-10 w-10 items-center justify-center rounded-xl ${ACCENTS[s.accent].chip}`}><Icon className="h-5 w-5" /></span>
                            <StatusBadge status={label} />
                          </div>
                          <h4 className="text-[14px] font-semibold leading-snug text-fg">{s.name}</h4>
                          <p className="mb-3 mt-1 flex-1 text-[12px] leading-relaxed text-fg-muted max-sm:line-clamp-2">{s.desc}</p>
                          <div className="mb-3 grid grid-cols-2 gap-2 border-t border-line pt-3 text-[12px]">
                            <div><p className="truncate text-fg-subtle">{s.stat1Label}</p><p className="font-semibold text-fg">{count(f.stat1)}</p></div>
                            <div><p className="truncate text-fg-subtle">{s.stat2Label}</p><p className="font-semibold text-fg">{count(f.stat2)}</p></div>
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
                              <div className="flex flex-wrap items-center gap-2"><h4 className="text-[14px] font-semibold text-fg">{s.name}</h4><StatusBadge status={label} /></div>
                              <p className="truncate text-[12px] text-fg-muted">{s.desc}</p>
                            </div>
                          </div>
                          <div className="flex items-center gap-6 text-[12px] md:border-l md:border-line md:pl-5">
                            <div className="w-28"><p className="truncate text-fg-subtle">{s.stat1Label}</p><p className="font-semibold text-fg">{count(f.stat1)}</p></div>
                            <div className="w-28"><p className="truncate text-fg-subtle">{s.stat2Label}</p><p className="font-semibold text-fg">{count(f.stat2)}</p></div>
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
                  {(data?.recent ?? []).map((r) => {
                    const known = CATALOG_SERVICES.find((x) => x.name === r.name);
                    if (!known) return null;
                    const Icon = known.icon;
                    return (
                      <li key={r.name}>
                        <button type="button" onClick={() => openByName(r.name)} className="group flex w-full items-center gap-3 rounded-lg p-2.5 text-left transition-colors hover:bg-surface-2">
                          <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${ACCENTS[known.accent].chip}`}><Icon className="h-4 w-4" /></span>
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-[13px] font-semibold text-fg group-hover:text-brand">{r.name}</span>
                            <span className="block text-[11px] text-fg-subtle">Updated {new Date(r.at).toLocaleDateString(undefined, { day: '2-digit', month: 'short', year: 'numeric' })}</span>
                          </span>
                          <FiChevronRight className="h-4 w-4 shrink-0 text-fg-subtle" />
                        </button>
                      </li>
                    );
                  })}
                </ul>
                {data && data.recent.length === 0 && <EmptyState title="No service activity yet" hint="Changes to doctors, stores, packages and programs appear here." />}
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
