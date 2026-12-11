import { EmptyState, Panel } from '../common/service-management/serviceUi';
import { Notice } from '../care/CareUi';
import { BookingsTab } from './tabs/BookingsTab';
import { CheckupsTab } from './tabs/CheckupsTab';
import { DashboardTab } from './tabs/DashboardTab';
import { EmployeesTab } from './tabs/EmployeesTab';
import { ReportsTab } from './tabs/ReportsTab';
import { ServicesTab } from './tabs/ServicesTab';
import { SettingsTab } from './tabs/SettingsTab';
import { tabs } from './types';
import type { Clinic, Scope, TabKey } from './types';

/** The seven clinic tabs. Each tab is keyed by the clinic id, so switching clinics discards the previous clinic's state and responses. */
export function WorkspaceTabs({ role, clinic, selected, tab, setTab, rev, bump, error }: {
    role: 'admin' | 'superadmin'; clinic?: Clinic; selected: number | null; tab: TabKey; setTab: (tab: TabKey) => void; rev: number; bump: () => void; error?: string;
}) {
    const scope: Scope | undefined = clinic ? { role, clinic, rev, bump } : undefined;
    return <Panel className="min-w-0">
        <div data-tour="mc-tabs" role="tablist" aria-label="Clinic workspace" className="flex gap-1 overflow-x-auto border-b border-line px-3 sm:px-5">
            {tabs.map(item => <button key={item.key} role="tab" id={'mc-tab-' + item.key} aria-selected={tab === item.key} aria-controls="mc-tabpanel" tabIndex={tab === item.key ? 0 : -1}
                disabled={!selected} onClick={() => setTab(item.key)}
                onKeyDown={e => {
                    const i = tabs.findIndex(t => t.key === item.key);
                    const next = e.key === 'ArrowRight' ? tabs[(i + 1) % tabs.length] : e.key === 'ArrowLeft' ? tabs[(i + tabs.length - 1) % tabs.length] : undefined;
                    if (next) { e.preventDefault(); setTab(next.key); document.getElementById('mc-tab-' + next.key)?.focus(); }
                }}
                className={'shrink-0 whitespace-nowrap border-b-2 px-3 py-3.5 text-[13px] font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-60 ' +
                    (tab === item.key ? 'border-primary text-brand' : 'border-transparent text-fg-muted hover:text-brand')}>{item.label}</button>)}
        </div>
        <div id="mc-tabpanel" role="tabpanel" aria-labelledby={'mc-tab-' + tab} className="p-3 sm:p-5">
            {!selected && <EmptyState title="Select a medical center to view its dashboard and manage its operations." />}
            {selected && !scope && <Notice error={error} loading={!error} />}
            {scope && <div key={scope.clinic.id}>
                {tab === 'dashboard' && <DashboardTab scope={scope} goTo={setTab} />}
                {tab === 'bookings' && <BookingsTab scope={scope} />}
                {tab === 'checkups' && <CheckupsTab scope={scope} />}
                {tab === 'reports' && <ReportsTab scope={scope} />}
                {tab === 'employees' && <EmployeesTab scope={scope} />}
                {tab === 'services' && <ServicesTab scope={scope} />}
                {tab === 'settings' && <SettingsTab scope={scope} />}
            </div>}
        </div>
    </Panel>;
}
