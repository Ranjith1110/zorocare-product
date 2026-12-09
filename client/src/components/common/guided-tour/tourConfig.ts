import { ROLE_META } from './tourStorage';
import type { GuidedTourConfig, GuidedTourStep, PortalRole, ResolvedTour } from './tourTypes';
import { PARTNER_TOURS } from './tours/partner';
import { PLATFORM_TOURS } from './tours/platform';
import { SERVICE_TOURS } from './tours/services';
import { DOCTOR_TOURS } from './tours/doctor';
import { USER_TOURS } from './tours/user';

/** Every tour in the product. One list, one engine: roles are just a filter over it. */
export const ALL_TOURS: GuidedTourConfig[] = [...PLATFORM_TOURS, ...SERVICE_TOURS, ...PARTNER_TOURS, ...USER_TOURS, ...DOCTOR_TOURS];

export const overviewId = (role: PortalRole) => `${role}-overview`;

const withBase = (value: string | undefined, base: string) => (value ? value.replace('{base}', base) : value);

const hasAnyPermission = (keys: string[] | undefined, perms: Record<string, boolean> | null) =>
    !keys || keys.length === 0 || perms === null || keys.some((k) => perms[k] === true);

/** Keeps only steps this account may see, and resolves `{base}` in routes. */
export const resolveSteps = (steps: GuidedTourStep[], role: PortalRole, perms: Record<string, boolean> | null): GuidedTourStep[] => {
    const base = ROLE_META[role].base;
    return steps
        .filter((s) => hasAnyPermission(s.permissionKeys, perms))
        .map((s) => (s.route ? { ...s, route: withBase(s.route, base) } : s));
};

/** Module tours are only offered when the module is in the navigation the navbar already filtered. */
const isReachable = (config: GuidedTourConfig, base: string, navPaths: string[]) => {
    if (config.level === 'overview') return true;
    const routes = [config.route, ...(config.alsoVia ?? [])].map((r) => withBase(r, base));
    return routes.some((r) => r !== undefined && navPaths.includes(r));
};

export const availableTours = (role: PortalRole, navPaths: string[], perms: Record<string, boolean> | null): ResolvedTour[] => {
    const base = ROLE_META[role].base;
    return ALL_TOURS.filter((t) => t.roles.includes(role) && isReachable(t, base, navPaths))
        .map((config) => ({ config, steps: resolveSteps(config.steps, role, perms) }))
        .filter((t) => t.steps.length > 0);
};
