import type { IconType } from 'react-icons';
import type { AccentKey } from './serviceAccents';

/** A service in the Super Admin / Admin Service Catalog (shared by both portals). */
export interface CatalogService {
  id: number;
  name: string;
  desc: string;
  /** Whether this service has a backend module. Services without one show no figures and no records. */
  connected: boolean;
  stat1Label: string;
  stat2Label: string;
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
