import type { FC } from 'react';
import { FiCheckCircle, FiList, FiTrendingUp, FiUsers } from 'react-icons/fi';

import ProgramServiceDetails from './ProgramServiceDetails';
import type { ProgramServiceConfig } from './programServiceTypes';
import type { ServiceDetailProps } from '../serviceTypes';

const CONFIG: ProgramServiceConfig = {
  viewLabel: 'View Care Portal',
  kpis: [
    { title: 'Active Programs', value: null, trend: '+4%', icon: FiList },
    { title: 'Enrolled Users', value: '4,210', trend: '+15%', icon: FiUsers },
    { title: 'Completion Rate', value: '88%', trend: '+5%', icon: FiCheckCircle },
    { title: 'Total Revenue', value: '₹3.4 Cr', trend: '+18%', icon: FiTrendingUp },
  ],
  overview: {
    trendValues: [420, 610, 540, 820, 760, 1040],
    top: [
    {
      label: 'Diabetic Care Program',
      value: 85,
      display: '1,240'
    },
    {
      label: 'Elder Care Program',
      value: 70,
      display: '980'
    },
    {
      label: 'Mother And Toddler Program',
      value: 55,
      display: '650'
    },
    {
      label: 'Heart Care Program',
      value: 40,
      display: '420'
    }
  ],
  },
  defaultImg: 'https://images.unsplash.com/photo-1576091160550-217359f42f8c?w=400',
  programs: [
    {
      id: 1,
      name: 'Elder Care Program',
      price: '₹4,999/mo',
      enrollments: '980',
      services: 'Doctor Consults, Nursing, Vitals Monitor',
      img: 'https://images.unsplash.com/photo-1573497620053-ea5300f94f21?w=400'
    },
    {
      id: 2,
      name: 'Chronic Care Program',
      price: '₹3,499/mo',
      enrollments: '840',
      services: 'Specialist Consults, Med Delivery, Diet Plan',
      img: 'https://images.unsplash.com/photo-1505576399279-565b52d4ac71?w=400'
    },
    {
      id: 3,
      name: 'Heart Care Program',
      price: '₹5,999/mo',
      enrollments: '420',
      services: 'Cardiologist Consults, ECG, Rehab',
      img: 'https://images.unsplash.com/photo-1628348068343-c6a848d2b6dd?w=400'
    },
    {
      id: 4,
      name: 'Thyroid Care Program',
      price: '₹1,999/mo',
      enrollments: '310',
      services: 'Endocrinologist, Blood Tests, Diet',
      img: 'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?w=400'
    },
    {
      id: 5,
      name: 'Mother And Toddler Program',
      price: '₹3,999/mo',
      enrollments: '650',
      services: 'Pediatrician, Gynaecologist, Vaccination',
      img: 'https://images.unsplash.com/photo-1519689680058-324335c77eba?w=400'
    },
    {
      id: 6,
      name: 'Diabetic Care Program',
      price: '₹2,499/mo',
      enrollments: '1,240',
      services: 'Diabetologist, Foot Care, Sugar Monitor',
      img: 'https://images.unsplash.com/photo-1579684385127-1ef15d508118?w=400'
    },
    {
      id: 7,
      name: 'At Home Care Program',
      price: '₹6,499/mo',
      enrollments: '290',
      services: '24/7 Nursing, Physiotherapy, Equipment',
      img: 'https://images.unsplash.com/photo-1584515933487-779824d29309?w=400'
    },
    {
      id: 8,
      name: 'Paediatric Care Program',
      price: '₹2,999/mo',
      enrollments: '510',
      services: 'Child Specialist, Nutrition, Growth Tracking',
      img: 'https://images.unsplash.com/photo-1519494026892-80bbd2d6fd0d?w=400'
    },
    {
      id: 9,
      name: 'Asthma Care Program',
      price: '₹2,199/mo',
      enrollments: '380',
      services: 'Pulmonologist, Inhaler Setup, Triggers Plan',
      img: 'https://images.unsplash.com/photo-1513224502586-d1e602410265?w=400'
    }
  ],
  reports: [
    {
      program: 'Diabetic Care Program',
      active: '1,240',
      completed: '850',
      revenue: '₹48.5 L',
      rating: '4.8'
    },
    {
      program: 'Elder Care Program',
      active: '980',
      completed: '420',
      revenue: '₹55.2 L',
      rating: '4.9'
    },
    {
      program: 'Chronic Care Program',
      active: '840',
      completed: '310',
      revenue: '₹38.4 L',
      rating: '4.7'
    },
    {
      program: 'Mother And Toddler',
      active: '650',
      completed: '490',
      revenue: '₹22.1 L',
      rating: '4.9'
    }
  ],
  words: {
    singular: 'Care',
    searchPlaceholder: 'Search care programs...',
    formTitle: 'Create New Care Program',
    formSubtitle: 'Configure details, services, and pricing',
    namePlaceholder: 'e.g., Cancer Care Program',
    servicesPlaceholder: 'e.g., Doctor Consults, Nursing, Medicine Delivery...',
    reportHeader: 'Care Program',
    reportsTitle: 'Program Performance Report'
  },
  settings: [
    {
      title: 'Program Management Rules',
      items: [
        {
          title: 'Auto-Renewal of Programs',
          desc: 'Enable automatic billing cycle'
        },
        {
          title: 'Mandatory Initial Consultation',
          desc: 'Require doctor clearance first'
        },
        {
          title: 'Send Monthly Progress Reports',
          desc: 'Email updates to users automatically'
        },
        {
          title: 'Allow Plan Pausing',
          desc: 'Users can pause plan for 30 days',
          on: false
        }
      ]
    }
  ],
};

const CareProgramsDetails: FC<ServiceDetailProps> = ({ service }) => <ProgramServiceDetails service={service} config={CONFIG} />;

export default CareProgramsDetails;
