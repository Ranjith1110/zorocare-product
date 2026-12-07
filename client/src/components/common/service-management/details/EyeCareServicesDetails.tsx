import type { FC } from 'react';

import ClinicServiceDetails from './ClinicServiceDetails';
import type { ClinicServiceConfig } from './clinicServiceTypes';
import type { ServiceDetailProps } from '../serviceTypes';

const CONFIG: ClinicServiceConfig = {
  viewLabel: 'View Eye Portal',
  partnerTab: 'Eye Clinic Partner',
  requestTab: 'Eye Request',
  kpi: {
    partnersTitle: 'Clinic Partners',
    partnersTrend: '+3',
    appointments: '1,285',
    appointmentsTrend: '+14%',
    pendingTrend: '-2%',
    revenue: '₹14.2 L',
    revenueTrend: '+16%'
  },
  overview: {
    trendValues: [150, 230, 210, 300, 280, 410],
    topTitle: 'Top Requested Services',
    top: [
    {
      label: 'General Eye Checkup',
      value: 80,
      display: '540'
    },
    {
      label: 'Cataract Screening',
      value: 65,
      display: '310'
    },
    {
      label: 'LASIK Consultation',
      value: 45,
      display: '240'
    },
    {
      label: 'Glaucoma Test',
      value: 30,
      display: '195'
    }
  ],
  },
  defaultImg: 'https://images.unsplash.com/photo-1581594693702-fbdc51b2763b?w=400',
  partners: [
    {
      id: 1,
      name: 'Apollo Eye Clinic',
      location: 'Bengaluru, KA',
      services: 'Cataract, Lasik, Glaucoma, General Checkup',
      vendorPrice: '₹1,200/Avg',
      salePrice: '₹1,600/Avg',
      active: true,
      img: 'https://images.unsplash.com/photo-1581594693702-fbdc51b2763b?w=400'
    },
    {
      id: 2,
      name: 'Vasan Eye Care',
      location: 'Chennai, TN',
      services: 'General Checkup, Retina, Cornea',
      vendorPrice: '₹900/Avg',
      salePrice: '₹1,300/Avg',
      active: true,
      img: 'https://images.unsplash.com/photo-1519494026892-80bbd2d6fd0d?w=400'
    },
    {
      id: 3,
      name: 'Centre for Sight',
      location: 'Delhi, DL',
      services: 'Lasik, Pediatric Ophthalmology',
      vendorPrice: '₹2,500/Avg',
      salePrice: '₹3,200/Avg',
      active: false,
      img: 'https://images.unsplash.com/photo-1579684385127-1ef15d508118?w=400'
    }
  ],
  requests: [
    {
      id: 'EYE-REQ-001',
      patient: 'Ravi Kumar',
      clinic: 'Apollo Eye Clinic',
      slot: 'Today, 04:30 PM',
      type: 'Lasik Consult',
      status: 'Pending'
    },
    {
      id: 'EYE-REQ-002',
      patient: 'Sneha Sharma',
      clinic: 'Vasan Eye Care',
      slot: 'Tomorrow, 10:00 AM',
      type: 'General Checkup',
      status: 'Pending'
    },
    {
      id: 'EYE-REQ-003',
      patient: 'Amit Patel',
      clinic: 'Apollo Eye Clinic',
      slot: 'Today, 02:15 PM',
      type: 'Cataract Screening',
      status: 'Approved'
    }
  ],
  history: [
    {
      id: 'CHK-EYE-881',
      date: '15 May 2024',
      patient: 'Rahul Gupta',
      clinic: 'Vasan Eye Care',
      treatment: 'General Checkup',
      userType: 'Corporate'
    },
    {
      id: 'CHK-EYE-882',
      date: '12 May 2024',
      patient: 'Priya Sharma',
      clinic: 'Apollo Eye Clinic',
      treatment: 'Lasik Follow-up',
      userType: 'Insurance'
    },
    {
      id: 'CHK-EYE-883',
      date: '05 May 2024',
      patient: 'Amit Patel',
      clinic: 'Centre for Sight',
      treatment: 'Cataract Screening',
      userType: 'Individual'
    }
  ],
  words: {
    partnerPlural: 'clinics',
    searchPartners: 'Search clinics...',
    addButton: 'Add Eye Clinic',
    formTitle: 'Onboard Eye Clinic Partner',
    formSubtitle: 'Add a new clinic, list provided services, and configure pricing margins',
    nameLabel: 'Clinic Name',
    namePlaceholder: 'e.g., Apollo Eye Clinic',
    servicesPlaceholder: 'e.g., Cataract, Lasik, Glaucoma, General Checkup...',
    imageLabel: 'Clinic Image',
    detailsHeader: 'Clinic Details',
    selectedHeader: 'Selected Clinic',
    typeHeader: 'Treatment Type',
    historyTitle: 'Completed Eye Checkups',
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

const EyeCareServicesDetails: FC<ServiceDetailProps> = ({ service }) => <ClinicServiceDetails service={service} config={CONFIG} />;

export default EyeCareServicesDetails;
