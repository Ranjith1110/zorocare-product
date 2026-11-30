import { api } from '../lib/api';
import type { Dashboard, RegistrationPeriod } from '../types/dashboard';

export async function getDashboard(days: RegistrationPeriod, signal: AbortSignal) {
    const result = await api<{ data: Dashboard }>('/api/dashboard', { query: { days: String(days) }, signal });
    return result.data;
}
