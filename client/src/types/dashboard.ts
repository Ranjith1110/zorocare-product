import type { AccountRole } from './auth';

export type AccountGroup = 'admin' | 'insurance' | 'corporate' | 'user';
export type RegistrationPeriod = 7 | 30;

export interface AccountSummary {
    group: AccountGroup;
    total: number;
    active: number;
    inactive: number;
    otherStatus: number;
    registrations: number;
}

export interface RegistrationDay {
    date: string;
    count: number;
}

export interface ManagementDashboard {
    role: 'superadmin' | 'admin';
    accounts: AccountSummary[];
    period: { days: RegistrationPeriod; from: string; until: string; timezone: 'UTC' };
    trend: RegistrationDay[];
    memberTypes?: { type: string; count: number }[];
    activities?: { id: number; operation: 'Created' | 'Updated' | 'Deleted' | 'Recorded'; group: AccountGroup | null; date: string | null }[];
}

export interface PersonalDashboard {
    role: Exclude<AccountRole, 'admin' | 'superadmin'>;
    account: { status: string; registeredAt: string | null; recordedEmployeeCount?: string | null };
}

export type Dashboard = ManagementDashboard | PersonalDashboard;
