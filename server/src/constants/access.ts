import type { Session } from '../types/auth.js';

export const accountTables = {
    superadmin: 'super_admins',
    admin: 'admins',
    insurance: 'insurance_brokers',
    corporate: 'corporates',
    user: 'platform_users',
} as const;

export const activeStatus = 'Active';
export const adminRoles = ['Admin', 'Staff', 'Editor'] as const;

const carePermissions = ['sponsoredServices', 'healthcheckups', 'wellnessServices', 'carePrograms'];
const additionalCarePermissions = ['dental', 'eye', 'optical', 'ambulance', 'subscription'];
const organizationPermissions = ['createCorporate', 'listCorporates', 'uploadUser', 'allUsers'];

export const assignablePermissions = {
    admin: [
        'viewDashboard', 'manageUsers', 'onboardUsers', 'manageInsurance', 'manageCorporate', 'manageServices',
        'createClinic', 'clinicDashboard', 'clinicBookings', 'clinicCheckups', 'clinicReports', 'clinicSettings',
    ],
    insurance: ['viewDashboard', ...organizationPermissions, ...carePermissions],
    corporate: ['viewDashboard', ...organizationPermissions, ...carePermissions, ...additionalCarePermissions],
    user: ['viewDashboard', 'dependent', 'smartRing', ...carePermissions, ...additionalCarePermissions],
} as const;

export const moduleManagementPermissions = {
    admin: [],
    insurance: ['manageInsurance'],
    corporate: ['manageCorporate'],
    user: ['manageUsers'],
} as const;

export function hasManagementPermissions(session: Session, permissions: readonly string[]) {
    return session.accountRole === 'superadmin' || (session.accountRole === 'admin' &&
        permissions.length > 0 && permissions.every(key => session.user.permissions?.[key] === true));
}
