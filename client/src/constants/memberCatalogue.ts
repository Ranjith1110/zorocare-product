import { Ambulance, Eye, FileHeart, FlaskConical, HandHeart, HeartPulse, ShieldPlus, Smile, Video, type LucideIcon } from 'lucide-react';

interface MemberService {
    slug: string;
    title: string;
    summary: string;
    action: string;
    category: string;
    icon: LucideIcon;
    color: string;
    image?: string;
    alt?: string;
    permission?: string[];
    choices?: readonly string[];
    dependency?: string;
}

export const memberCatalogue = [
    {
        slug: 'teleconsultation', title: 'Tele Consultation', summary: 'Explore online general and speciality consultations.',
        action: 'Explore consultations', category: 'Consultations', icon: Video, color: 'violet',
        image: '/home/hero/2.png', alt: 'Doctor at a laptop wearing a headset',
    },
    {
        slug: 'lab-tests', title: 'Book Lab Test', summary: 'Choose a clinic visit or request home sample collection.',
        action: 'Explore lab tests', category: 'Diagnostics', icon: FlaskConical, color: 'blue',
        image: '/home/hero/3.png', alt: 'Lab worker collecting a sample at a patient’s home',
        permission: ['healthcheckups'],
    },
    {
        slug: 'ambulance', title: 'Ambulance Services', summary: 'Find emergency contact information and scheduled transport options.',
        action: 'View transport options', category: 'Patient transport', icon: Ambulance, color: 'red', permission: ['ambulance'],
        image: '/member/ambulance.webp', alt: 'Unbranded ambulance parked outside a clinic',
    },
    {
        slug: 'wellness', title: 'Wellness Services', summary: 'Explore fitness, mindfulness and nutrition programmes.',
        action: 'Explore wellness', category: 'Wellness', icon: HeartPulse, color: 'green',
        image: '/home/hero/4.png', alt: 'Members speaking with a wellness team', permission: ['wellnessServices'],
        choices: ['Yoga', 'Zumba', 'Meditation & Mindfulness', 'Fitness Training', 'Diet & Nutrition Counselling', 'Corporate Wellness'],
        dependency: 'An approved programme catalogue, available plans and session schedules are required before booking.',
    },
    {
        slug: 'care-programs', title: 'Care Programs', summary: 'Explore ongoing care for yourself and your family.',
        action: 'Explore care programs', category: 'Coordinated care', icon: HandHeart, color: 'amber',
        image: '/home/hero/5.png', alt: 'Care professional talking with an older couple', permission: ['carePrograms'],
        choices: ['Elder Care', 'Diabetes Care', 'Mother & Baby Care', 'Post-Hospital Recovery', 'NRI Family Care'],
        dependency: 'Enrolment requires approved plans, care modes, and a coordinator who can review and activate the plan.',
    },
    {
        slug: 'dental', title: 'Dental Consultation', summary: 'Explore check-ups, cleaning and other dental care.',
        action: 'Explore dental care', category: 'Dental care', icon: Smile, color: 'pink', permission: ['dental'],
        choices: ['Dental Consultation / Check-up', 'Teeth Cleaning', 'Cavity Filling', 'Root Canal', 'Braces / Aligners'],
        dependency: 'Booking requires an approved clinic and an available slot. Some procedures require an examination before a final quote.',
        image: '/member/dental.webp', alt: 'Dental model and examination mirror',
    },
    {
        slug: 'eye-care', title: 'Eye Consultation', summary: 'Explore vision checks, screenings and eye consultations.',
        action: 'Explore eye care', category: 'Eye care', icon: Eye, color: 'blue', permission: ['eye', 'optical'],
        choices: ['Eye Consultation', 'Vision & Number Check', 'Glaucoma Screening', 'Diabetic Eye Checkup', 'Detailed Eye Checkup'],
        dependency: 'Booking requires an approved clinic, an available slot and verified service pricing.',
        image: '/member/eye.webp', alt: 'Eyeglasses and optometry examination equipment',
    },
    {
        slug: 'health', title: 'Health Reports', summary: 'Check report availability for yourself and authorized dependents.',
        action: 'View health reports', category: 'Health records', icon: FileHeart, color: 'violet',
        image: '/member/reports.webp', alt: 'Clipboard with an illustrative health report',
    },
    {
        slug: 'health-insurance', title: 'Health Insurance', summary: 'Find out when verified insurance offers are available.',
        action: 'Explore health insurance', category: 'Coverage', icon: ShieldPlus, color: 'green',
        image: '/home/ecosystem-features/care-for-loved-ones.png', alt: 'Family gathered around an older loved one',
    },
] satisfies MemberService[] as MemberService[];
