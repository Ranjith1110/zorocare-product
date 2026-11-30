import { useEffect, useState } from 'react';
import { getDashboard } from '../services/dashboardService';
import type { Dashboard, RegistrationPeriod } from '../types/dashboard';
import { useAuth } from './useAuth';

type Outcome = { key: string; data: Dashboard } | { key: string; error: string };

export function useDashboard(days: RegistrationPeriod = 30) {
    const { session } = useAuth();
    const [revision, setRevision] = useState(0);
    const [outcome, setOutcome] = useState<Outcome>();
    const role = session?.accountRole;
    const permissions = Object.entries(session?.user.permissions ?? {}).filter(([, value]) => value === true)
        .map(([key]) => key).sort().join(',');
    const key = role ? JSON.stringify([role, session.user.id, session.expiresAt, permissions, days, revision]) : null;

    useEffect(() => {
        if (!key || !role) return;
        const controller = new AbortController();
        void getDashboard(days, controller.signal).then(data => {
            if (controller.signal.aborted) return;
            if (data?.role !== role) throw new Error('Unable to verify the dashboard response.');
            setOutcome({ key, data });
        }).catch((failure: unknown) => {
            if (!controller.signal.aborted) {
                setOutcome({ key, error: failure instanceof Error ? failure.message : 'Unable to load dashboard data.' });
            }
        });
        return () => controller.abort();
    }, [days, key, role]);

    return { result: outcome?.key === key ? outcome : undefined, retry: () => setRevision(value => value + 1) };
}
