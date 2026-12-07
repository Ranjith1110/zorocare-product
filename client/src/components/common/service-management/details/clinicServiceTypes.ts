export interface ClinicPartner {
  id: number;
  name: string;
  location: string;
  services: string;
  vendorPrice: string;
  salePrice: string;
  active: boolean;
  img: string;
}

export interface ClinicRequest {
  id: string;
  patient: string;
  clinic: string;
  slot: string;
  type: string;
  status: string;
}

export interface ClinicHistory {
  id: string;
  date: string;
  patient: string;
  clinic: string;
  treatment: string;
  userType: string;
}

export interface SettingItem { title: string; desc: string; on?: boolean }
export interface SettingGroup { title: string; items: SettingItem[] }

/** Everything that differs between the partner-based services (Dental, Eye Care, Optical). */
export interface ClinicServiceConfig {
  viewLabel: string;
  partnerTab: string;
  requestTab: string;
  kpi: {
    partnersTitle: string;
    partnersTrend: string;
    appointments: string;
    appointmentsTrend: string;
    pendingTrend: string;
    revenue: string;
    revenueTrend: string;
  };
  overview: { trendValues: number[]; topTitle: string; top: Array<{ label: string; value: number; display: string }> };
  partners: ClinicPartner[];
  requests: ClinicRequest[];
  history: ClinicHistory[];
  defaultImg: string;
  words: {
    partnerPlural: string;
    searchPartners: string;
    addButton: string;
    formTitle: string;
    formSubtitle: string;
    nameLabel: string;
    namePlaceholder: string;
    servicesPlaceholder: string;
    imageLabel: string;
    detailsHeader: string;
    selectedHeader: string;
    typeHeader: string;
    historyTitle: string;
    historyIdHeader: string;
    historyPartnerHeader: string;
    historyTreatmentHeader: string;
  };
  settings: SettingGroup[];
}
