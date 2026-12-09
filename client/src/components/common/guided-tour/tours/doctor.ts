import type { GuidedTourConfig } from '../tourTypes';
import { launcherStep, navStep, profileStep, themeStep, welcomeStep } from './shared';

export const DOCTOR_TOURS: GuidedTourConfig[] = [{
    id:'doctor-overview',title:'Doctor workspace',summary:'Availability, consultations, prescriptions and profile.',
    roles:['doctor'],level:'overview',version:1,steps:[
        welcomeStep('Your doctor workspace','Review assigned consultation requests and submit prescriptions from completed consultations.'),
        navStep('Navigate between the doctor dashboard, consultations, prescriptions and profile.'),
        { id:'metrics',title:'Your consultation totals',description:'These numbers reflect your assigned consultation records.',
            target:'doctor-metrics',route:'/doctor/dashboard',optional:true },
        { id:'requests',title:'Incoming requests',description:'Open a request to accept or decline it.',
            target:'doctor-requests',route:'/doctor/dashboard' },
        { id:'consultations',title:'Consultation history',description:'Open an eligible consultation to join a call or review its history.',
            target:'doctor-consultations',route:'/doctor/consultations' },
        { id:'prescriptions',title:'Your prescriptions',description:'Open a completed consultation to prepare a prescription and submit it after review.',
            target:'doctor-prescriptions',route:'/doctor/prescriptions' },
        { id:'details',title:'Your profile',description:'Review the registration and verification details associated with your account.',
            target:'doctor-profile',route:'/doctor/profile' },
        profileStep,themeStep,launcherStep,
    ],
}];
