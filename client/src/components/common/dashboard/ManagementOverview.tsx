import { Building2, ShieldCheck, UserRound, Users, WalletCards } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { portals } from '../../../constants/portals';
import { useDashboard } from '../../../hooks/useDashboard';
import type { AccountSummary, ManagementDashboard, RegistrationPeriod } from '../../../types/dashboard';
import { DashboardHeader, DashboardLinks, DashboardPanel, DashboardState, UnavailableMetrics } from './DashboardSections';
import { RegistrationChart } from './RegistrationChart';

const accountMetadata = {
    admin: { title: 'Platform admins', singular: 'platform admin', path: 'administration', icon: ShieldCheck },
    insurance: { title: 'Insurance brokers', singular: 'insurance broker', path: 'insurance-hub', icon: WalletCards },
    corporate: { title: 'Corporate accounts', singular: 'corporate account', path: 'corporate-hub', icon: Building2 },
    user: { title: 'Registered members', singular: 'member', path: 'user-hub', icon: Users },
};
const activityDate = new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'UTC' });

function AccountCard({ account, base }: { account: AccountSummary; base: string }) {
    const { title, path, icon: Icon } = accountMetadata[account.group];
    return <article className="dash-panel dash-account-card">
        <div className="dash-stat-heading"><Icon size={17} aria-hidden="true" /><h2>{title}</h2></div>
        <div className="dash-stat-value">{account.total.toLocaleString()}</div>
        <div className="dash-status-bar" aria-hidden="true">
            {account.total > 0 && <>
                <span className="dash-status-active" style={{ flex: account.active }} />
                <span className="dash-status-inactive" style={{ flex: account.inactive }} />
                <span className="dash-status-other" style={{ flex: account.otherStatus }} />
            </>}
        </div>
        <dl className="dash-status-list">
            <div><dt>Active</dt><dd>{account.active.toLocaleString()}</dd></div>
            <div><dt>Inactive or blocked</dt><dd>{account.inactive.toLocaleString()}</dd></div>
            {account.otherStatus > 0 && <div><dt>Other or unspecified</dt><dd>{account.otherStatus.toLocaleString()}</dd></div>}
        </dl>
        <Link to={base + '/' + path} className="dash-card-link" aria-label={`Manage ${title.toLowerCase()}`}>Manage accounts</Link>
    </article>;
}

function RecentActivity({ activities }: { activities: NonNullable<ManagementDashboard['activities']> }) {
    return <DashboardPanel title="Recent administration activity" description="Latest ten entries · UTC">
        {activities.length ? <ul className="dash-activity">
            {activities.map(activity => <li key={activity.id}>
                <span className="dash-activity-icon"><UserRound size={16} aria-hidden="true" /></span>
                <div>
                    <strong>{activity.group ? `${activity.operation} ${accountMetadata[activity.group].singular}` : 'Administration activity recorded'}</strong>
                    <p>{activity.date ? activityDate.format(new Date(activity.date)) : 'Date unavailable'}</p>
                </div>
            </li>)}
        </ul> : <p className="dash-empty">No administration activities have been recorded.</p>}
    </DashboardPanel>;
}

export default function ManagementOverview({ role }: { role: ManagementDashboard['role'] }) {
    const [days, setDays] = useState<RegistrationPeriod>(30);
    const { result, retry } = useDashboard(days);
    const data = result && 'data' in result && result.data.role === role ? result.data : undefined;
    const error = result && 'error' in result ? result.error : undefined;
    const isSuper = role === 'superadmin';
    const totalRegistrations = data?.accounts.reduce((sum, account) => sum + account.registrations, 0) ?? 0;
    return <div className="dash-workspace">
        <DashboardHeader label={portals[role].label} title={isSuper ? 'Platform overview' : 'Account operations'}
            description={isSuper ? 'Monitor platform account registrations, current status, and recent administration.' :
                'Track accounts and new registrations in the modules you manage.'} />
        {!data ? <DashboardState error={error} retry={retry} /> : data.accounts.length ? <>
            <div className="dash-section-heading"><h2>Accounts on file</h2><span>All time · current records</span></div>
            <div className="dash-account-grid">{data.accounts.map(account =>
                <AccountCard key={account.group} account={account} base={portals[role].base} />)}</div>
        </> : <DashboardPanel title="Account analytics are restricted">
            <p className="dash-empty">Your account has no account-management permissions. Any other permitted modules are available below.</p>
        </DashboardPanel>}
        {(data?.accounts.length || !data) ? <section className="dash-analysis" aria-label="Registration analytics">
            <div className="dash-section-heading dash-filter">
                <h2>Registration window</h2>
                <label>Period <select value={days} onChange={event => setDays(event.target.value === '7' ? 7 : 30)}>
                    <option value={7}>Last 7 days</option><option value={30}>Last 30 days</option>
                </select></label>
            </div>
            {data && <div className="dash-columns">
                <RegistrationChart key={days} days={data.trend} count={totalRegistrations} />
                <DashboardPanel title="Registrations by account type" description="Current records created in the selected window.">
                    <dl className="dash-breakdown">{data.accounts.map(account =>
                        <div key={account.group}><dt>{accountMetadata[account.group].title}</dt><dd>{account.registrations.toLocaleString()}</dd></div>)}</dl>
                </DashboardPanel>
            </div>}
        </section> : null}
        {data && <div className="dash-columns">
            {data.memberTypes && <DashboardPanel title="Member account types" description="Account classifications recorded on current member records.">
                {data.memberTypes.length ?
                    <dl className="dash-breakdown">{data.memberTypes.map(row => <div key={row.type}><dt>{row.type}</dt><dd>{row.count.toLocaleString()}</dd></div>)}</dl>
                    : <p className="dash-empty">No member accounts are on file.</p>}
            </DashboardPanel>}
            {data.activities && <RecentActivity activities={data.activities} />}
        </div>}
        <div className="dash-columns">
            <DashboardLinks title={isSuper ? 'Platform modules' : 'Your management modules'}
                samplePaths={['medical-centers', 'service-hub']}
                targets={['administration', 'insurance-hub', 'corporate-hub', 'user-hub', 'medical-centers', 'service-hub']} />
            {isSuper && <UnavailableMetrics title="Healthcare analytics"
                reason="These areas have no live operational records in the current system."
                items={['Medical centers and utilization', 'Bookings and clinical activity', 'Subscriptions and revenue']} />}
        </div>
    </div>;
}
