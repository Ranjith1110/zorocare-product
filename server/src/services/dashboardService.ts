import { hasManagementPermissions, moduleManagementPermissions } from '../constants/access.js';
import { readDashboardActivity, readDashboardAggregates, readOwnDashboardAccount } from '../models/dashboardModel.js';
import type { Session } from '../types/auth.js';
import type { AccountGroup, AccountSummary, DashboardActivity, ManagementDashboard, PersonalDashboard, RegistrationPeriod } from '../types/dashboard.js';
import { HttpError } from '../utils/httpError.js';

const groups: AccountGroup[] = ['admin', 'insurance', 'corporate', 'user'];
const activitySubjects = { 'insurance broker': 'insurance', corporate: 'corporate', user: 'user', admin: 'admin' } as const;

function summarizeActivity(row: Awaited<ReturnType<typeof readDashboardActivity>>[number]): DashboardActivity {
    const match = /^(Created|Updated|Deleted) (Insurance broker|Corporate|User|Admin) #\d+ \(actor #\d+\)$/.exec(row.action);
    if (!match) return { id: row.id, operation: 'Recorded', group: null, date: row.created_at };
    const subject = match[2].toLowerCase() as keyof typeof activitySubjects;
    return { id: row.id, operation: match[1] as DashboardActivity['operation'], group: activitySubjects[subject], date: row.created_at };
}

function utcWindow(days: RegistrationPeriod) {
    const until = new Date();
    until.setUTCHours(0, 0, 0, 0);
    until.setUTCDate(until.getUTCDate() + 1);
    const start = new Date(until);
    start.setUTCDate(start.getUTCDate() - days);
    const dateKey = (value: Date) => value.toISOString().slice(0, 10);
    const trend = new Map<string, number>();
    for (const date = new Date(start); date < until; date.setUTCDate(date.getUTCDate() + 1)) trend.set(dateKey(date), 0);
    return { from: dateKey(start), until: dateKey(until), trend };
}

async function managementDashboard(session: Session, role: ManagementDashboard['role'], days: RegistrationPeriod): Promise<ManagementDashboard> {
    const permitted = groups.filter(group => hasManagementPermissions(session, moduleManagementPermissions[group]));
    const accounts = new Map<AccountGroup, AccountSummary>(permitted.map(group => [group, {
        group, total: 0, active: 0, inactive: 0, otherStatus: 0, registrations: 0,
    }]));
    const { from, until, trend } = utcWindow(days);
    const [rows, activities] = await Promise.all([
        readDashboardAggregates(permitted, from, until),
        role === 'superadmin' ? readDashboardActivity() : undefined,
    ]);
    const memberTypes: NonNullable<ManagementDashboard['memberTypes']> = [];
    for (const row of rows) {
        const count = Number(row.count);
        const account = accounts.get(row.group_name);
        if (!account) continue;
        if (row.bucket === 'status') {
            account.total += count;
            if (row.label === 'active') account.active = count;
            else if (row.label === 'inactive') account.inactive = count;
            else account.otherStatus = count;
        } else if (row.bucket === 'day') {
            account.registrations += count;
            trend.set(row.label, (trend.get(row.label) ?? 0) + count);
        } else {
            memberTypes.push({ type: row.label, count });
        }
    }
    return {
        role, accounts: [...accounts.values()], period: { days, from, until, timezone: 'UTC' },
        trend: permitted.length ? Array.from(trend, ([date, count]) => ({ date, count })) : [],
        ...(accounts.has('user') && { memberTypes: memberTypes.sort((a, b) => b.count - a.count || a.type.localeCompare(b.type)) }),
        ...(activities && { activities: activities.map(summarizeActivity) }),
    };
}

export async function loadDashboard(session: Session, days: RegistrationPeriod): Promise<ManagementDashboard | PersonalDashboard> {
    const { accountRole: role, user } = session;
    if (role !== 'superadmin' && user.permissions?.viewDashboard !== true) {
        throw new HttpError(403, 'You do not have permission to view this dashboard.');
    }
    if (role === 'superadmin' || role === 'admin') return managementDashboard(session, role, days);
    const row = await readOwnDashboardAccount(role, user.id);
    if (!row) throw new HttpError(403, 'This account is no longer active.');
    const employeeCount = row.employee_count?.trim();
    return {
        role, account: {
            status: row.status,
            registeredAt: row.created_at,
            ...(role === 'corporate' && {
                recordedEmployeeCount: employeeCount && /^\d+$/.test(employeeCount) ? employeeCount : null,
            }),
        },
    };
}
