import { useId, useState } from 'react';
import type { RegistrationDay } from '../../../types/dashboard';
import { DashboardPanel } from './DashboardSections';

const shortDate = new Intl.DateTimeFormat('en-IN', { timeZone: 'UTC', day: 'numeric', month: 'short' });
const longDate = new Intl.DateTimeFormat('en-IN', { timeZone: 'UTC', day: 'numeric', month: 'long', year: 'numeric' });

export function RegistrationChart({ days, count }: { days: RegistrationDay[]; count: number }) {
    const id = useId();
    const [selected, setSelected] = useState<string>();
    const current = days.find(day => day.date === selected) ?? days.findLast(day => day.count > 0);
    const last = days.at(-1);
    const max = Math.max(1, ...days.map(day => day.count));
    return <DashboardPanel title="Account registrations" description={last ?
        `${shortDate.format(new Date(days[0].date))} to ${longDate.format(new Date(last.date))} · UTC · current records` : undefined}>
        {!count ? <p className="dash-empty">No accounts still on file were registered in this window.</p> : <>
            <figure className="dash-plot">
                <figcaption className="dash-chart-heading">
                    <strong>{count.toLocaleString()} registrations</strong>
                    <span>Daily count · max {max.toLocaleString()}</span>
                </figcaption>
                <div className="dash-bars" aria-hidden="true">
                    {days.map(day => <div key={day.date} className="dash-bar-slot" data-selected={day.date === current?.date}
                        title={`${longDate.format(new Date(day.date))}: ${day.count.toLocaleString()}`}>
                        <span style={{ height: `${day.count / max * 100}%` }} />
                    </div>)}
                </div>
                <div className="dash-axis" aria-hidden="true">
                    {[days[0], days[Math.floor(days.length / 2)], last].map(day =>
                        day && <span key={day.date}>{shortDate.format(new Date(day.date))}</span>)}
                </div>
            </figure>
            <div className="dash-chart-detail">
                <label htmlFor={id}>Daily details</label>
                <select id={id} value={current?.date ?? ''} onChange={event => setSelected(event.target.value)}>
                    {days.map(day => <option key={day.date} value={day.date}>{longDate.format(new Date(day.date))}</option>)}
                </select>
                <output aria-live="polite" htmlFor={id}>{current?.count.toLocaleString() ?? '0'} registered</output>
            </div>
        </>}
    </DashboardPanel>;
}
