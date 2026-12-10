import {
  FiActivity, FiClipboard, FiEye, FiGlobe, FiHeart, FiShoppingBag, FiSmile, FiTruck,
} from 'react-icons/fi';

import type { CatalogService } from './serviceTypes';

/**
 * Static catalog configuration only: which services exist, their wording and icons, and whether a backend
 * module is connected. Every number shown for a service comes from the backend (`GET /catalog`).
 */
export const CATALOG_SERVICES: CatalogService[] = [
  { id: 1, name: 'Instant Doctor Consultation', desc: 'Connect with qualified doctors instantly via chat, voice or video.', connected: true, stat1Label: 'Active Doctors', stat2Label: 'Consultations', icon: FiActivity, accent: 'purple' },
  { id: 2, name: 'Order Medicine', desc: 'Order medicines online and get them delivered to your doorstep.', connected: true, stat1Label: 'Medical Stores', stat2Label: 'Orders', icon: FiShoppingBag, accent: 'pink' },
  { id: 3, name: 'Health Checkup Booking', desc: 'Book lab tests and health checkup packages easily.', connected: true, stat1Label: 'Active Providers', stat2Label: 'Bookings', icon: FiClipboard, accent: 'orange' },
  { id: 4, name: 'Care Programs', desc: 'Chronic care management programs for better health outcomes.', connected: true, stat1Label: 'Active Programs', stat2Label: 'Enrolled Users', icon: FiHeart, accent: 'pink' },
  { id: 5, name: 'Wellness Programs', desc: 'Yoga, nutrition, fitness and mental wellness programs.', connected: true, stat1Label: 'Active Programs', stat2Label: 'Enrolled Users', icon: FiHeart, accent: 'emerald' },
  { id: 6, name: 'Ambulance Services', desc: '24x7 emergency ambulance services at your fingertips.', connected: true, stat1Label: 'Partners', stat2Label: 'Requests', icon: FiTruck, accent: 'red' },
  { id: 7, name: 'NRI Services', desc: 'Specialized services for NRIs and their families.', connected: true, stat1Label: 'Packages', stat2Label: 'Leads', icon: FiGlobe, accent: 'teal' },
  { id: 8, name: 'Dental Services', desc: 'Dental consultations, treatments and oral care.', connected: true, stat1Label: 'Partners', stat2Label: 'Appointments', icon: FiSmile, accent: 'blue' },
  { id: 9, name: 'Eye Care Services', desc: 'Eye checkups, consultations and treatments.', connected: true, stat1Label: 'Partners', stat2Label: 'Appointments', icon: FiEye, accent: 'purple' },
  { id: 10, name: 'Optical Services', desc: 'Spectacles, contact lenses, and comprehensive vision care products.', connected: true, stat1Label: 'Stores', stat2Label: 'Orders', icon: FiEye, accent: 'indigo' },
];

/** Backend response of `GET /api/care/management/catalog`. */
export interface CatalogOverview {
  active_doctors: number; consultations: number; stores: number; active_stores: number; orders: number;
  providers: number; active_providers: number; active_packages: number; bookings: number;
  care_programs: number; wellness_programs: number; care_enrolled: number; wellness_enrolled: number;
  transactions: number; previous_transactions: number; booked_paise: number;
  recent: { name: string; at: string }[];
  services: {
    partners: Record<'ambulance' | 'dental' | 'eye' | 'optical', { partners: number; active_partners: number }>;
    requests: Record<'ambulance' | 'dental' | 'eye', { requests: number; open: number }>;
    nri: { packages: number; active_packages: number; leads: number; open_leads: number };
    optical: { lenses: number; orders: number; open_orders: number };
  };
}

export interface ServiceFigures { active: boolean | null; stat1: number | null; stat2: number | null }

/** Maps the backend overview to the figures shown on each service card. Unconnected services have none. */
export const figuresFor = (service: CatalogService, o?: CatalogOverview): ServiceFigures => {
  if (!service.connected || !o) return { active: null, stat1: null, stat2: null };
  switch (service.name) {
    case 'Instant Doctor Consultation': return { active: o.active_doctors > 0, stat1: o.active_doctors, stat2: o.consultations };
    case 'Order Medicine': return { active: o.active_stores > 0, stat1: o.stores, stat2: o.orders };
    case 'Health Checkup Booking': return { active: o.active_packages > 0, stat1: o.active_providers, stat2: o.bookings };
    case 'Care Programs': return { active: o.care_programs > 0, stat1: o.care_programs, stat2: o.care_enrolled };
    case 'Wellness Programs': return { active: o.wellness_programs > 0, stat1: o.wellness_programs, stat2: o.wellness_enrolled };
    case 'Ambulance Services': return { active: o.services.partners.ambulance.active_partners > 0, stat1: o.services.partners.ambulance.partners, stat2: o.services.requests.ambulance.requests };
    case 'NRI Services': return { active: o.services.nri.active_packages > 0, stat1: o.services.nri.packages, stat2: o.services.nri.leads };
    case 'Dental Services': return { active: o.services.partners.dental.active_partners > 0, stat1: o.services.partners.dental.partners, stat2: o.services.requests.dental.requests };
    case 'Eye Care Services': return { active: o.services.partners.eye.active_partners > 0, stat1: o.services.partners.eye.partners, stat2: o.services.requests.eye.requests };
    case 'Optical Services': return { active: o.services.partners.optical.active_partners > 0, stat1: o.services.partners.optical.partners, stat2: o.services.optical.orders };
    default: return { active: null, stat1: null, stat2: null };
  }
};
