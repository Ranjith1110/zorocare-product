import type { FC } from 'react';

import ClinicServiceDetails from './ClinicServiceDetails';
import type { ClinicServiceConfig } from './clinicServiceTypes';
import type { ServiceDetailProps } from '../serviceTypes';

const CONFIG: ClinicServiceConfig = {
  viewLabel: 'View Dental Portal',
  partnerTab: 'Dental Clinic Partner',
  requestTab: 'Dental Request',
  kpi: {
    partnersTitle: 'Clinic Partners',
    partnersTrend: '+2',
    appointments: '1,532',
    appointmentsTrend: '+12%',
    pendingTrend: '-5%',
    revenue: '₹18.5 L',
    revenueTrend: '+18%'
  },
  overview: {
    trendValues: [180, 260, 230, 340, 300, 450],
    topTitle: 'Top Requested Services',
    top: [
    {
      label: 'General Checkup & Cleaning',
      value: 85,
      display: '650'
    },
    {
      label: 'Root Canal Treatment',
      value: 60,
      display: '412'
    },
    {
      label: 'Teeth Whitening',
      value: 45,
      display: '280'
    },
    {
      label: 'Dental Implants',
      value: 25,
      display: '190'
    }
  ],
  },
  defaultImg: 'https://images.unsplash.com/photo-1606811841689-23dfddce3e95?w=400',
  partners: [
    {
      id: 1,
      name: 'Apollo Dental Clinic',
      location: 'Bengaluru, KA',
      services: 'Root Canal, Implants, Braces, Whitening',
      vendorPrice: '₹1,500/Avg',
      salePrice: '₹2,000/Avg',
      active: true,
      img: 'https://images.unsplash.com/photo-1606811841689-23dfddce3e95?w=400'
    },
    {
      id: 2,
      name: 'Clove Dental',
      location: 'Mumbai, MH',
      services: 'General Checkup, Cleaning, Extraction',
      vendorPrice: '₹800/Avg',
      salePrice: '₹1,200/Avg',
      active: true,
      img: 'https://images.unsplash.com/photo-1598256989800-fea5f95b5cf4?w=400'
    },
    {
      id: 3,
      name: 'Smile Care Experts',
      location: 'Delhi, DL',
      services: 'Orthodontics, Cosmetic Dentistry',
      vendorPrice: '₹2,500/Avg',
      salePrice: '₹3,500/Avg',
      active: false,
      img: 'https://images.unsplash.com/photo-1609840114035-3c981b782dfe?w=400'
    }
  ],
  requests: [
    {
      id: 'DNT-REQ-001',
      patient: 'Ravi Kumar',
      clinic: 'Apollo Dental Clinic',
      slot: 'Today, 04:30 PM',
      type: 'Root Canal Consult',
      status: 'Pending'
    },
    {
      id: 'DNT-REQ-002',
      patient: 'Sneha Sharma',
      clinic: 'Clove Dental',
      slot: 'Tomorrow, 10:00 AM',
      type: 'Teeth Whitening',
      status: 'Pending'
    },
    {
      id: 'DNT-REQ-003',
      patient: 'Amit Patel',
      clinic: 'Apollo Dental Clinic',
      slot: 'Today, 02:15 PM',
      type: 'General Checkup',
      status: 'Approved'
    }
  ],
  history: [
    {
      id: 'CHK-DNT-881',
      date: '15 May 2024',
      patient: 'Rahul Gupta',
      clinic: 'Clove Dental',
      treatment: 'General Cleaning',
      userType: 'Corporate'
    },
    {
      id: 'CHK-DNT-882',
      date: '12 May 2024',
      patient: 'Priya Sharma',
      clinic: 'Apollo Dental Clinic',
      treatment: 'Root Canal',
      userType: 'Insurance'
    },
    {
      id: 'CHK-DNT-883',
      date: '05 May 2024',
      patient: 'Amit Patel',
      clinic: 'Apollo Dental Clinic',
      treatment: 'Consultation',
      userType: 'Individual'
    }
  ],
  words: {
    partnerPlural: 'clinics',
    searchPartners: 'Search clinics...',
    addButton: 'Add Dental Clinic',
    formTitle: 'Onboard Dental Clinic Partner',
    formSubtitle: 'Add a new clinic, list provided services, and configure pricing margins',
    nameLabel: 'Clinic Name',
    namePlaceholder: 'e.g., Apollo Dental Clinic',
    servicesPlaceholder: 'e.g., Root Canal, Implants, Braces, Whitening...',
    imageLabel: 'Clinic Image',
    detailsHeader: 'Clinic Details',
    selectedHeader: 'Selected Clinic',
    typeHeader: 'Treatment Type',
    historyTitle: 'Completed Dental Checkups',
    historyIdHeader: 'Checkup ID',
    historyPartnerHeader: 'Clinic Partner',
    historyTreatmentHeader: 'Treatment'
  },
  settings: [
    {
      title: 'Operational Settings',
      items: [
        {
          title: 'Auto-Approve Corporate Requests',
          desc: 'Skip manual approval for corporates'
        },
        {
          title: 'Require Advance Payment',
          desc: 'For individual user types'
        },
        {
          title: 'Send Reminder SMS/WhatsApp',
          desc: '24 hours before appointment'
        },
        {
          title: 'Post-Consultation Follow-up',
          desc: 'Send feedback link to user'
        }
      ]
    }
  ],
};

const DentalServicesDetails: FC<ServiceDetailProps> = ({ service }) => <ClinicServiceDetails service={service} config={CONFIG} />;

export default DentalServicesDetails;
