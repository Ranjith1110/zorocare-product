import type { GuidedTourConfig, GuidedTourStep } from '../tourTypes';

/** Same slug rule the Service Management anchors use for `data-tour` values. */
const slug = (value: string) => value.toLowerCase().replace(/[^a-z0-9]+/g, '-');

interface ServiceTab {
    label: string;
    description: string;
}

interface ServiceDef {
    name: string;
    summary: string;
    about: string;
    tabs: ServiceTab[];
}

const overviewTab = (what: string): ServiceTab => ({
    label: 'Overview',
    description: `Charts for ${what}. Sample figures are shown until live data is connected.`,
});
const settingsTab = (what: string): ServiceTab => ({
    label: 'Settings',
    description: `Switches that control ${what}. Review them freely; a change only applies when you save.`,
});
const historyTab = (what: string): ServiceTab => ({
    label: 'History',
    description: `A log of ${what}, with filters and an export button.`,
});

const DEFS: ServiceDef[] = [
    {
        name: 'Instant Doctor Consultation',
        summary: 'Doctors, consultations, prescription templates and history.',
        about: 'Connect people with qualified doctors by chat, voice or video.',
        tabs: [
            overviewTab('consultation usage and who is using the service'),
            { label: 'Doctors', description: 'The doctors available on the platform, with their specialty and availability. Onboarding a doctor opens a form.' },
            { label: 'Consultations', description: 'Live and recent consultation requests with the patient, doctor, organisation and status.' },
            { label: 'Prescription Templates', description: 'Reusable prescription layouts that doctors can start from, so common prescriptions are quick to write.' },
            { label: 'Prescription History', description: 'Prescriptions that have been issued, so they can be looked up later.' },
            settingsTab('how doctors are assigned, patient vitals, video quality, pricing and limits'),
        ],
    },
    {
        name: 'Order Medicine',
        summary: 'Medical stores, medicine orders, history and reports.',
        about: 'Order medicines online and have them delivered.',
        tabs: [
            overviewTab('order volume and the best performing stores'),
            { label: 'Medicals', description: 'Partner pharmacies with their location, licence and order count. Each can be switched on or off.' },
            { label: 'Medicine Ordered', description: 'Orders in progress, with the patient, store and delivery status.' },
            historyTab('completed and cancelled orders'),
            { label: 'Reports', description: 'Sales reports for the month, such as medicines sold, ready to review or export.' },
            settingsTab('prescription checks, store routing, alternate brands, delivery and fees'),
        ],
    },
    {
        name: 'Health Checkup Booking',
        summary: 'Health packages, sponsored checkups, reports and settings.',
        about: 'Book lab tests and health checkup packages.',
        tabs: [
            overviewTab('bookings and the busiest medical centers'),
            { label: 'Health Packages', description: 'The checkup packages people can book, with price and tests included. You can search and filter by status.' },
            { label: 'Sponsored Health Checkups', description: 'Packages paid for fully or partly by corporates and insurers.' },
            { label: 'Reports', description: 'The medical center booking report, with an export button.' },
            settingsTab('fasting confirmation, nearest-center assignment, home sample collection and report delivery'),
        ],
    },
    {
        name: 'Care Programs',
        summary: 'Programs, reports and settings for chronic care.',
        about: 'Chronic care management programs.',
        tabs: [
            overviewTab('enrollment growth and the most popular programs'),
            { label: 'Programs', description: 'Every care program with its price and enrollments. Adding a program opens a form.' },
            { label: 'Reports', description: 'Active, completed, revenue and rating figures per program.' },
            settingsTab('how care programs behave'),
        ],
    },
    {
        name: 'Wellness Programs',
        summary: 'Programs, reports and settings for yoga, nutrition and fitness.',
        about: 'Yoga, nutrition, fitness and mental wellness programs.',
        tabs: [
            overviewTab('enrollment growth and the most popular programs'),
            { label: 'Programs', description: 'Every wellness program with its price and enrollments. Adding a program opens a form.' },
            { label: 'Reports', description: 'Active, completed, revenue and rating figures per program.' },
            settingsTab('how wellness programs behave'),
        ],
    },
    {
        name: 'Ambulance Services',
        summary: 'Ambulance partners, requests, history and dispatch settings.',
        about: 'Emergency ambulance services, available at all hours.',
        tabs: [
            overviewTab('emergency requests and the top locations'),
            { label: 'Ambulance Partner', description: 'Vendors who supply ambulances, with fleet size and pricing. Onboarding a partner opens a form.' },
            { label: 'Ambulance Request', description: 'Live requests with the patient, pickup, destination and dispatch status.' },
            historyTab('completed and past requests'),
            settingsTab('auto-dispatch, upfront fares, live GPS tracking and partner cancellations'),
        ],
    },
    {
        name: 'NRI Services',
        summary: 'NRI requests, packages, history and rules.',
        about: 'Services for NRIs who want care for their families in India.',
        tabs: [
            overviewTab('NRI onboarding and package distribution'),
            { label: 'NRI Request', description: 'Requests from sponsors abroad, with the relation, location and chosen package.' },
            { label: 'NRI Packages', description: 'The packages sponsors can buy. Creating a package opens a form for tier, services, Smart Ring option and price.' },
            historyTab('active and past NRI sponsorships'),
            settingsTab('KYC checks, international payments, relationship managers and sponsor reports'),
        ],
    },
    {
        name: 'Dental Services',
        summary: 'Dental clinic partners, requests, history and settings.',
        about: 'Dental consultations, treatments and oral care.',
        tabs: [
            overviewTab('appointments and the top clinics'),
            { label: 'Dental Clinic Partner', description: 'Partner dental clinics with their services and prices. Adding a partner opens a form.' },
            { label: 'Dental Request', description: 'Appointment requests with the patient, clinic and slot.' },
            historyTab('completed dental visits'),
            settingsTab('how dental bookings work'),
        ],
    },
    {
        name: 'Eye Care Services',
        summary: 'Eye clinic partners, requests, history and settings.',
        about: 'Eye checkups, consultations and treatments.',
        tabs: [
            overviewTab('appointments and the top clinics'),
            { label: 'Eye Clinic Partner', description: 'Partner eye clinics with their services and prices. Adding a partner opens a form.' },
            { label: 'Eye Request', description: 'Appointment requests with the patient, clinic and slot.' },
            historyTab('completed eye visits'),
            settingsTab('how eye care bookings work'),
        ],
    },
    {
        name: 'Optical Services',
        summary: 'Optical partners, requests, history and settings.',
        about: 'Spectacles, contact lenses and vision care products.',
        tabs: [
            overviewTab('requests and the top stores'),
            { label: 'Optical Partner', description: 'Partner optical stores with their products and prices. Adding a partner opens a form.' },
            { label: 'Optical Request', description: 'Requests with the patient, store and slot.' },
            historyTab('completed optical orders'),
            settingsTab('how optical bookings work'),
        ],
    },
];

