import { useAuth } from '../../../hooks/useAuth';
import { useDashboard } from '../../../hooks/useDashboard';
import { DashboardPanel, DashboardState } from './DashboardSections';

const registrationDate = new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium', timeZone: 'UTC' });

export default function PersonalAccount() {
    const { session } = useAuth();
    const { result, retry } = useDashboard();
    const account = result && 'data' in result && 'account' in result.data ? result.data.account : undefined;
    const error = result && 'error' in result ? result.error : undefined;
    if (!account || !session) return <DashboardState error={error} retry={retry} />;
    const { user, accountRole } = session;
    return <DashboardPanel title={accountRole === 'user' ? 'Your member account' : 'Verified organization account'}>
        <dl className="dash-profile">
            <div><dt>{accountRole === 'user' ? 'Member' : 'Organization'}</dt><dd>{user.name}</dd></div>
            <div><dt>Account status</dt><dd><span className="dash-active-tag">{account.status}</span></dd></div>
            <div><dt>Registered on · UTC</dt><dd>{account.registeredAt ? registrationDate.format(new Date(account.registeredAt)) : 'Unavailable'}</dd></div>
            <div className="dash-profile-email"><dt>Account email</dt><dd>{user.email}</dd></div>
            {accountRole === 'corporate' && <div><dt>Recorded employee count</dt>
                <dd>{account.recordedEmployeeCount != null ? BigInt(account.recordedEmployeeCount).toLocaleString('en-IN') : 'Unavailable'}</dd></div>}
            {accountRole === 'user' && user.type && <div><dt>Account type</dt><dd>{user.type}</dd></div>}
            {accountRole === 'user' && user.organization && <div><dt>Organization on file</dt><dd>{user.organization}</dd></div>}
        </dl>
        {accountRole === 'corporate' && <p className="dash-description">The employee count is recorded on the organization profile. Linked member and enrollment counts are unavailable.</p>}
    </DashboardPanel>;
}
