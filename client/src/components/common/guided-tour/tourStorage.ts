import type { PortalRole, TourProgress, TourStatus } from './tourTypes';

/**
 * Frontend-only tour progress. Stored in localStorage under a key scoped to the portal role and a
 * hash of the signed-in account, so accounts and roles never share completion state.
 * Holds only tour ids, statuses, versions and timestamps: no tokens, names or health data.
 */
export const TOUR_STORAGE_PREFIX = 'zc_tour:';
const STORAGE_VERSION = 'v1';

interface RoleMeta {
    base: string;
    label: string;
    /** Existing localStorage/sessionStorage keys written by the login screens. */
    userKey: string;
    permissionsKey?: string;
    /** Super Admin has every module; the others read their stored permission toggles. */
    allAccess?: boolean;
}

export const ROLE_META: Record<PortalRole, RoleMeta> = {
    superadmin: { base: '/super-admin', label: 'Super Admin', userKey: 'superadmin_user', allAccess: true },
    admin: { base: '/admin', label: 'Admin', userKey: 'admin_user', permissionsKey: 'admin_permissions' },
    insurance: { base: '/insurance', label: 'Insurance Broker', userKey: 'insurance_user', permissionsKey: 'insurance_permissions' },
    corporate: { base: '/corporate', label: 'Corporate', userKey: 'corporate_user', permissionsKey: 'corporate_permissions' },
    doctor: { base: '/doctor', label: 'Doctor', userKey: 'doctor_user', allAccess: true },
    user: { base: '/user', label: 'User', userKey: 'user_data', permissionsKey: 'user_permissions' },
};

export const roleFromPath = (pathname: string): PortalRole | null => {
    const entry = (Object.entries(ROLE_META) as [PortalRole, RoleMeta][]).find(
        ([, m]) => pathname === m.base || pathname.startsWith(`${m.base}/`)
    );
    return entry ? entry[0] : null;
};

const readJson = (key: string): Record<string, unknown> | null => {
    for (const store of [localStorage, sessionStorage]) {
        try {
            const raw = store.getItem(key);
            if (!raw) continue;
            const parsed: unknown = JSON.parse(raw);
            if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) return parsed as Record<string, unknown>;
        } catch {
            /* storage unavailable or malformed: treat as absent */
        }
    }
    return null;
};

const hash = (input: string): string => {
    let h = 5381;
    for (let i = 0; i < input.length; i += 1) h = ((h << 5) + h + input.charCodeAt(i)) | 0;
    return (h >>> 0).toString(36);
};

export interface TourIdentity {
    /** Stable, non-reversible account fragment used in the storage key. */
    id: string;
    name: string;
}

const text = (v: unknown): string => (typeof v === 'string' ? v.trim() : '');

export const getIdentity = (role: PortalRole): TourIdentity => {
    const data = readJson(ROLE_META[role].userKey);
    const raw = data ? String(data.id ?? '') || text(data.email) || text(data.name) : '';
    const name = data ? text(data.spoc_name) || text(data.name) : '';
    return { id: raw ? hash(raw.toLowerCase()) : 'anon', name: name || ROLE_META[role].label };
};

/** `null` means "no restriction" (Super Admin). */
export const getPermissions = (role: PortalRole): Record<string, boolean> | null => {
    const meta = ROLE_META[role];
    if (meta.allAccess || !meta.permissionsKey) return null;
    return (readJson(meta.permissionsKey) as Record<string, boolean> | null) ?? {};
};

export const tourStorageKey = (role: PortalRole, identityId: string) =>
    `${TOUR_STORAGE_PREFIX}${STORAGE_VERSION}:${role}:${identityId}`;

const emptyProgress = (): TourProgress => ({ introShown: false, tours: {} });

export const readProgress = (role: PortalRole): TourProgress => {
    try {
        const raw = localStorage.getItem(tourStorageKey(role, getIdentity(role).id));
        if (!raw) return emptyProgress();
        const parsed: unknown = JSON.parse(raw);
        if (!parsed || typeof parsed !== 'object') return emptyProgress();
        const src = parsed as { introShown?: unknown; tours?: unknown };
        const tours: TourProgress['tours'] = {};
        if (src.tours && typeof src.tours === 'object') {
            for (const [id, rec] of Object.entries(src.tours as Record<string, unknown>)) {
                const r = rec as { status?: unknown; version?: unknown; at?: unknown } | null;
                if (r && (r.status === 'completed' || r.status === 'skipped') && typeof r.version === 'number') {
                    tours[id] = { status: r.status, version: r.version, at: typeof r.at === 'number' ? r.at : 0 };
                }
            }
        }
        return { introShown: src.introShown === true, tours };
    } catch {
        return emptyProgress();
    }
};

export const writeProgress = (role: PortalRole, progress: TourProgress) => {
    try {
        localStorage.setItem(tourStorageKey(role, getIdentity(role).id), JSON.stringify(progress));
    } catch {
        /* private mode / quota: tours still work, they just will not be remembered */
    }
};

export const markIntroShown = (role: PortalRole) => {
    const p = readProgress(role);
    if (!p.introShown) writeProgress(role, { ...p, introShown: true });
};

export const markTour = (role: PortalRole, tourId: string, status: 'completed' | 'skipped', version: number) => {
    const p = readProgress(role);
    // A skipped run never downgrades a tour the user has already completed.
    const prev = p.tours[tourId];
    if (status === 'skipped' && prev && prev.status === 'completed' && prev.version === version) return;
    writeProgress(role, { ...p, tours: { ...p.tours, [tourId]: { status, version, at: Date.now() } } });
};

export const statusOfTour = (progress: TourProgress, tourId: string, version: number): TourStatus => {
    const rec = progress.tours[tourId];
    return rec && rec.version === version ? rec.status : 'new';
};