const serviceTour = (def: ServiceDef): GuidedTourConfig => {
    const id = slug(def.name);
    const manage = `svc-manage-${id}`;
    const reveal = { openVia: manage, closeVia: 'svc-back' };
    const steps: GuidedTourStep[] = [
        {
            id: 'card',
            target: manage,
            title: def.name,
            description: `${def.about} This is its card in the catalog. Manage Service opens the management screen, which is where this tour goes next.`,
            route: '{base}/service-hub',
            openVia: 'svc-back',
            placement: 'top',
        },
        {
            id: 'header',
            target: 'svc-header',
            title: 'Service header',
            description: 'The service name, its status and the action buttons. Back returns to the catalog.',
            ...reveal,
            placement: 'bottom',
        },
        {
            id: 'kpis',
            target: 'svc-kpis',
            title: 'Key figures',
            description: 'Headline numbers for this service. They are sample values until live data is connected.',
            ...reveal,
            placement: 'bottom',
        },
        {
            id: 'tabs',
            target: 'svc-tabs',
            title: 'Tabs',
            description: `This service has ${def.tabs.length} tabs. The next steps open each one so you can see what it holds.`,
            ...reveal,
            placement: 'bottom',
        },
        ...def.tabs.map(
            (tab): GuidedTourStep => ({
                id: `tab-${slug(tab.label)}`,
                target: `svc-tab-${slug(tab.label)}`,
                activate: `svc-tab-${slug(tab.label)}`,
                title: `${tab.label} tab`,
                description: tab.description,
                ...reveal,
                placement: 'bottom',
            })
        ),
    ];
    return {
        id: `service-${id}`,
        title: def.name,
        summary: def.summary,
        roles: ['superadmin', 'admin'],
        route: '{base}/service-hub',
        group: 'service',
        level: 'module',
        version: 1,
        steps,
    };
};

export const SERVICE_TOURS: GuidedTourConfig[] = DEFS.map(serviceTour);
