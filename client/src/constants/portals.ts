import { memberCatalogue } from './memberCatalogue';
import type { AccountRole, Permissions } from '../types/auth';

interface PortalLink {
    name: string;
    path: string;
    permissions?: readonly string[];
    navigation?: false;
    launcher?: false;
    available?: false;
}

export const portals: Record<AccountRole, { label: string; base: string; login: string; links: PortalLink[] }> = {
    superadmin: {
        label: 'Super Admin', base: '/super-admin', login: '/super-admin-login',
        links: [
            { name: 'Dashboard', path: 'dashboard' },
            { name: 'Administration', path: 'administration' },
            { name: 'Insurance Hub', path: 'insurance-hub' },
            { name: 'Corporate Hub', path: 'corporate-hub' },
            { name: 'User Hub', path: 'user-hub' },
            { name: 'Medical Centers', path: 'medical-centers' },
            { name: 'Service Hub', path: 'service-hub' },
        ],
    },
    admin: {
        label: 'Platform Admin', base: '/admin', login: '/admin-login',
        links: [
            { name: 'Dashboard', path: 'dashboard', permissions: ['viewDashboard'] },
            { name: 'Insurance Hub', path: 'insurance-hub', permissions: ['manageInsurance'] },
            { name: 'Corporate Hub', path: 'corporate-hub', permissions: ['manageCorporate'] },
            { name: 'User Hub', path: 'user-hub', permissions: ['manageUsers'] },
            { name: 'Medical Centers', path: 'medical-centers', permissions: ['clinicDashboard'] },
            { name: 'Service Hub', path: 'service-hub', permissions: ['manageServices'] },
        ],
    },
    insurance: {
        label: 'Insurance Broker', base: '/insurance', login: '/login',
        links: [
            { name: 'Dashboard', path: 'dashboard', permissions: ['viewDashboard'] },
            { name: 'Corporate Management', path: 'corporate-management', permissions: ['createCorporate', 'listCorporates'] },
            { name: 'User Management', path: 'user-management', permissions: ['uploadUser', 'allUsers'] },
            { name: 'Sponsored Services', path: 'sponsored-services', permissions: ['sponsoredServices'] },
            { name: 'Healthcheckups', path: 'healthcheckups', permissions: ['healthcheckups'] },
            { name: 'Other Services', path: 'other-services', permissions: ['wellnessServices', 'carePrograms'] },
            { name: 'History', path: 'history' },
        ],
    },
    corporate: {
        label: 'Corporate Partner', base: '/corporate', login: '/login',
        links: [
            { name: 'Dashboard', path: 'dashboard', permissions: ['viewDashboard'] },
            { name: 'User Management', path: 'user-management', permissions: ['uploadUser', 'allUsers'] },
            { name: 'Sponsored Services', path: 'sponsored-services', permissions: ['sponsoredServices'] },
            { name: 'Healthcheckups', path: 'healthcheckups', permissions: ['healthcheckups'] },
            { name: 'Wellness Services', path: 'wellness-services', permissions: ['wellnessServices'] },
            { name: 'Care Programs', path: 'care-programs', permissions: ['carePrograms'] },
            { name: 'Dental', path: 'dental', permissions: ['dental'] },
            { name: 'Other Services', path: 'other-services', permissions: ['wellnessServices', 'carePrograms', 'dental', 'eye', 'optical', 'ambulance'], navigation: false },
            { name: 'History', path: 'history' },
        ],
    },
    user: {
        label: 'User', base: '/user', login: '/login',
        links: [
            { name: 'Dashboard', path: 'dashboard', permissions: ['viewDashboard'] },
            { name: 'Dependents', path: 'dependents', permissions: ['dependent'] },
            { name: 'Smart Ring', path: 'smart-ring', permissions: ['smartRing'] },
            { name: 'Sponsored Services', path: 'sponsored-services', permissions: [
                'sponsoredServices', 'healthcheckups', 'wellnessServices', 'carePrograms', 'dental', 'eye', 'optical', 'ambulance',
            ] },
            { name: 'Subscription', path: 'subscription', permissions: ['subscription'] },
            { name: 'History', path: 'history' },
            { name: 'My Plan', path: 'benefits' },
            { name: 'My Plan', path: 'my-plan', navigation: false, launcher: false },
            { name: 'Health Reports', path: 'health', navigation: false },
            { name: 'Bookings', path: 'bookings', navigation: false },
            ...memberCatalogue.filter(service => service.slug !== 'health').map(service => ({
                name: service.title, path: service.slug, permissions: service.permission, navigation: false as const,
            })),
        ],
    },
};

export function canOpen(link: PortalLink, permissions: Permissions | undefined) {
    return !link.permissions || link.permissions.some(key => permissions?.[key] === true);
}

export function portalLinks(role: AccountRole, permissions: Permissions | undefined) {
    const portal = portals[role];
    return portal.links
        .filter(link => link.navigation !== false && canOpen(link, permissions))
        .map(link => ({ name: link.name, path: portal.base + '/' + link.path }));
}

export function portalHome(role: AccountRole, permissions: Permissions | undefined) {
    const portal = portals[role];
    const first = portal.links.find(link => link.available !== false && link.navigation !== false && canOpen(link, permissions));
    return first ? portal.base + '/' + first.path : portal.base;
}
