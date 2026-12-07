import type { GuidedTourConfig, GuidedTourStep } from '../tourTypes';
import { launcherStep, navStep, notificationsStep, profileStep, themeStep, welcomeStep } from './shared';

const B = '{base}';

const dashboardSteps = (who: 'insurance' | 'corporate'): GuidedTourStep[] => [
    {
        id: 'dash-greeting',
        target: 'dash-greeting',
        title: 'Your dashboard',
        description:
            who === 'insurance'
                ? 'Your dashboard is the starting point. It summarises your corporate clients, their employees and how services are being used.'
                : 'Your dashboard is the starting point. It summarises your employees and how your health benefits are being used.',
        route: `${B}/dashboard`,
        permissionKeys: ['viewDashboard'],
        placement: 'bottom',
    },
    {
        id: 'dash-kpis',
        target: 'dash-kpis',
        title: 'Key numbers',
        description: 'The figures you will check most often. Several values are sample figures until live data is connected.',
        route: `${B}/dashboard`,
        permissionKeys: ['viewDashboard'],
        placement: 'bottom',
    },
    {
        id: 'dash-overview',
        target: 'dash-overview',
        title: who === 'insurance' ? 'Business overview' : 'Health benefits overview',
        description: 'Charts and recent activity for your account.',
        route: `${B}/dashboard`,
        permissionKeys: ['viewDashboard'],
        optional: true,
        placement: 'top',
    },
    {
        id: 'dash-services',
        target: 'dash-services',
        title: 'Services at a glance',
        description: 'How sponsored services, other services and health checkups are being used.',
        route: `${B}/dashboard`,
        permissionKeys: ['viewDashboard'],
        optional: true,
        placement: 'top',
    },
];

const overview = (role: 'insurance' | 'corporate'): GuidedTourConfig => ({
    id: `${role}-overview`,
    title: 'Dashboard Overview',
    summary: 'A quick look around the portal: navigation, dashboard, account and theme.',
    roles: [role],
    level: 'overview',
    version: 1,
    steps: [
        welcomeStep(
            role === 'insurance' ? 'Welcome to the Insurance Broker portal' : 'Welcome to the Corporate portal',
            'This short tour shows you where everything is. You can stop at any time and restart it later from your account menu.'
        ),
        navStep('Your modules are here. Only the modules enabled for your account are shown.'),
        ...dashboardSteps(role),
        notificationsStep,
        profileStep,
        themeStep,
        launcherStep,
    ],
});

const mgmtSteps = (noun: string, listTitle: string, rowText: string): GuidedTourStep[] => [
    {
        id: 'mgmt-header',
        target: 'mgmt-header',
        title: noun,
        description: `This is where you manage your ${noun.toLowerCase().replace(/ management$/, '')} records.`,
        optional: false,
        placement: 'bottom',
    },
    {
        id: 'mgmt-kpis',
        target: 'mgmt-kpis',
        title: 'Summary numbers',
        description: 'Totals for the records below, such as how many are active.',
        placement: 'bottom',
    },
    {
        id: 'mgmt-overview',
        target: 'mgmt-overview',
        title: 'Overview charts',
        description: 'Charts that show how your records are distributed.',
        optional: true,
        placement: 'top',
    },
    {
        id: 'mgmt-directory',
        target: 'mgmt-directory',
        title: listTitle,
        description: rowText,
        placement: 'top',
    },
    {
        id: 'mgmt-filters',
        target: 'mgmt-filters',
        title: 'Search and filters',
        description: 'Search by name and narrow the list by status or type. Filtering never changes any record.',
        optional: true,
        placement: 'bottom',
    },
    {
        id: 'mgmt-table',
        target: 'mgmt-table',
        title: 'Details and status',
        description: 'Each row shows the key details and a status. On a small screen the rows turn into cards.',
        placement: 'top',
    },
];

const corporateManagement: GuidedTourConfig = {
    id: 'corporate-management',
    title: 'Corporate Management',
    summary: 'Your corporate clients, their status and activity.',
    roles: ['insurance'],
    route: `${B}/corporate-management`,
    level: 'module',
    version: 1,
    steps: mgmtSteps('Corporate Management', 'Corporate directory', 'Every corporate client you manage, with contact details and status.').map((s, i) =>
        i === 0 ? { ...s, route: `${B}/corporate-management` } : s
    ),
};

const userManagement = (role: 'insurance' | 'corporate'): GuidedTourConfig => ({
    id: 'user-management',
    title: role === 'insurance' ? 'User Management' : 'Employee & User Management',
    summary: role === 'insurance' ? 'Users linked to your corporates, with status and activity.' : 'Your employees, their status and activity.',
    roles: [role],
    route: `${B}/user-management`,
    level: 'module',
    version: 1,
    steps: mgmtSteps(
        role === 'insurance' ? 'User Management' : 'Employee & User Management',
        role === 'insurance' ? 'User directory' : 'Employee directory',
        role === 'insurance' ? 'Every user under your corporates, with their role and status.' : 'Every employee who can use ZoroCare through your company, with role and status.'
    ).map((s, i) => (i === 0 ? { ...s, route: `${B}/user-management` } : s)),
});

