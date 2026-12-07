import type { FC } from 'react';

import ClinicServiceDetails from './ClinicServiceDetails';
import type { ClinicServiceConfig } from './clinicServiceTypes';
import type { ServiceDetailProps } from '../serviceTypes';

const CONFIG: ClinicServiceConfig = {
  viewLabel: 'View Optical Portal',
  partnerTab: 'Optical Partner',
  requestTab: 'Optical Request',
  kpi: {
    partnersTitle: 'Optical Partners',
    partnersTrend: '+4',
    appointments: '1,420',
    appointmentsTrend: '+15%',
    pendingTrend: '-4%',
    revenue: '₹22.5 L',
    revenueTrend: '+10%'
  },
  overview: {
    trendValues: [200, 270, 250, 360, 330, 470],
    topTitle: 'Top Requested Services',
    top: [
    {
      label: 'Spectacles Fitting',
      value: 82,
      display: '610'
    },
    {
      label: 'Eye Testing',
      value: 68,
      display: '425'
    },
    {
      label: 'Contact Lenses Consult',
      value: 50,
      display: '310'
    },
    {
      label: 'Computer Glasses Eval',
      value: 35,
      display: '175'
    }
  ],
  },
  defaultImg: 'https://images.unsplash.com/photo-1591076482161-42ce6da69f67?w=400',
  partners: [
    {
      id: 1,
      name: 'Lenskart Vision Care',
      location: 'Bengaluru, KA',
      services: 'Eye Testing, Spectacles Fitting, Contact Lenses',
      vendorPrice: '₹800/Avg',
      salePrice: '₹1,200/Avg',
      active: true,
      img: 'https://images.unsplash.com/photo-1591076482161-42ce6da69f67?w=400'
    },
    {
      id: 2,
      name: 'Titan Eyeplus',
      location: 'Mumbai, MH',
      services: 'Computer Glasses, Reading Glasses, Eye Exam',
      vendorPrice: '₹1,000/Avg',
      salePrice: '₹1,500/Avg',
      active: true,
      img: 'https://images.unsplash.com/photo-1574258495973-f010dfbb5371?w=400'
    },
    {
      id: 3,
      name: 'Vision Express',
      location: 'Delhi, DL',
      services: 'Progressive Lenses, Sunglass Fitting',
      vendorPrice: '₹1,200/Avg',
      salePrice: '₹1,800/Avg',
      active: false,
      img: 'https://images.unsplash.com/photo-1555529733-0e67056058e1?w=400'
    }
  ],
  requests: [
    {
      id: 'OPT-REQ-001',
      patient: 'Rahul Sharma',
      clinic: 'Lenskart Vision Care',
      slot: 'Today, 05:30 PM',
      type: 'Spectacles Fitting',
      status: 'Pending'
    },
    {
      id: 'OPT-REQ-002',
      patient: 'Priya Verma',
      clinic: 'Titan Eyeplus',
      slot: 'Tomorrow, 11:00 AM',
      type: 'Contact Lenses Consult',
      status: 'Pending'
    },
    {
      id: 'OPT-REQ-003',
      patient: 'Arjun Nair',
      clinic: 'Lenskart Vision Care',
      slot: 'Today, 01:15 PM',
      type: 'Computer Glasses Eval',
      status: 'Approved'
    }
  ],
  history: [
    {
      id: 'CHK-OPT-881',
      date: '15 May 2024',
      patient: 'Rahul Gupta',
      clinic: 'Lenskart Vision Care',
      treatment: 'Spectacles Fitting',
      userType: 'Corporate'
    },
    {
      id: 'CHK-OPT-882',
      date: '12 May 2024',
      patient: 'Priya Sharma',
      clinic: 'Titan Eyeplus',
      treatment: 'Contact Lenses',
      userType: 'Insurance'
    },
    {
      id: 'CHK-OPT-883',
      date: '05 May 2024',
      patient: 'Amit Patel',
      clinic: 'Lenskart Vision Care',
      treatment: 'Computer Glasses',
      userType: 'Individual'
    }
  ],
  words: {
    partnerPlural: 'optical partners',
    searchPartners: 'Search optical partners...',
    addButton: 'Add Optical Partner',
    formTitle: 'Onboard Optical Partner',
    formSubtitle: 'Add a new optical center, list provided services, and configure pricing margins',
    nameLabel: 'Clinic / Store Name',
    namePlaceholder: 'e.g., Lenskart Vision Care',
    servicesPlaceholder: 'e.g., Spectacles Fitting, Eye Testing, Contact Lenses...',
    imageLabel: 'Partner Image',
    detailsHeader: 'Store Details',
    selectedHeader: 'Selected Store',
    typeHeader: 'Service Type',
    historyTitle: 'Completed Optical Services',
    historyIdHeader: 'Service ID',
    historyPartnerHeader: 'Store Partner',
    historyTreatmentHeader: 'Service Type'
  },
  settings: [
    {
      title: 'System Integrations & Formats',
      items: [
        {
          title: 'Enable Nxteye ERP Integration',
          desc: 'Sync optical inventory and clinical entries'
        },
        {
          title: 'Standardize Invoice Formatting',
          desc: 'Auto-reset annually on April 1st (e.g., NE-2026-27-0001)'
        }
      ]
    },
    {
      title: 'Operational Rules',
      items: [
        {
          title: 'Auto-Approve Corporate Requests',
          desc: 'Skip manual approval for corporates'
        },
        {
          title: 'Send Reminder SMS/WhatsApp',
          desc: '24 hours before store visit'
        }
      ]
    }
  ],
};

const OpticalServicesDetails: FC<ServiceDetailProps> = ({ service }) => <ClinicServiceDetails service={service} config={CONFIG} />;

export default OpticalServicesDetails;
