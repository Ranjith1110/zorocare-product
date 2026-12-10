import { Metrics, Notice } from './CareUi';
import { useCare } from './careHooks';
import type { Account } from './careApi';
import { EmptyState, TabStack } from '../common/service-management/serviceUi';
import type { CatalogOverview } from '../common/service-management/serviceCatalogData';

export type OverviewKey = 'ambulance' | 'dental' | 'eye' | 'optical' | 'nri';

/** Overview tab: every figure is counted from the database by GET /catalog. Nothing is estimated. */
export function ServiceOverview({ role, service }: { role: Account; service: OverviewKey }) {
    const data = useCare<CatalogOverview>(role, '/catalog', 30000);
    const s = data.data?.services;
    let items: { name: string; value: number }[] = [];
    if (s) {
        if (service === 'nri') items = [{ name: 'NRI packages', value: s.nri.packages }, { name: 'Active packages', value: s.nri.active_packages }, { name: 'Leads (all time)', value: s.nri.leads }, { name: 'Open leads', value: s.nri.open_leads }];
        else if (service === 'optical') items = [{ name: 'Optical partners', value: s.partners.optical.partners }, { name: 'Active partners', value: s.partners.optical.active_partners }, { name: 'Lenses', value: s.optical.lenses }, { name: 'Orders', value: s.optical.orders }, { name: 'Open orders', value: s.optical.open_orders }];
        else items = [{ name: 'Partners', value: s.partners[service].partners }, { name: 'Active partners', value: s.partners[service].active_partners }, { name: 'Requests', value: s.requests[service].requests }, { name: 'Open requests', value: s.requests[service].open }];
    }
    const empty = !!s && items.every(item => item.value === 0);
    return <TabStack>
        <Notice error={data.error} loading={data.loading} />
        {s && <Metrics items={items} />}
        {empty && <EmptyState title="Nothing here yet" hint="Figures appear as soon as partners, packages and requests are added." />}
    </TabStack>;
}

/** Settings tab: the rules the backend enforces. They are information; none is configurable. */
export function RulesPanel({ title, rules }: { title: string; rules: [string, string][] }) {
    return <section className="space-y-3">
        <h3 className="font-semibold">{title}</h3>
        <dl className="grid gap-3 rounded-lg border border-line bg-surface p-3 sm:grid-cols-2">
            {rules.map(([label, value]) => <div key={label}><dt className="text-xs text-fg-muted">{label}</dt><dd className="text-sm">{value}</dd></div>)}
        </dl>
    </section>;
}
