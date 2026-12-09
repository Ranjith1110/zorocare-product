import Button from '../common/Button';
import { ChartCard, TrendArea } from '../common/service-management/serviceUi';
import { careBlob,downloadFile,money,query } from './careApi';
import type { Account } from './careApi';
import { DateFilters, Field, Metrics, Notice, Picker } from './CareUi';
import { human, options } from './display';
import { useCare,useCareAction,useFilters } from './careHooks';
import { orderStatuses } from './display';

type Group={label:string;count:number};
interface Report {
    totals:Record<string,number|string>;trend:Group[];statuses:Group[];stores:Group[];
    locations:Group[];categories:Group[];medicines:Group[];sources:Group[];
}

export function PharmacyReports({role}:{role:Account}) {
    const {filters,applied,set,issues}=useFilters();
    const parameters=query(applied);
    const data=useCare<Report>(role,'/reports'+parameters);
    const action=useCareAction();
    const report=data.data;
    const breakdown=report?[
        ['Order status',report.statuses],['Medical stores',report.stores],['Location',report.locations],
        ['Medicine category',report.categories],['Most ordered medicines (units)',report.medicines],['Order source',report.sources],
    ] as const:[];
    return <section className="space-y-3">
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            <DateFilters set={set} issues={issues} start={String(filters.start??'')} end={String(filters.end??'')}/>
            <Field label="Medical store ID" type="number" min={1} error={issues.store} value={String(filters.store??'')} onChange={e=>set('store',e.target.value)}/>
            <Field label="Location" error={issues.location} value={String(filters.location??'')} onChange={e=>set('location',e.target.value)}/>
            <Picker label="Order status" value={String(filters.status??'')} empty="All statuses" options={options(orderStatuses)} onChange={v=>set('status',v)}/>
            <Picker label="Order source" value={String(filters.source??'')} empty="All sources" options={[{value:'zorocare',label:'ZoroCare stores'}]} onChange={v=>set('source',v)}/>
        </div>
        <div className="flex flex-wrap gap-2">
            {['xlsx','pdf'].map(format=><Button key={format} variant="secondary" disabled={!report||action.busy||Object.keys(issues).length>0} onClick={()=>void action.run(async()=>{
                downloadFile(await careBlob(role,'/reports/export/'+format+parameters),'ZoroCare-medicine-orders.'+format);
            })}>Export {format==='xlsx'?'Excel':'PDF'}</Button>)}
        </div>
        <Notice loading={data.loading} error={data.error||(action.notice?.error?action.notice.text:undefined)}/>
        {report&&<>
            <Metrics items={Object.entries(report.totals).map(([key,value])=>({name:human(key),value:key.endsWith('_value')?money(value):value}))}/>
            <p className="text-xs text-fg-muted">Order value reflects prices recorded on orders. Payment settlement is not tracked here.</p>
            {report.trend.length>1&&<ChartCard title="Orders by day" range="Selected filters">
                <TrendArea label="Order totals across recent matching days" accent="purple" values={report.trend.slice(-30).map(x=>x.count)}
                    xLabels={report.trend.slice(-30).map(x=>x.label.slice(5))}/>
            </ChartCard>}
            <div className="grid gap-3 sm:grid-cols-2">{breakdown.map(([name,items])=><section className="rounded-lg border border-line bg-surface p-3" key={name}>
                <h3 className="mb-2 text-sm font-semibold">{name}</h3>
                {items.length?<ul className="max-h-56 space-y-2 overflow-y-auto">{items.map(item=><li key={item.label} className="flex justify-between gap-2 text-sm">
                    <span className="break-words">{human(item.label)}</span><strong>{item.count}</strong></li>)}</ul>:
                    <p className="text-sm text-fg-muted">No matching orders</p>}
            </section>)}</div>
        </>}
    </section>;
}
