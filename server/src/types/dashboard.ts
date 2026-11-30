import type { AccountRole } from './auth.js';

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

export interface DashboardActivity {
    id: number;
    operation: 'Created' | 'Updated' | 'Deleted' | 'Recorded';
    group: AccountGroup | null;
    date: Date | null;
}

export interface ManagementDashboard {
    role: 'superadmin' | 'admin';
    accounts: AccountSummary[];
    period: { days: RegistrationPeriod; from: string; until: string; timezone: 'UTC' };
    trend: RegistrationDay[];
    memberTypes?: { type: string; count: number }[];
    activities?: DashboardActivity[];
}

export interface PersonalDashboard {
    role: Exclude<AccountRole, 'admin' | 'superadmin'>;
    account: { status: string; registeredAt: Date | null; recordedEmployeeCount?: string | null };
}