const sponsored: GuidedTourConfig = {
    id: 'sponsored-services',
    title: 'Sponsored Services',
    summary: 'Services paid for on behalf of your people, and how to book them.',
    roles: ['insurance', 'corporate'],
    route: `${B}/sponsored-services`,
    level: 'module',
    version: 1,
    steps: [
        {
            id: 'sponsored-header',
            target: 'sponsored-header',
            title: 'Sponsored Services',
            description: 'Services that you pay for so your people can use them at no cost to themselves.',
            route: `${B}/sponsored-services`,
            placement: 'bottom',
        },
        { id: 'sponsored-kpis', target: 'sponsored-kpis', title: 'Usage summary', description: 'How much of the sponsored services have been used.', placement: 'bottom' },
        {
            id: 'sponsored-list',
            target: 'sponsored-list',
            title: 'Available services',
            description: 'The services you sponsor. Each card shows what is included.',
            placement: 'top',
        },
        {
            id: 'sponsored-how',
            target: 'sponsored-how',
            title: 'How to book',
            description: 'A short explanation of how a sponsored service is booked by the people you sponsor.',
            optional: true,
            placement: 'top',
        },
    ],
};

const checkups: GuidedTourConfig = {
    id: 'healthcheckups',
    title: 'Health Checkups',
    summary: 'Sponsored and paid health checkup packages.',
    roles: ['insurance', 'corporate'],
    route: `${B}/healthcheckups`,
    level: 'module',
    version: 1,
    steps: [
        {
            id: 'checkups-header',
            target: 'checkups-header',
            title: 'Health Checkups',
            description: 'Checkup packages for the people you cover.',
            route: `${B}/healthcheckups`,
            placement: 'bottom',
        },
        { id: 'checkups-kpis', target: 'checkups-kpis', title: 'Checkup summary', description: 'Bookings and usage figures for checkups.', placement: 'bottom' },
        {
            id: 'checkups-sponsored',
            target: 'checkups-sponsored',
            title: 'Sponsored health checkups',
            description: 'Packages that you pay for. People simply book them.',
            placement: 'top',
        },
        {
            id: 'checkups-how',
            target: 'checkups-how',
            title: 'How sponsored checkups work',
            description: 'A short explanation of how people use a sponsored checkup.',
            optional: true,
            placement: 'left',
        },
        {
            id: 'checkups-paid',
            target: 'checkups-paid',
            title: 'Paid health checkups',
            description: 'Packages that people can book and pay for themselves.',
            placement: 'top',
        },
    ],
};

const otherServices = (role: 'insurance' | 'corporate'): GuidedTourConfig => ({
    id: 'other-services',
    title: 'Other Services',
    summary: 'Wellness, care programs, dental and more, beyond sponsored services.',
    roles: [role],
    route: `${B}/other-services`,
    alsoVia: role === 'corporate' ? [`${B}/wellness-services`, `${B}/care-programs`, `${B}/dental`] : undefined,
    level: 'module',
    version: 1,
    steps: [
        {
            id: 'other-header',
            target: 'other-header',
            title: 'Other Services',
            description: 'Extra services your people can use: wellness, care programs, dental, eye care and more.',
            route: `${B}/other-services`,
            openVia: 'other-service-back',
            placement: 'bottom',
        },
        { id: 'other-kpis', target: 'other-kpis', title: 'Usage summary', description: 'How these services are being used.', openVia: 'other-service-back', placement: 'bottom' },
        {
            id: 'other-grid',
            target: 'other-grid',
            title: 'Service cards',
            description: 'Each card is one service. Opening a card shows its details; it does not book anything.',
            openVia: 'other-service-back',
            placement: 'top',
        },
        {
            id: 'other-open',
            target: 'other-open',
            title: 'Open a service',
            description: 'This button opens the details of the service. Use the back arrow there to return to this list.',
            openVia: 'other-service-back',
            placement: 'top',
        },
        {
            id: 'other-how',
            target: 'other-how',
            title: 'How it works',
            description: 'A short explanation of how these services are used.',
            openVia: 'other-service-back',
            optional: true,
            placement: 'top',
        },
    ],
});

const history = (role: 'insurance' | 'corporate'): GuidedTourConfig => ({
    id: 'history',
    title: 'History',
    summary: 'Past service usage with filters and summaries.',
    roles: [role],
    route: `${B}/history`,
    level: 'module',
    version: 1,
    steps: [
        {
            id: 'hist-header',
            target: 'hist-header',
            title: 'History',
            description: 'A record of every service your people have used.',
            route: `${B}/history`,
            placement: 'bottom',
        },
        { id: 'hist-kpis', target: 'hist-kpis', title: 'Utilization totals', description: 'Totals for the records in this view.', placement: 'bottom' },
        {
            id: 'hist-tabs',
            target: 'hist-tabs',
            title: 'Record types',
            description: 'Switch between the kinds of history. Switching only changes the view.',
            placement: 'bottom',
        },
        {
            id: 'hist-filters',
            target: 'hist-filters',
            title: 'Filters',
            description: 'Narrow the records by date, service or status.',
            placement: 'bottom',
        },
        {
            id: 'hist-table',
            target: 'hist-table',
            title: 'Records',
            description: 'Each row is one service use, with its details and status.',
            placement: 'top',
        },
        {
            id: 'hist-summary',
            target: 'hist-summary',
            title: 'Summary by service',
            description: 'How much each service has been used, side by side.',
            optional: true,
            placement: 'top',
        },
    ],
});

export const PARTNER_TOURS: GuidedTourConfig[] = [
    overview('insurance'),
    overview('corporate'),
    corporateManagement,
    userManagement('insurance'),
    userManagement('corporate'),
    sponsored,
    checkups,
    otherServices('insurance'),
    otherServices('corporate'),
    history('insurance'),
    history('corporate'),
];
