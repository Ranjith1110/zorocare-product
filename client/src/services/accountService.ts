import { api } from '../lib/api';
import type { ActivityItem, AdminInput, AdminUser, Broker, BrokerInput, Corporate, CorporateInput, UserData, UserInput } from '../types/accounts';

interface ActionResult {
    success: boolean;
    message?: string;
}

function collection<Row, Input>(name: string) {
    const path = '/api/superadmin/' + name;
    return {
        list: (signal?: AbortSignal) => api<ActionResult & { data: Row[] }>(path, { signal }),
        save: (input: Input, id?: number | null) => api<ActionResult>(
            id ? path + '/' + id : path, { method: id ? 'PUT' : 'POST', body: input },
        ),
        remove: (id: number) => api<ActionResult>(path + '/' + id, { method: 'DELETE' }),
    };
}

export const administrators = collection<AdminUser, AdminInput>('admins');
export const brokers = collection<Broker, BrokerInput>('insurance-brokers');
export const corporates = collection<Corporate, CorporateInput>('corporates');
export const members = collection<UserData, UserInput>('users');

export const listActivities = (signal?: AbortSignal) =>
    api<ActionResult & { data: ActivityItem[] }>('/api/superadmin/admins/activities', { signal });
