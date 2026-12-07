import type { IconType } from 'react-icons';
import type { SettingGroup } from './clinicServiceTypes';

export interface Program {
  id: number;
  name: string;
  price: string;
  enrollments: string;
  services: string;
  img: string;
}

export interface ProgramReport {
  program: string;
  active: string;
  completed: string;
  revenue: string;
  rating: string;
}

export interface ProgramServiceConfig {
  viewLabel: string;
  kpis: Array<{ title: string; value: string | null; trend: string; icon: IconType }>;
  overview: { trendValues: number[]; top: Array<{ label: string; value: number; display: string }> };
  programs: Program[];
  reports: ProgramReport[];
  defaultImg: string;
  words: {
    singular: string;
    searchPlaceholder: string;
    formTitle: string;
    formSubtitle: string;
    namePlaceholder: string;
    servicesPlaceholder: string;
    reportHeader: string;
    reportsTitle: string;
  };
  settings: SettingGroup[];
}
