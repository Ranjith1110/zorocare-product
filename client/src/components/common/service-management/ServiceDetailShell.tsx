import { useEffect, useRef } from 'react';
import type { FC, KeyboardEvent, ReactNode } from 'react';
import { FiArrowDownRight, FiArrowUpRight, FiExternalLink, FiMoreVertical } from 'react-icons/fi';

import Button from '../Button';
import SampleDataBadge from '../SampleDataBadge';
import { ACCENTS } from './serviceAccents';
import { StatusBadge } from './serviceUi';
import type { ServiceData, ServiceKpi, TabDef } from './serviceTypes';

interface ServiceDetailShellProps {
  service: ServiceData;
  kpis: ServiceKpi[];
  tabs: TabDef[];
  activeTab: string;
  onTabChange: (id: string) => void;
  /** Label of the outbound "view" action, e.g. "View Public Page". */
  viewLabel?: string;
  live?: boolean;
  children: ReactNode;
}

/**
 * The frame every Manage Service screen shares: compact header, KPI strip, accessible tabs, and the
 * tab panel. Tabs are underlined on desktop (>=1024px) and become a swipeable, snap-scrolling pill
 * bar on tablets and phones. There is no sidebar at any breakpoint.
 */
const ServiceDetailShell: FC<ServiceDetailShellProps> = ({ service, kpis, tabs, activeTab, onTabChange, viewLabel, live, children }) => {
  const accent = ACCENTS[service.accent];
  const Icon = service.icon;
  const listRef = useRef<HTMLDivElement>(null);
  const slug = service.name.toLowerCase().replace(/[^a-z0-9]+/g, '-');

  // Keep the active tab visible when the bar scrolls (phones/tablets).
  useEffect(() => {
    const el = listRef.current?.querySelector<HTMLElement>('[aria-selected="true"]');
    el?.scrollIntoView({ inline: 'center', block: 'nearest', behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  }, [activeTab]);

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const i = tabs.findIndex((t) => t.id === activeTab);
    let next = -1;
    if (e.key === 'ArrowRight') next = (i + 1) % tabs.length;
    else if (e.key === 'ArrowLeft') next = (i - 1 + tabs.length) % tabs.length;
    else if (e.key === 'Home') next = 0;
    else if (e.key === 'End') next = tabs.length - 1;
    if (next < 0) return;
    e.preventDefault();
    onTabChange(tabs[next].id);
    listRef.current?.querySelectorAll<HTMLElement>('[role="tab"]')[next]?.focus();
  };

  return (
    <article data-tour="svc-shell" className="overflow-hidden rounded-xl border border-line bg-surface shadow-xs animate-in fade-in duration-300" aria-label={`${service.name} management`}>
      <header data-tour="svc-header" className="flex flex-col gap-3 border-b border-line p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
        <div className="flex min-w-0 items-start gap-3.5">
          <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl sm:h-12 sm:w-12 ${accent.chip}`}>
            <Icon className="h-5 w-5 sm:h-6 sm:w-6" />
          </span>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
              <h2 className="font-heading text-[18px] font-bold leading-tight text-fg sm:text-[20px]">{service.name}</h2>
              <StatusBadge status={service.status} />
              {!live && <SampleDataBadge />}
            </div>
            <p className="mt-1 text-[12px] leading-snug text-fg-muted max-sm:line-clamp-2 sm:text-[13px]">{service.desc}</p>
          </div>
        </div>
        {!live && <div className="flex shrink-0 items-center gap-2">
          <Button data-tour="svc-view-action" variant="neutral" className="flex-1 sm:flex-none" icon={<FiExternalLink className="h-4 w-4" />}>{viewLabel}</Button>
          <Button variant="neutral" className="!w-10 shrink-0 !px-0" aria-label="More actions" icon={<FiMoreVertical className="h-4 w-4" />}>{null}</Button>
        </div>}
      </header>

      {kpis.length > 0 && <dl data-tour="svc-kpis" className="m-0 grid grid-cols-2 divide-x divide-line border-b border-line lg:grid-cols-4 max-lg:[&>div:nth-child(n+3)]:border-t max-lg:[&>div:nth-child(n+3)]:border-line">
        {kpis.map((kpi) => {
          const KIcon = kpi.icon;
          const down = kpi.trend.trim().startsWith('-');
          return (
            <div key={kpi.title} className="flex min-w-0 items-start gap-3 p-3.5 sm:p-4">
              <span className={`hidden h-9 w-9 shrink-0 items-center justify-center rounded-lg min-[400px]:flex ${accent.chip}`}>
                <KIcon className="h-4 w-4" />
              </span>
              <div className="min-w-0">
                <dt className="text-[11px] font-medium leading-tight text-fg-muted sm:text-[12px]">{kpi.title}</dt>
                <dd className="m-0 mt-1 font-heading text-[18px] font-bold leading-none text-fg sm:text-[20px]">{kpi.value}</dd>
                <dd className="m-0 mt-1 flex items-center text-[11px] font-semibold text-emerald-600">
                  {down ? <FiArrowDownRight className="mr-0.5 h-3 w-3" /> : <FiArrowUpRight className="mr-0.5 h-3 w-3" />}
                  {kpi.trend}
                  <span className="ml-1 hidden font-medium text-fg-subtle sm:inline">vs last month</span>
                </dd>
              </div>
            </div>
          );
        })}
      </dl>}

      <div className="border-b-0 lg:border-b lg:border-line lg:px-5">
        <div data-tour="svc-tabs"
          ref={listRef}
          role="tablist"
          aria-label={`${service.name} sections`}
          onKeyDown={onKeyDown}
          className="flex snap-x gap-2 overflow-x-auto overscroll-x-contain px-3 py-2.5 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden max-lg:border-b max-lg:border-line max-lg:[mask-image:linear-gradient(to_right,transparent,#000_10px,#000_calc(100%-20px),transparent)] lg:gap-7 lg:px-0 lg:py-0"
        >
          {tabs.map((tab) => {
            const selected = tab.id === activeTab;
            return (
              <button data-tour={`svc-tab-${tab.id.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`}
                key={tab.id}
                id={`${slug}-tab-${tab.id}`}
                type="button"
                role="tab"
                aria-selected={selected}
                aria-controls={`${slug}-panel`}
                tabIndex={selected ? 0 : -1}
                onClick={() => onTabChange(tab.id)}
                className={`shrink-0 snap-center whitespace-nowrap text-[13px] font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary max-lg:min-h-10 max-lg:rounded-full max-lg:border max-lg:px-4 lg:-mb-px lg:border-b-2 lg:py-3.5 ${
                  selected
                    ? 'border-primary text-brand max-lg:bg-primary max-lg:!text-white lg:border-primary'
                    : 'border-transparent text-fg-muted hover:text-fg max-lg:border-line max-lg:bg-surface max-lg:hover:bg-surface-2 lg:border-transparent'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      <div data-tour="svc-panel" id={`${slug}-panel`} role="tabpanel" aria-labelledby={`${slug}-tab-${activeTab}`} className="bg-canvas/40 p-3.5 sm:p-5">
        {children}
      </div>
    </article>
  );
};

export default ServiceDetailShell;
