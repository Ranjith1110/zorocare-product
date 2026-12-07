import {
  FiActivity, FiCalendar, FiClipboard, FiEye, FiGlobe, FiGrid, FiHeart, FiShield,
  FiShoppingBag, FiSmile, FiTrendingUp, FiTruck, FiUsers,
} from 'react-icons/fi';
import type { IconType } from 'react-icons';

import type { AccentKey } from './serviceAccents';
import type { CatalogService } from './serviceTypes';

export interface CatalogKpi {
  title: string;
  value: string;
  subtitle: string;
  trend?: string;
  icon: IconType;
  accent: AccentKey;
}

export interface RecentService {
  name: string;
  date: string;
  icon: IconType;
  accent: AccentKey;
}

/** Illustrative catalog figures. The same data feeds both the Super Admin and Admin portals. */
export const CATALOG_KPIS: CatalogKpi[] = [
  { title: 'Total Services', value: '13', subtitle: 'All configured services', icon: FiGrid, accent: 'purple' },
  { title: 'Active Services', value: '11', subtitle: '85% of total services', icon: FiShield, accent: 'emerald' },
  { title: 'Partners Onboarded', value: '282', subtitle: 'Across all services', icon: FiUsers, accent: 'blue' },
  { title: 'Transactions (This Month)', value: '26,070', subtitle: 'vs last month', trend: '+16%', icon: FiCalendar, accent: 'orange' },
  { title: 'Revenue (This Month)', value: '₹2.10 Cr', subtitle: 'vs last month', trend: '+14%', icon: FiTrendingUp, accent: 'purple' },
];

export const CATALOG_SERVICES: CatalogService[] = [
  { id: 1, name: 'Instant Doctor Consultation', desc: 'Connect with qualified doctors instantly via chat, voice or video.', status: 'Active', stat1Label: 'Doctors', stat1Value: '48', stat2Label: 'Consultations', stat2Value: '3,285', icon: FiActivity, accent: 'purple' },
  { id: 2, name: 'Order Medicine', desc: 'Order medicines online and get them delivered to your doorstep.', status: 'Active', stat1Label: 'Medical Stores', stat1Value: '65', stat2Label: 'Orders', stat2Value: '5,842', icon: FiShoppingBag, accent: 'pink' },
  { id: 3, name: 'Health Checkup Booking', desc: 'Book lab tests and health checkup packages easily.', status: 'Active', stat1Label: 'Lab Partners', stat1Value: '28', stat2Label: 'Bookings', stat2Value: '7,845', icon: FiClipboard, accent: 'orange' },
  { id: 4, name: 'Care Programs', desc: 'Chronic care management programs for better health outcomes.', status: 'Active', stat1Label: 'Active Programs', stat1Value: '28', stat2Label: 'Enrolled Users', stat2Value: '4,210', icon: FiHeart, accent: 'pink' },
  { id: 5, name: 'Wellness Programs', desc: 'Yoga, nutrition, fitness and mental wellness programs.', status: 'Active', stat1Label: 'Active Programs', stat1Value: '18', stat2Label: 'Enrolled Users', stat2Value: '5,612', icon: FiHeart, accent: 'emerald' },
  { id: 6, name: 'Ambulance Services', desc: '24x7 emergency ambulance services at your fingertips.', status: 'Active', stat1Label: 'Ambulance Partners', stat1Value: '36', stat2Label: 'Requests', stat2Value: '1,245', icon: FiTruck, accent: 'red' },
  { id: 7, name: 'NRI Services', desc: 'Specialized services for NRIs and their families.', status: 'Active', stat1Label: 'Active Partners', stat1Value: '12', stat2Label: 'Users', stat2Value: '842', icon: FiGlobe, accent: 'teal' },
  { id: 8, name: 'Dental Services', desc: 'Dental consultations, treatments and oral care.', status: 'Active', stat1Label: 'Dental Partners', stat1Value: '24', stat2Label: 'Appointments', stat2Value: '1,532', icon: FiSmile, accent: 'blue' },
  { id: 9, name: 'Eye Care Services', desc: 'Eye checkups, consultations and treatments.', status: 'Active', stat1Label: 'Eye Care Partners', stat1Value: '22', stat2Label: 'Appointments', stat2Value: '1,285', icon: FiEye, accent: 'purple' },
  { id: 10, name: 'Optical Services', desc: 'Spectacles, contact lenses, and comprehensive vision care products.', status: 'Active', stat1Label: 'Optical Stores', stat1Value: '34', stat2Label: 'Orders', stat2Value: '1,420', icon: FiEye, accent: 'indigo' },
];

export const RECENT_SERVICES: RecentService[] = [
  { name: 'Optical Services', date: '15 May 2024', icon: FiEye, accent: 'indigo' },
  { name: 'Instant Doctor Consultation', date: '12 May 2024', icon: FiActivity, accent: 'purple' },
  { name: 'Order Medicine', date: '10 May 2024', icon: FiShoppingBag, accent: 'pink' },
  { name: 'Health Checkup Booking', date: '08 May 2024', icon: FiClipboard, accent: 'orange' },
];
