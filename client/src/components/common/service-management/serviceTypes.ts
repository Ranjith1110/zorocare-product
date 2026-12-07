import type { IconType } from 'react-icons';
import type { AccentKey } from './serviceAccents';

/** A service in the Super Admin / Admin Service Catalog (shared by both portals). */
export interface CatalogService {
  id: number;
  name: string;
  desc: string;
  status: 'Active' | 'Inactive';
  stat1Label: string;
  stat1Value: string;
  stat2Label: string;
  stat2Value: string;
  icon: IconType;
  accent: AccentKey;
}

/** The service passed to a "Manage Service" screen. */
export type ServiceData = CatalogService;

export interface ServiceKpi {
  title: string;
  value: string;
  trend: string;
  icon: IconType;
}

export interface ServiceDetailProps {
  service: ServiceData;
}

export interface TabDef {
  id: string;
  label: string;
}
