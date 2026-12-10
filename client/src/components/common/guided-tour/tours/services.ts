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
    description: `Charts and figures for ${what}, calculated from your live records.`,
});
const settingsTab = (what: string): ServiceTab => ({
    label: 'Settings',
    description: `Switches that control ${what}. Review them freely; a change only applies when you save.`,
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
            { label: 'Prescription Templates', description: 'One standard print-ready prescription layout used for issued records.' },
            { label: 'Prescription History', description: 'Prescriptions that have been issued, so they can be looked up later.' },
            settingsTab('how doctors are assigned, patient vitals, video quality, pricing and limits'),
        ],
    },
    {
        name: 'Order Medicine',
        summary: 'Medical stores, inventory, orders and reports.',
        about: 'Order medicines online and have them delivered.',
        tabs: [
            overviewTab('order volume and the best performing stores'),
            { label: 'Medicals', description: 'Partner pharmacies with their location, licence and order count. Each can be switched on or off.' },
            { label: 'Medicine Ordered', description: 'Orders in progress, with the patient, store and delivery status.' },
            { label: 'Reports', description: 'Sales reports for the month, such as medicines sold, ready to review or export.' },
            settingsTab('prescription checks, store routing, alternate brands, delivery and fees'),
        ],
    },
    {
        name: 'Health Checkup Booking',
        summary: 'Health packages, sponsored checkups, reports and settings.',
        about: 'Book lab tests and health checkup packages.',
        tabs: [
            { label: 'Overview', description: 'Counts of active centres and packages, this month\'s bookings and the busiest centres, from recorded bookings.' },
            { label: 'Health Packages', description: 'Customized packages with offer price, parameters and the hospitals or diagnostic centres where they can be booked. Create or edit one with the form, and switch packages on or off.' },
            { label: 'Sponsored Health Checkups', description: 'Packages assigned to a corporate or an insurance broker, with no price. Only linked members see them. Eligible Members links a user to their sponsor.' },
            { label: 'Reports', description: 'Every health checkup booking with filters, summary counts, status actions and Excel or PDF export.' },
            settingsTab('fasting confirmation, nearest-center assignment and home sample collection (report delivery is saved only)'),
        ],
    },
    {
        name: 'Care Programs',
        summary: 'Programs, reports and settings for chronic care.',
        about: 'Chronic care management programs.',
        tabs: [
            { label: 'Overview', description: 'Active programs, enrolled users, completion rate and enrollment growth from recorded enrollments.' },
            { label: 'Programs', description: 'Every care program with its price and enrollments. Add, edit or switch a program on or off.' },
            { label: 'Reports', description: 'Enrollment history with filters and an Excel export.' },
            settingsTab('how care programs behave'),
        ],
    },
    {
        name: 'Wellness Programs',
        summary: 'Programs, reports and settings for yoga, nutrition and fitness.',
        about: 'Yoga, nutrition, fitness and mental wellness programs.',
        tabs: [
            { label: 'Overview', description: 'Active programs, enrolled users, completion rate and enrollment growth from recorded enrollments.' },
            { label: 'Programs', description: 'Every wellness program with its price and enrollments. Add, edit or switch a program on or off.' },
            { label: 'Reports', description: 'Enrollment history with filters and an Excel export.' },
            settingsTab('how wellness programs behave'),
        ],
    },
    {
        name: 'Ambulance Services',
        summary: 'Ambulance partners, requests and history.',
        about: 'Emergency ambulance services from verified partners. ZoroCare does not track vehicles or promise arrival times.',
        tabs: [
            { label: 'Overview', description: 'Partners and requests counted from the database.' },
            { label: 'Ambulance Partner', description: 'Partners with ambulance types, coverage and availability. Add, view, edit, verify, activate or delete a partner; partners with history are archived instead.' },
            { label: 'Ambulance Request', description: 'Open requests from users. Assign an eligible partner, then move the request through Confirmed, In Progress and Completed, or reject or cancel it with a reason.' },
            { label: 'History', description: 'Closed records with date range, partner and status filters, paging and Excel or PDF export.' },
            { label: 'Settings', description: 'The rules the backend enforces for this service. They are shown for information and are not switches.' },
        ],
    },
    {
        name: 'NRI Services',
        summary: 'NRI packages, leads and history.',
        about: 'Services for NRIs who want care for their families in India.',
        tabs: [
            { label: 'Overview', description: 'Packages and leads counted from the database.' },
            { label: 'NRI Request', description: 'Inquiries from NRIs. Add follow-up notes, assign the lead, and move it to Converted or Closed. Service delivery is tracked separately once converted.' },
            { label: 'NRI Package', description: 'Packages with a price in the country currency and a price in rupees, both entered by you. Create, view, edit, activate or delete a package.' },
            { label: 'History', description: 'Closed records with date range, partner and status filters, paging and Excel or PDF export.' },
            { label: 'Settings', description: 'The rules the backend enforces for this service. They are shown for information and are not switches.' },
        ],
    },
    {
        name: 'Dental Services',
        summary: 'Dental clinics, appointment requests and history.',
        about: 'Dental consultations, treatments and oral care at verified clinics.',
        tabs: [
            { label: 'Overview', description: 'Clinics and requests counted from the database.' },
            { label: 'Dental Clinic Partner', description: 'Clinics with their services, hours and location. Add, view, edit, verify, activate or delete a clinic.' },
            { label: 'Dental Clinic Request', description: 'Appointment requests. Assign a clinic that offers the service, then confirm, complete, reject or cancel.' },
            { label: 'History', description: 'Closed records with date range, partner and status filters, paging and Excel or PDF export.' },
            { label: 'Settings', description: 'The rules the backend enforces for this service. They are shown for information and are not switches.' },
        ],
    },
    {
        name: 'Eye Care Services',
        summary: 'Eye clinics, appointment requests and history.',
        about: 'Eye checkups, consultations and treatments at verified clinics.',
        tabs: [
            { label: 'Overview', description: 'Clinics and requests counted from the database.' },
            { label: 'Eye Clinic Partner', description: 'Clinics with their services, hours and location. Add, view, edit, verify, activate or delete a clinic.' },
            { label: 'Eye Clinic Request', description: 'Appointment requests. Assign a clinic that offers the service, then confirm, complete, reject or cancel.' },
            { label: 'History', description: 'Closed records with date range, partner and status filters, paging and Excel or PDF export.' },
            { label: 'Settings', description: 'The rules the backend enforces for this service. They are shown for information and are not switches.' },
        ],
    },
    {
        name: 'Optical Services',
        summary: 'Optical partners, lenses, orders and history.',
        about: 'Spectacles, contact lenses and vision care products from verified partners.',
        tabs: [
            { label: 'Overview', description: 'Partners, lenses and orders counted from the database.' },
            { label: 'Optical Partner', description: 'Optical partners and, for each, a lens catalogue with price, stock and prescription requirement.' },
            { label: 'Optical Request', description: 'Open lens orders. Verify the prescription, then move the order through Processing and Ready to Completed, or cancel it.' },
            { label: 'History', description: 'Closed records with date range, partner and status filters, paging and Excel or PDF export.' },
            { label: 'Settings', description: 'The rules the backend enforces for this service. They are shown for information and are not switches.' },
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
            description: 'Headline numbers for this service, calculated from live records.',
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
